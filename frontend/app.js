const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
let me = null;
let feedTab = 'foryou';
let profileTab = 'posts';

// ---------- helpers ----------
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// #hashtag -> explore page, @mention -> profile page
const richText = (t) => esc(t)
  .replace(/(^|[\s(])#(\w+)/g, '$1<a class="tag" href="#/explore/$2">#$2</a>')
  .replace(/(^|[\s(])@(\w+)/g, '$1<a class="tag" href="#/profile/$2">@$2</a>');
const initials = (u) => esc((u.name || u.handle || '?').slice(0, 1).toUpperCase());
const go = (h) => (location.hash === '#' + h ? route() : (location.hash = h));
const joined = (d) => new Date(d).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

function timeAgo(d) {
  const m = Math.floor((Date.now() - new Date(d)) / 60000);
  if (m < 1) return 'now';
  if (m < 60) return m + 'm';
  if (m < 1440) return Math.floor(m / 60) + 'h';
  return Math.floor(m / 1440) + 'd';
}
const header = (title, back) =>
  `<div class="page-head">${back ? '<button class="back" id="backBtn">←</button>' : ''}<h2>${esc(title)}</h2></div>`;
const bindBack = () => { const b = $('#backBtn'); if (b) b.onclick = () => history.back(); };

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
      if (!isLogin) await api('/auth/signup', 'POST', f);
      const user = await api('/auth/login', 'POST', f);
      session.set(user.id);
      go('/home');
    } catch (err) { $('#err').textContent = err.message; }
  };
}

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
  const base = '/' + path.split('/')[1];
  app.innerHTML = `
    <div class="layout">
      <aside class="left">
        <div class="logo">𝕏</div>
        ${NAV.map(([p, ic, label]) => {
          const isProfile = p === '/profile/';
          const href = isProfile ? p + me.handle : p;
          const active = isProfile ? path === href : base === p;
          return `<a class="nav-item ${active ? 'active' : ''}" href="#${href}"><span>${ic}</span><b>${label}</b></a>`;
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
  $('#postBtn').onclick = () => { go('/home'); setTimeout(() => $('#composer') && $('#composer').focus(), 80); };
  $('#search').onkeydown = (e) => {
    const v = e.target.value.trim();
    if (e.key === 'Enter' && v) go('/explore/' + encodeURIComponent(v));
  };
  loadTrends();

  const [, page, arg] = path.split('/');
  const pages = {
    home: renderHome,
    explore: () => renderExplore(decodeURIComponent(arg || '')),
    notifications: renderNotifications,
    grok: renderGrok,
    bookmarks: renderBookmarks,
    profile: () => renderProfile(arg || me.handle),
    post: () => renderThread(arg),
  };
  Promise.resolve((pages[page] || renderHome)()).catch((err) => {
    $('#center').innerHTML = `${header('Error', true)}<div class="empty"><p class="error">${esc(err.message)}</p></div>`;
    bindBack();
  });
}

async function loadTrends() {
  try {
    const t = await api('/trends');
    $('#trends').innerHTML = t.map((x) =>
      `<a class="trend" href="#/explore/${encodeURIComponent(x.tag)}"><b>#${esc(x.tag)}</b><span class="muted">${x.count} posts</span></a>`
    ).join('') || 'No trends yet';
  } catch { $('#trends').textContent = 'Could not load'; }
}

// ---------- post card + actions ----------
function postCard(p, opts = {}) {
  const a = p.author || { name: 'Unknown', handle: 'unknown' };
  return `
    <article class="post ${opts.big ? 'big' : ''}" data-id="${p.id}">
      <div class="avatar">${initials(a)}</div>
      <div class="pbody">
        <div class="phead"><a class="name" href="#/profile/${esc(a.handle || '')}"><b>${esc(a.name)}</b></a> ${a.isAI ? '<span class="badge">AI</span>' : ''}
          <span class="muted">@${esc(a.handle || '')} · ${timeAgo(p.createdAt)}</span></div>
        <div class="ptext">${richText(p.text)}</div>
        <div class="actions">
          <button data-act="reply" data-id="${p.id}">💬 ${p.replyCount}</button>
          <button data-act="repost" data-id="${p.id}" class="${p.reposted ? 'on-green' : ''}">🔁 ${p.repostCount}</button>
          <button data-act="like" data-id="${p.id}" class="${p.liked ? 'on-pink' : ''}">${p.liked ? '❤️' : '🤍'} ${p.likeCount}</button>
          <span>📊 ${p.views}</span>
          <button data-act="bookmark" data-id="${p.id}" class="${p.bookmarked ? 'on-blue' : ''}">🔖</button>
          ${p.author && p.author.id === me.id ? `<button data-act="delete" data-id="${p.id}">🗑️</button>` : ''}
        </div>
      </div>
    </article>`;
}

