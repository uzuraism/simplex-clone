# SimpleX — シンプルなX風サイト

Supabase をバックエンドに使ったシンプルな投稿サービスです。

## セットアップ手順

### 1. Supabase プロジェクト作成
1. [supabase.com](https://supabase.com) でアカウント作成・プロジェクト作成
2. **SQL Editor** を開き、`supabase_setup.sql` の内容を実行

### 2. 環境変数の設定
1. `config.example.js` を `config.js` にコピー
2. Supabase ダッシュボードの **Settings > API** から以下を取得してコピー
   - `Project URL` → `SUPABASE_URL`
   - `anon public` キー → `SUPABASE_ANON_KEY`

```js
// config.js（このファイルは .gitignore されています）
const SUPABASE_URL = 'https://xxxx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJ...';
```

### 3. ローカルで動作確認
`index.html` をブラウザで開くだけで動作します（サーバー不要）。

### 4. GitHub Pages でデプロイ
1. GitHubリポジトリを作成してpush（`config.js` は `.gitignore` により除外されます）
2. リポジトリの **Settings > Pages** を開く
3. Source を `main` ブランチのルートに設定
4. 公開URLが発行されます

> **注意:** GitHub Pages でホストする場合、`config.js` がないと動作しません。  
> 本番環境では GitHub Actions のシークレットを使ってビルド時に注入するか、Vercel/Netlify の環境変数機能の利用を推奨します。

## 機能
- メール・パスワードによるログイン / 新規登録
- つぶやき投稿（最大280文字）
- リアルタイムフィード更新
- 自分の投稿の削除
- `Cmd+Enter` / `Ctrl+Enter` でクイック投稿
