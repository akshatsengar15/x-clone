// Sab pages ka shared code
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
document.documentElement.dataset.theme = localStorage.getItem('theme') || 'light';
let me = null;

// ---------- helpers ----------
const ICONS = {
  home: '<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/>',
  bookmark: '<path d="M19 21l-7-5-7 5V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  comment: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-5.4A8 8 0 1 1 21 12z"/>',
  repost: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  heart: '<path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z"/>',
  chart: '<path d="M5 21V10M12 21V3M19 21v-7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
};
const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]}</svg>`;
// Har user ke naam se alag avatar color
const avBg = (u) => {
  let h = 0;
  for (const c of String(u.handle || u.name || '?')) h = (h * 31 + c.charCodeAt(0)) % 360;
  return `background:hsl(${h} 65% 45%)`;
};
const themeBtnHtml = () => {
  const dark = document.documentElement.dataset.theme === 'dark';
  return `${icon(dark ? 'sun' : 'moon')}<b>${dark ? 'Light mode' : 'Dark mode'}</b>`;
};
const cnt = (n) => (n ? n : '');

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// #hashtag -> explore page, @mention -> profile page
const richText = (t) => esc(t)
  .replace(/(^|[\s(])#(\w+)/g, '$1<a class="tag" href="../explore/explore.html?q=$2">#$2</a>')
  .replace(/(^|[\s(])@(\w+)/g, '$1<a class="tag" href="../profile/profile.html?u=$2">@$2</a>');
const initials = (u) => esc((u.name || u.handle || '?').slice(0, 1).toUpperCase());
const go = (url) => (location.href = url);
const param = (name) => new URLSearchParams(location.search).get(name) || '';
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
const goBack = () => (history.length > 1 ? history.back() : go('../home/home.html'));
const bindBack = () => { const b = $('#backBtn'); if (b) b.onclick = goBack; };

// ---------- page guard ----------
// Login check: nahi hai to login.html, profile adhura hai to onboarding.html
async function requireUser() {
  if (!session.id) return location.replace('../login/login.html');
  try { me = await api('/auth/me'); }
  catch { session.clear(); return location.replace('../login/login.html'); }
  if (!me.onboarded) return location.replace('../onboarding/onboarding.html');
  return me;
}

// Har logged-in page yahi call karta hai: sidebar banata hai, phir page ka apna code chalata hai
async function startPage(page, render) {
  if (!(await requireUser())) return;
  renderShell(page);
  try { await render(); }
  catch (err) {
    $('#center').innerHTML = `${header('Error', true)}<div class="empty"><p class="error">${esc(err.message)}</p></div>`;
    bindBack();
  }
}

// Back button se purana cached page aaye to fresh data lao
window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });

// ---------- 3-column shell ----------
const NAV = [
  ['home', '../home/home.html', 'home', 'Home'], ['explore', '../explore/explore.html', 'search', 'Explore'],
  ['notifications', '../notifications/notifications.html', 'bell', 'Notifications'], ['grok', '../grok/grok.html', 'sparkle', 'Grok'],
  ['bookmarks', '../bookmarks/bookmarks.html', 'bookmark', 'Bookmarks'], ['profile', '../profile/profile.html', 'user', 'Profile'],
];
function renderShell(page) {
  app.innerHTML = `
    <div class="layout">
      <aside class="left">
        <div class="logo">𝕏</div>
        ${NAV.map(([key, url, ic, label]) => {
    const href = key === 'profile' ? `${url}?u=${me.handle}` : url;
    const own = key !== 'profile' || !param('u') || param('u') === me.handle;
    return `<a class="nav-item ${page === key && own ? 'active' : ''}" href="${href}">${icon(ic)}<b>${label}</b></a>`;
  }).join('')}
        <button class="btn post-btn" id="postBtn">Post</button>
        <button class="nav-item theme-btn" id="themeBtn">${themeBtnHtml()}</button>
        <div class="user-pill" id="logout" title="Click to log out">
          <div class="avatar" style="${avBg(me)}">${initials(me)}</div>
          <div class="who"><b>${esc(me.name)}</b><span>@${esc(me.handle)}</span></div>
        </div>
      </aside>
      <main class="center" id="center"></main>
      <aside class="right">
        <form action="../explore/explore.html"><input class="search" name="q" placeholder="Search"></form>
        <div class="card"><h3>What's happening</h3><div id="trends">Loading…</div></div>
      </aside>
    </div>`;
  $('#themeBtn').onclick = () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    localStorage.setItem('theme', t);
    $('#themeBtn').innerHTML = themeBtnHtml();
  };
  $('#logout').onclick = () => { session.clear(); go('../login/login.html'); };
  $('#postBtn').onclick = () => ($('#composer') ? $('#composer').focus() : go('../home/home.html?compose=1'));
  loadTrends();
}

async function loadTrends() {
  try {
    const t = await api('/trends');
    $('#trends').innerHTML = t.map((x) =>
      `<a class="trend" href="../explore/explore.html?q=${encodeURIComponent(x.tag)}"><b>#${esc(x.tag)}</b><span class="muted">${x.count} posts</span></a>`
    ).join('') || 'No trends yet';
  } catch { $('#trends').textContent = 'Could not load'; }
}

// ---------- post card + actions ----------
function postCard(p, opts = {}) {
  const a = p.author || { name: 'Unknown', handle: 'unknown' };
  return `
    <article class="post ${opts.big ? 'big' : ''}" data-id="${p.id}">
      <div class="avatar" style="${avBg(a)}">${initials(a)}</div>
      <div class="pbody">
        <div class="phead"><a class="name" href="../profile/profile.html?u=${esc(a.handle || '')}"><b>${esc(a.name)}</b></a> ${a.isAI ? '<span class="badge">AI</span>' : ''}
          <span class="muted">@${esc(a.handle || '')} · ${timeAgo(p.createdAt)}</span></div>
        <div class="ptext">${richText(p.text)}</div>
        <div class="actions">
          <button data-act="reply" data-id="${p.id}" class="a-blue">${icon('comment')}${cnt(p.replyCount)}</button>
          <button data-act="repost" data-id="${p.id}" class="a-green ${p.reposted ? 'on-green' : ''}">${icon('repost')}${cnt(p.repostCount)}</button>
          <button data-act="like" data-id="${p.id}" class="a-pink ${p.liked ? 'on-pink' : ''}">${icon('heart')}${cnt(p.likeCount)}</button>
          <span class="views">${icon('chart')}${cnt(p.views)}</span>
          <button data-act="bookmark" data-id="${p.id}" class="a-blue ${p.bookmarked ? 'on-blue' : ''}">${icon('bookmark')}</button>
          ${p.author && p.author.id === me.id ? `<button data-act="delete" data-id="${p.id}" class="a-red">${icon('trash')}</button>` : ''}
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
      if (act === 'reply') return go('../post/post.html?id=' + id);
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
    if (card) go('../post/post.html?id=' + card.dataset.id);
  };
}
const listHtml = (posts, msg = 'Nothing here yet') => posts.map((p) => postCard(p)).join('') || `<div class="empty muted">${msg}</div>`;