// Ek hi click handler poori list ke liye (event delegation)
function bindPosts(el, reload, onDelete) {
  el.onclick = async (e) => {
    const b = e.target.closest('button[data-act]');
    if (b) {
      const { act, id } = b.dataset;
      if (act === 'reply') return go('/post/' + id);
      try {
        if (act === 'delete') {
          if (!confirm('Delete this post?')) return;
          await api('/posts/' + id, 'DELETE');
          if (onDelete) return onDelete(id);
        } else await api(`/posts/${id}/${act}`, 'POST');
        reload();
      } catch (err) { alert(err.message); }
      return;
    }
    if (e.target.closest('a')) return; // links apne aap chalenge
    const card = e.target.closest('.post[data-id]');
    if (card) go('/post/' + card.dataset.id);
  };
}
const listHtml = (posts, msg = 'Nothing here yet') => posts.map((p) => postCard(p)).join('') || `<div class="empty muted">${msg}</div>`;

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
  bindPosts($('#feed'), loadFeed);
  return loadFeed();
}
async function loadFeed() {
  const posts = await api('/posts/feed?tab=' + feedTab);
  $('#feed').innerHTML = listHtml(posts, feedTab === 'following' ? 'Follow some people to see their posts' : 'Nothing here yet');
}

// ---------- thread page ----------
async function renderThread(id) {
  const { post, replies } = await api('/posts/' + id);
  $('#center').innerHTML = `
    ${header('Post', true)}
    ${post.parentId ? `<a class="parent-link" href="#/post/${post.parentId}">↩ View parent post</a>` : ''}
    <div id="main">${postCard(post, { big: true })}</div>
    <div class="composer">
      <div class="avatar">${initials(me)}</div>
      <div class="cbody">
        <textarea id="replyBox" placeholder="Post your reply" rows="2"></textarea>
        <div class="crow"><span id="count" class="muted">0/280</span><button class="btn small" id="send" disabled>Reply</button></div>
      </div>
    </div>
    <div id="replies">${listHtml(replies, 'No replies yet')}</div>`;
  bindBack();
  const box = $('#replyBox'), send = $('#send');
  box.oninput = () => {
    const n = box.value.length;
    $('#count').textContent = n + '/280';
    $('#count').classList.toggle('over', n > 280);
    send.disabled = n === 0 || n > 280;
  };
  send.onclick = async () => {
    try { await api(`/posts/${id}/reply`, 'POST', { text: box.value }); renderThread(id); }
    catch (e) { alert(e.message); }
  };
  const reload = () => renderThread(id);
  const onDelete = (deletedId) => (deletedId === id ? history.back() : reload());
  bindPosts($('#main'), reload, onDelete);
  bindPosts($('#replies'), reload, onDelete);
}

