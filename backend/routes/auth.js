const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const auth = require('../middleware/auth');

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    { expiresIn: '30d' }
  );
};

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post(
  '/register',
  [
    body('email').isEmail().withMessage('有効なメールアドレスを入力してください'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('パスワードは6文字以上である必要があります'),
    body('name').optional().trim()
  ],
  async (req, res) => {
    try {
      // Validate input
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password, name } = req.body;

      // Check if user already exists
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ error: 'このメールアドレスは既に登録されています' });
      }

      // Create new user
      const user = await User.create({
        email,
        password,
        name: name || null
      });

      // Generate token
      const token = generateToken(user.id);

      res.status(201).json({
        message: 'ユーザー登録が完了しました',
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          isFirstTime: user.isFirstTime
        }
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ error: 'ユーザー登録に失敗しました' });
    }
  }
);

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('有効なメールアドレスを入力してください'),
    body('password').notEmpty().withMessage('パスワードを入力してください')
  ],
  async (req, res) => {
    try {
      // Validate input
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;

      // Find user by email
      const user = await User.findOne({ where: { email } });
      if (!user) {
        return res.status(401).json({ error: 'メールアドレスまたはパスワードが正しくありません' });
      }

      // Check password
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ error: 'メールアドレスまたはパスワードが正しくありません' });
      }

      // Generate token
      const token = generateToken(user.id);

      res.json({
        message: 'ログインしました',
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          isFirstTime: user.isFirstTime
        }
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'ログインに失敗しました' });
    }
  }
);

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    res.json({
      user: {
        id: req.user.id,
        email: req.user.email,
        name: req.user.name,
        isFirstTime: req.user.isFirstTime
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'ユーザー情報の取得に失敗しました' });
  }
});

// @route   PUT /api/auth/first-time
// @desc    Update first time flag
// @access  Private
router.put('/first-time', auth, async (req, res) => {
  try {
    await req.user.update({ isFirstTime: false });
    res.json({ message: '初回フラグを更新しました' });
  } catch (error) {
    console.error('Update first time error:', error);
    res.status(500).json({ error: '更新に失敗しました' });
  }
});

module.exports = router;
