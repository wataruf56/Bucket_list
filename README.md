# Priority Finder - 本当にやりたいことを見つけるアプリ

**2択の比較で、無意識の優先順位を発見する**

Priority Finderは、やりたいことリストを管理し、2択の比較を通じて本当の優先順位を発見できるWebアプリケーションです。

## 特徴

- **直感的な比較システム**: 2つのタスクを比較することで、自然に優先順位が決まります
- **ユーザー認証**: 安全なJWT認証でユーザーごとにデータを管理
- **データベース管理**: PostgreSQLでデータを永続化、複数デバイスから同期可能
- **レスポンシブデザイン**: スマートフォンでも快適に使用できるUI
- **優先順位の自動決定**: バイナリサーチアルゴリズムで効率的に優先順位を決定

## 技術スタック

### バックエンド
- Node.js + Express
- PostgreSQL (Sequelize ORM)
- JWT認証
- bcryptjs (パスワードハッシュ化)

### フロントエンド
- HTML5 + JavaScript (Vanilla)
- Tailwind CSS
- レスポンシブデザイン

## セットアップ手順

### 1. 前提条件

以下がインストールされている必要があります：
- Node.js (v14以上)
- PostgreSQL (v12以上)
- npm または yarn

### 2. PostgreSQLのセットアップ

PostgreSQLにログインしてデータベースを作成します：

```bash
# PostgreSQLにログイン
psql -U postgres

# データベースを作成
CREATE DATABASE priority_finder;

# ユーザーを作成（オプション）
CREATE USER priority_user WITH PASSWORD 'your_password';

# 権限を付与
GRANT ALL PRIVILEGES ON DATABASE priority_finder TO priority_user;

# 終了
\q
```

### 3. バックエンドのセットアップ

```bash
# バックエンドディレクトリに移動
cd backend

# 依存関係をインストール
npm install

# 環境変数ファイルを作成
cp .env.example .env

# .envファイルを編集（データベース情報など）
nano .env
```

**.env ファイルの設定例:**

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=5432
DB_NAME=priority_finder
DB_USER=postgres
DB_PASSWORD=your_password

JWT_SECRET=your-very-secret-jwt-key-change-in-production

FRONTEND_URL=http://localhost:3000
```

**重要**: 本番環境では必ず`JWT_SECRET`を強力なランダム文字列に変更してください。

### 4. バックエンドの起動

```bash
# 開発モードで起動
npm run dev

# または本番モードで起動
npm start
```

サーバーは http://localhost:5000 で起動します。

### 5. フロントエンドのセットアップ

```bash
# フロントエンドディレクトリに移動
cd frontend/public

# 簡易HTTPサーバーで起動（例：Python）
python3 -m http.server 3000

# または Node.js の http-server を使用
npx http-server -p 3000
```

ブラウザで http://localhost:3000 にアクセスします。

### 6. API URLの設定

フロントエンドの `index.html` でAPI URLを設定します：

```javascript
// index.html の中で以下を編集
const API_URL = 'http://localhost:5000/api';
```

本番環境では、実際のサーバーURLに変更してください。

## API エンドポイント

### 認証

- `POST /api/auth/register` - 新規ユーザー登録
- `POST /api/auth/login` - ログイン
- `GET /api/auth/me` - 現在のユーザー情報取得
- `PUT /api/auth/first-time` - 初回フラグ更新

### タスク管理

- `GET /api/tasks` - タスク一覧取得
- `POST /api/tasks` - タスク作成
- `GET /api/tasks/:id` - 特定タスク取得
- `PUT /api/tasks/:id` - タスク更新
- `DELETE /api/tasks/:id` - タスク削除
- `POST /api/tasks/bulk-update` - タスク一括更新
- `DELETE /api/tasks/completed/all` - 完了タスク全削除

## データベーススキーマ

### Users テーブル

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(255),
  is_first_time BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Tasks テーブル

```sql
CREATE TABLE tasks (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(100) NOT NULL,
  description VARCHAR(500),
  priority INTEGER DEFAULT 0,
  completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

## デプロイメント

### バックエンドのデプロイ（例：Heroku、Railway、Render）

1. PostgreSQLデータベースをプロビジョニング
2. 環境変数を設定
3. アプリをデプロイ

### フロントエンドのデプロイ（例：Netlify、Vercel、GitHub Pages）

1. `frontend/public/index.html` のAPI URLを本番URLに変更
2. 静的ファイルをホスティングサービスにデプロイ

## セキュリティ考慮事項

- パスワードはbcryptjsでハッシュ化されています
- JWTトークンは30日間有効です
- SQLインジェクション対策としてSequelize ORMを使用
- CORS設定を本番環境に応じて調整してください

## ライセンス

MIT License

## サポート

問題や質問がある場合は、GitHubのIssuesで報告してください。

---

**Enjoy finding your true priorities! ✨**