// ---------- profile ----------
async function renderProfile(handle) {
  const u = await api('/users/' + encodeURIComponent(handle));
  const mine = u.id === me.id;
  const list = u[profileTab];
  $('#center').innerHTML = `
    ${header(u.name, true)}
    <div class="profile-top">
      <div class="avatar big">${initials(u)}</div>
      ${mine ? '<button class="btn outline small" id="editBtn">Edit profile</button>'
             : `<button class="btn small ${u.isFollowing ? 'outline' : ''}" id="followBtn">${u.isFollowing ? 'Following' : 'Follow'}</button>`}
    </div>
    <div class="pinfo">
      <h2>${esc(u.name)} ${u.isAI ? '<span class="badge">AI</span>' : ''}</h2>
      <div class="muted">@${esc(u.handle)}</div>
      <p>${esc(u.bio || '')}</p>
      <div class="muted">📅 Joined ${joined(u.createdAt)}</div>
      <div class="counts"><span><b>${u.followingCount}</b> Following</span><span><b>${u.followersCount}</b> Followers</span></div>
      <div id="editBox"></div>
    </div>
    <div class="tabs">
      ${['posts', 'replies', 'likes'].map((t) => `<button data-ptab="${t}" class="${profileTab === t ? 'on' : ''}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}
    </div>
    <div id="feed">${listHtml(list, `No ${profileTab} yet`)}</div>`;
  bindBack();
  document.querySelectorAll('[data-ptab]').forEach((b) => (b.onclick = () => { profileTab = b.dataset.ptab; renderProfile(handle); }));
  bindPosts($('#feed'), () => renderProfile(handle));

  const fb = $('#followBtn');
  if (fb) fb.onclick = async () => { await api(`/users/${u.id}/follow`, 'POST'); renderProfile(handle); };

  const eb = $('#editBtn');
  if (eb) eb.onclick = () => {
    $('#editBox').innerHTML = `
      <form class="edit-form" id="editForm">
        <input name="name" value="${esc(u.name)}" placeholder="Name" required>
        <textarea name="bio" rows="3" placeholder="Bio">${esc(u.bio || '')}</textarea>
        <button class="btn small" type="submit">Save</button>
      </form>`;
    $('#editForm').onsubmit = async (e) => {
      e.preventDefault();
      await api('/users/profile', 'PUT', Object.fromEntries(new FormData(e.target)));
      route();
    };
  };
}

// ---------- explore / search ----------
async function renderExplore(q) {
  $('#center').innerHTML = `
    ${header('Explore')}
    <div class="explore-search"><input id="exInput" class="search" placeholder="Search users and posts" value="${esc(q)}"></div>
    <div id="results"></div>`;
  $('#exInput').onkeydown = (e) => {
    const v = e.target.value.trim();
    if (e.key === 'Enter' && v) go('/explore/' + encodeURIComponent(v));
  };
  const out = $('#results');
  if (!q) {
    const t = await api('/trends');
    out.innerHTML = `<h3 class="sec">Trending</h3>` + t.map((x) =>
      `<a class="trend row" href="#/explore/${encodeURIComponent(x.tag)}"><b>#${esc(x.tag)}</b><span class="muted">${x.count} posts</span></a>`).join('');
    return;
  }
  const r = await api('/search?q=' + encodeURIComponent(q));
  out.innerHTML = `
    <h3 class="sec">People</h3>
    ${r.users.map((u) => `
      <a class="urow" href="#/profile/${esc(u.handle)}">
        <div class="avatar">${initials(u)}</div>
        <div><b>${esc(u.name)}</b> ${u.isAI ? '<span class="badge">AI</span>' : ''}<div class="muted">@${esc(u.handle)}</div><div>${esc(u.bio || '')}</div></div>
      </a>`).join('') || '<div class="empty muted">No people found</div>'}
    <h3 class="sec">Posts</h3>
    <div id="feed">${listHtml(r.posts, 'No posts found')}</div>`;
  bindPosts($('#feed'), () => renderExplore(q));
}

// ---------- notifications ----------
const NOTIF = {
  like: ['❤️', 'liked your post'], repost: ['🔁', 'reposted your post'],
  follow: ['👤', 'followed you'], reply: ['💬', 'replied to your post'], mention: ['@', 'mentioned you'],
};
async function renderNotifications() {
  const list = await api('/notifications');
  $('#center').innerHTML = `${header('Notifications')}` + (list.map((n) => {
    const [icon, text] = NOTIF[n.type] || ['🔔', n.type];
    const href = n.postId ? `#/post/${n.postId}` : `#/profile/${n.from.handle}`;
    return `<a class="notif" href="${href}"><span class="nicon">${icon}</span>
      <div><div class="avatar small">${initials(n.from)}</div>
      <div><b>${esc(n.from.name)}</b> ${text} <span class="muted">· ${timeAgo(n.createdAt)}</span></div></div></a>`;
  }).join('') || '<div class="empty muted">No notifications yet</div>');
}

// ---------- bookmarks ----------
async function renderBookmarks() {
  const posts = await api('/posts/bookmarks');
  $('#center').innerHTML = `${header('Bookmarks')}<div id="feed">${listHtml(posts, 'Bookmark a post to see it here')}</div>`;
  bindPosts($('#feed'), renderBookmarks);
}

// ---------- grok (Stage 4 ke baad AI chat yahan judega) ----------
function renderGrok() {
  const ais = [['grok', 'Auto-picks the best model for your question'], ['gemini', 'Google Gemini'], ['groq', 'Fast inference via Groq'], ['openrouter', 'Many models, one API']];
  $('#center').innerHTML = `${header('Grok')}
    <div class="empty">
      <h2>✨ Ask the AIs</h2>
      <p class="muted">Kisi bhi post ya reply mein inhe tag karo:</p>
      ${ais.map(([h, d]) => `<a class="urow" href="#/profile/${h}"><div class="avatar">${h[0].toUpperCase()}</div><div><b>@${h}</b><div class="muted">${d}</div></div></a>`).join('')}
    </div>`;
}
