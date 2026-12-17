const app = document.getElementById('app');
let me = null;
let feedTab = 'foryou';
const $ = (s, r = document) => r.querySelector(s);



// ---------- helpers ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const richText = (t) => esc(t).replace(/(#\w+|@\w+)/g, '<span class="tag">$1</span>');
const initials = (u) => esc((u.name || u.handle || '?').slice(0, 1).toUpperCase());
const go = (h) => (location.hash === '#' + h ? route() : (location.hash = h));

function timeAgo(d) {
  const m = Math.floor((Date.now() - new Date(d)) / 60000);
  if (m < 1) return 'now';
  if (m < 60) return m + 'm';
  if (m < 1440) return Math.floor(m / 60) + 'h';
  return Math.floor(m / 1440) + 'd';
}

// ---------- router ----------
async function route() {
  const path = location.hash.slice(1) || '/home';
  if (!session.id) return renderAuth(path === '/signup' ? 'signup' : 'login');
  try { me = await api('/auth/me'); }
  catch { session.clear(); return renderAuth('login'); }
  if (!me.onboarded) return renderOnboarding();
  renderShell(path);
}
window.addEventListener('hashchange', route);
route();

// ---------- login / signup ----------
function renderAuth(mode) {
  const isLogin = mode === 'login';
  app.innerHTML = `
    <div class="auth-wrap"><form class="auth-card" id="authForm">
      <div class="logo">𝕏</div>
      <h1>${isLogin ? 'Log in to X' : 'Create your account'}</h1>
      <input name="username" placeholder="Username" required>
      <input name="password" type="password" placeholder="Password (min 6 chars)" required>
      <p class="error" id="err"></p>
      <button class="btn" type="submit">${isLogin ? 'Log in' : 'Sign up'}</button>
      <p class="muted">${isLogin ? "Don't have an account? <a href='#/signup'>Sign up</a>" : "Already have an account? <a href='#/login'>Log in</a>"}</p>
      ${isLogin ? '<p class="muted small">Demo: ananya_dev / password123</p>' : ''}
    </form></div>`;
  $('#authForm').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    try {
      const user = await api(isLogin ? '/auth/login' : '/auth/signup', 'POST', f);
      if (!isLogin) { // signup ke baad seedha login karwa do
        const u2 = await api('/auth/login', 'POST', f);
        session.set(u2.id);
      } else session.set(user.id);
      go('/home');
    } catch (err) { $('#err').textContent = err.message; }
  };
}
// const $ = (s, r = document) => r.querySelector(s);

// ---------- onboarding ----------
const SUGGESTED = ['grok', 'gemini', 'groq', 'openrouter', 'ananya_dev', 'rohit_codes', 'campus_news', 'techwire'];
function renderOnboarding() {
  app.innerHTML = `
    <div class="auth-wrap"><form class="auth-card" id="obForm">
      <h1>Set up your profile</h1>
      <input name="name" placeholder="Display name" required>
      <input name="handle" placeholder="@handle (3-15, a-z 0-9 _)" required>
      <textarea name="bio" placeholder="Bio" rows="3"></textarea>
      <p class="muted">Follow some accounts</p>
      <div class="follow-list">${SUGGESTED.map((h) => `<label><input type="checkbox" value="${h}"> @${h}</label>`).join('')}</div>
      <p class="error" id="err"></p>
      <button class="btn" type="submit">Finish</button>
    </form></div>`;
  $('#obForm').onsubmit = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    f.handle = f.handle.replace('@', '');
    f.follow = [...document.querySelectorAll('.follow-list input:checked')].map((c) => c.value);
    try { await api('/users/onboarding', 'PUT', f); go('/home'); }
    catch (err) { $('#err').textContent = err.message; }
  };
}

