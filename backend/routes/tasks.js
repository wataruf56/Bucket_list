const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const auth = require('../middleware/auth');

// @route   GET /api/tasks
// @desc    Get all tasks for the current user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const tasks = await Task.findAll({
      where: { userId: req.userId },
      order: [
        ['completed', 'ASC'],
        ['priority', 'ASC'],
        ['createdAt', 'DESC']
      ]
    });

    res.json({ tasks });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'タスクの取得に失敗しました' });
  }
});

// @route   POST /api/tasks
// @desc    Create a new task
// @access  Private
router.post(
  '/',
  [
    auth,
    body('title')
      .trim()
      .notEmpty()
      .withMessage('タイトルを入力してください')
      .isLength({ max: 100 })
      .withMessage('タイトルは100文字以内で入力してください'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('詳細は500文字以内で入力してください'),
    body('priority').optional().isInt({ min: 0 })
  ],
  async (req, res) => {
    try {
      // Validate input
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { title, description, priority } = req.body;

      // Check task limit (300 active tasks per user)
      const activeTaskCount = await Task.count({
        where: { userId: req.userId, completed: false }
      });

      if (activeTaskCount >= 300) {
        return res.status(400).json({ error: 'タスクの上限（300個）に達しています' });
      }

      // Create task
      const task = await Task.create({
        userId: req.userId,
        title,
        description: description || null,
        priority: priority !== undefined ? priority : 0
      });

      res.status(201).json({
        message: 'タスクを作成しました',
        task
      });
    } catch (error) {
      console.error('Create task error:', error);
      res.status(500).json({ error: 'タスクの作成に失敗しました' });
    }
  }
);

// @route   GET /api/tasks/:id
// @desc    Get a single task
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findOne({
      where: {
        id: req.params.id,
        userId: req.userId
      }
    });

    if (!task) {
      return res.status(404).json({ error: 'タスクが見つかりません' });
    }

    res.json({ task });
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ error: 'タスクの取得に失敗しました' });
  }
});

// @route   PUT /api/tasks/:id
// @desc    Update a task
// @access  Private
router.put(
  '/:id',
  [
    auth,
    body('title')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('タイトルを入力してください')
      .isLength({ max: 100 })
      .withMessage('タイトルは100文字以内で入力してください'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('詳細は500文字以内で入力してください'),
    body('priority').optional().isInt({ min: 0 }),
    body('completed').optional().isBoolean()
  ],
  async (req, res) => {
    try {
      // Validate input
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const task = await Task.findOne({
        where: {
          id: req.params.id,
          userId: req.userId
        }
      });

      if (!task) {
        return res.status(404).json({ error: 'タスクが見つかりません' });
      }

      const { title, description, priority, completed } = req.body;

      // Update fields
      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (priority !== undefined) task.priority = priority;
      if (completed !== undefined) {
        task.completed = completed;
        task.completedAt = completed ? new Date() : null;
      }

      await task.save();

      res.json({
        message: 'タスクを更新しました',
        task
      });
    } catch (error) {
      console.error('Update task error:', error);
      res.status(500).json({ error: 'タスクの更新に失敗しました' });
    }
  }
);

// @route   DELETE /api/tasks/:id
// @desc    Delete a task
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findOne({
      where: {
        id: req.params.id,
        userId: req.userId
      }
    });

    if (!task) {
      return res.status(404).json({ error: 'タスクが見つかりません' });
    }

    await task.destroy();

    res.json({ message: 'タスクを削除しました' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'タスクの削除に失敗しました' });
  }
});

// @route   POST /api/tasks/bulk-update
// @desc    Update multiple tasks (for priority reordering)
// @access  Private
router.post('/bulk-update', auth, async (req, res) => {
  try {
    const { updates } = req.body;

    if (!Array.isArray(updates)) {
      return res.status(400).json({ error: '無効なリクエストです' });
    }

    // Update tasks in a transaction
    await Task.sequelize.transaction(async (t) => {
      for (const update of updates) {
        const task = await Task.findOne({
          where: {
            id: update.id,
            userId: req.userId
          },
          transaction: t
        });

        if (task) {
          if (update.priority !== undefined) {
            task.priority = update.priority;
          }
          if (update.completed !== undefined) {
            task.completed = update.completed;
            task.completedAt = update.completed ? new Date() : null;
          }
          await task.save({ transaction: t });
        }
      }
    });

    res.json({ message: 'タスクを一括更新しました' });
  } catch (error) {
    console.error('Bulk update error:', error);
    res.status(500).json({ error: 'タスクの一括更新に失敗しました' });
  }
});

// @route   DELETE /api/tasks/completed/all
// @desc    Delete all completed tasks
// @access  Private
router.delete('/completed/all', auth, async (req, res) => {
  try {
    await Task.destroy({
      where: {
        userId: req.userId,
        completed: true
      }
    });

    res.json({ message: '完了タスクを削除しました' });
  } catch (error) {
    console.error('Delete completed tasks error:', error);
    res.status(500).json({ error: '完了タスクの削除に失敗しました' });
  }
});

module.exports = router;
