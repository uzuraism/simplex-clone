-- 1. postsテーブルを作成
create table if not exists posts (
  id          uuid default gen_random_uuid() primary key,
  user_id     uuid references auth.users(id) on delete cascade not null,
  user_email  text,
  content     text not null check (char_length(content) <= 280),
  created_at  timestamptz default now() not null
);

-- 2. Row Level Security を有効化
alter table posts enable row level security;

-- 3. ポリシー設定
-- 全員が投稿を閲覧可能
create policy "Anyone can view posts"
  on posts for select using (true);

-- ログインユーザーが自分の投稿を作成可能
create policy "Authenticated users can create posts"
  on posts for insert
  with check (auth.uid() = user_id);

-- 自分の投稿だけ削除可能
create policy "Users can delete own posts"
  on posts for delete
  using (auth.uid() = user_id);

-- 4. リアルタイム更新を有効化
alter publication supabase_realtime add table posts;