// ---------- 3-column shell ----------
const NAV = [
  ['/home', '🏠', 'Home'], ['/explore', '🔍', 'Explore'], ['/notifications', '🔔', 'Notifications'],
  ['/grok', '✨', 'Grok'], ['/bookmarks', '🔖', 'Bookmarks'], ['/profile/', '👤', 'Profile'],
];
function renderShell(path) {
  app.innerHTML = `
    <div class="layout">
      <aside class="left">
        <div class="logo">𝕏</div>
        ${NAV.map(([p, ic, label]) => {
    const href = p === '/profile/' ? p + me.handle : p;
    return `<a class="nav-item ${path === href ? 'active' : ''}" href="#${href}"><span>${ic}</span><b>${label}</b></a>`;
  }).join('')}
        <button class="btn post-btn" id="postBtn">Post</button>
        <div class="user-pill" id="logout" title="Click to log out">
          <div class="avatar">${initials(me)}</div>
          <div class="who"><b>${esc(me.name)}</b><span>@${esc(me.handle)}</span></div>
        </div>
      </aside>
      <main class="center" id="center"></main>
      <aside class="right">
        <input class="search" placeholder="Search" id="search">
        <div class="card"><h3>What's happening</h3><div id="trends">Loading…</div></div>
      </aside>
    </div>`;
  $('#logout').onclick = () => { session.clear(); go('/login'); };
  $('#postBtn').onclick = () => { go('/home'); setTimeout(() => $('#composer') && $('#composer').focus(), 50); };
  loadTrends();
  if (path === '/home') renderHome();
  else $('#center').innerHTML = `<div class="empty"><h2>Coming next</h2><p class="muted">${esc(path)} page abhi banana baaki hai.</p></div>`;
}

async function loadTrends() {
  try {
    const t = await api('/trends');
    $('#trends').innerHTML = t.map((x) => `<div class="trend"><b>#${esc(x.tag)}</b><span class="muted">${x.count} posts</span></div>`).join('') || 'No trends yet';
  } catch { $('#trends').textContent = 'Could not load'; }
}

// ---------- home feed ----------
function renderHome() {
  $('#center').innerHTML = `
    <div class="tabs">
      <button data-tab="foryou" class="${feedTab === 'foryou' ? 'on' : ''}">For you</button>
      <button data-tab="following" class="${feedTab === 'following' ? 'on' : ''}">Following</button>
    </div>
    <div class="composer">
      <div class="avatar">${initials(me)}</div>
      <div class="cbody">
        <textarea id="composer" placeholder="What is happening?!" rows="2"></textarea>
        <div class="crow"><span id="count" class="muted">0/280</span><button class="btn small" id="send" disabled>Post</button></div>
      </div>
    </div>
    <div id="feed"></div>`;
  document.querySelectorAll('.tabs button').forEach((b) => (b.onclick = () => { feedTab = b.dataset.tab; renderHome(); }));
  const box = $('#composer'), send = $('#send');
  box.oninput = () => {
    const n = box.value.length;
    $('#count').textContent = n + '/280';
    $('#count').classList.toggle('over', n > 280);
    send.disabled = n === 0 || n > 280;
  };
  send.onclick = async () => {
    try { await api('/posts', 'POST', { text: box.value }); box.value = ''; box.oninput(); loadFeed(); loadTrends(); }
    catch (e) { alert(e.message); }
  };
  $('#feed').onclick = onPostAction;
  loadFeed();
}

async function loadFeed() {
  const posts = await api('/posts/feed?tab=' + feedTab);
  $('#feed').innerHTML = posts.map(postCard).join('') || '<div class="empty muted">Nothing here yet</div>';
}

function postCard(p) {
  const a = p.author || { name: 'Unknown', handle: 'unknown' };
  return `
    <article class="post">
      <div class="avatar">${initials(a)}</div>
      <div class="pbody">
        <div class="phead"><b>${esc(a.name)}</b> ${a.isAI ? '<span class="badge">AI</span>' : ''}
          <span class="muted">@${esc(a.handle || '')} · ${timeAgo(p.createdAt)}</span></div>
        <div class="ptext">${richText(p.text)}</div>
        <div class="actions">
          <span>💬 ${p.replyCount}</span>
          <button data-act="repost" data-id="${p.id}" class="${p.reposted ? 'on-green' : ''}">🔁 ${p.repostCount}</button>
          <button data-act="like" data-id="${p.id}" class="${p.liked ? 'on-pink' : ''}">${p.liked ? '❤️' : '🤍'} ${p.likeCount}</button>
          <span>📊 ${p.views}</span>
          <button data-act="bookmark" data-id="${p.id}" class="${p.bookmarked ? 'on-blue' : ''}">🔖</button>
          ${p.author && p.author.id === me.id ? `<button data-act="delete" data-id="${p.id}">🗑️</button>` : ''}
        </div>
      </div>
    </article>`;
}

async function onPostAction(e) {
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  const { act, id } = b.dataset;
  try {
    if (act === 'delete') { if (!confirm('Delete this post?')) return; await api('/posts/' + id, 'DELETE'); }
    else await api(`/posts/${id}/${act}`, 'POST');
    loadFeed();
  } catch (err) { alert(err.message); }
}
