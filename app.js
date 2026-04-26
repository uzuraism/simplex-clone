const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentUser = null;

// --- Init ---
async function init() {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    currentUser = session.user;
    showMainScreen();
  }

  supabase.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user ?? null;
    if (currentUser) {
      showMainScreen();
    } else {
      showAuthScreen();
    }
  });
}

// --- Screen switching ---
function showMainScreen() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('main-screen').classList.remove('hidden');
  document.getElementById('user-email-display').textContent = currentUser.email;
  loadFeed();
  subscribeToFeed();
}

function showAuthScreen() {
  document.getElementById('main-screen').classList.add('hidden');
  document.getElementById('auth-screen').classList.remove('hidden');
}

function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
  document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
  document.getElementById('signup-form').classList.toggle('hidden', tab !== 'signup');
  clearError();
}

// --- Auth ---
async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const btn = e.target.querySelector('button');
  btn.disabled = true;

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) showError(error.message);
  btn.disabled = false;
}

async function handleSignup(e) {
  e.preventDefault();
  const email = document.getElementById('signup-email').value;
  const password = document.getElementById('signup-password').value;
  const btn = e.target.querySelector('button');
  btn.disabled = true;

  const { error } = await supabase.auth.signUp({ email, password });
  if (error) {
    showError(error.message);
  } else {
    showError('確認メールを送信しました。メールを確認してください。');
  }
  btn.disabled = false;
}

async function handleLogout() {
  await supabase.auth.signOut();
}

function showError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg;
  el.classList.remove('hidden');
}

function clearError() {
  document.getElementById('auth-error').classList.add('hidden');
}

// --- Post ---
async function handlePost() {
  const input = document.getElementById('tweet-input');
  const content = input.value.trim();
  if (!content) return;

  const btn = document.querySelector('.compose-footer .btn-primary');
  btn.disabled = true;

  const { error } = await supabase.from('posts').insert({
    user_id: currentUser.id,
    content,
    user_email: currentUser.email,
  });

  if (!error) {
    input.value = '';
    updateCharCount();
  }
  btn.disabled = false;
}

async function handleDelete(postId) {
  await supabase.from('posts').delete().eq('id', postId);
}

// --- Feed ---
async function loadFeed() {
  const feed = document.getElementById('feed');
  feed.innerHTML = '<p class="loading">読み込み中...</p>';

  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) {
    feed.innerHTML = '<p class="loading">エラーが発生しました</p>';
    return;
  }

  renderFeed(data);
}

let realtimeChannel = null;

function subscribeToFeed() {
  if (realtimeChannel) supabase.removeChannel(realtimeChannel);

  realtimeChannel = supabase
    .channel('posts-channel')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => {
      loadFeed();
    })
    .subscribe();
}

function renderFeed(posts) {
  const feed = document.getElementById('feed');
  if (!posts || posts.length === 0) {
    feed.innerHTML = '<p class="empty-feed">まだ投稿がありません。最初のつぶやきをしてみよう！</p>';
    return;
  }

  feed.innerHTML = posts.map(post => {
    const initial = (post.user_email || '?')[0].toUpperCase();
    const isOwner = post.user_id === currentUser?.id;
    const time = formatTime(post.created_at);

    return `
      <div class="post-item">
        <div class="post-meta">
          <div class="post-avatar">${initial}</div>
          <span class="post-user">${escapeHtml(post.user_email || '名無し')}</span>
          <span class="post-time">${time}</span>
        </div>
        <div class="post-content">${escapeHtml(post.content)}</div>
        ${isOwner ? `
        <div class="post-actions">
          <button class="delete-btn" onclick="handleDelete('${post.id}')">削除</button>
        </div>` : ''}
      </div>
    `;
  }).join('');
}

// --- Char count ---
document.addEventListener('DOMContentLoaded', () => {
  const textarea = document.getElementById('tweet-input');
  if (textarea) {
    textarea.addEventListener('input', updateCharCount);
    textarea.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handlePost();
    });
  }
  init();
});

function updateCharCount() {
  const textarea = document.getElementById('tweet-input');
  const counter = document.getElementById('char-count');
  const remaining = 280 - textarea.value.length;
  counter.textContent = remaining;
  counter.className = remaining <= 20 ? 'danger' : remaining <= 50 ? 'warning' : '';
}

// --- Helpers ---
function escapeHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
            .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function formatTime(isoStr) {
  const d = new Date(isoStr);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return `${diff}秒前`;
  if (diff < 3600) return `${Math.floor(diff/60)}分前`;
  if (diff < 86400) return `${Math.floor(diff/3600)}時間前`;
  return d.toLocaleDateString('ja-JP');
}
