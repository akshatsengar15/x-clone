let feedTab = 'foryou';
let pollTimer = null;
let seenIds = new Set();

// ---------- home feed ----------
function renderHome() {
  $('#center').innerHTML = `
    <div class="tabs">
      <button data-tab="foryou" class="${feedTab === 'foryou' ? 'on' : ''}">For you</button>
      <button data-tab="following" class="${feedTab === 'following' ? 'on' : ''}">Following</button>
    </div>
    <div id="banner"></div>
    <div class="composer">
      <div class="avatar" style="${avBg(me)}">${initials(me)}</div>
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
  clearInterval(pollTimer);
  pollTimer = setInterval(checkNew, 15000); // har 15 sec mein naye posts check
  if (param('compose')) box.focus();
  return loadFeed();
}
async function loadFeed() {
  const posts = await api('/posts/feed?tab=' + feedTab);
  seenIds = new Set(posts.map((p) => p.id));
  if ($('#banner')) $('#banner').innerHTML = '';
  $('#feed').innerHTML = listHtml(posts, feedTab === 'following' ? 'Follow some people to see their posts' : 'Nothing here yet');
}

async function checkNew() {
  if (!$('#banner')) return clearInterval(pollTimer); // home page se bahar gaye to band
  try {
    const posts = await api('/posts/feed?tab=' + feedTab);
    const n = posts.filter((p) => !seenIds.has(p.id)).length;
    $('#banner').innerHTML = n ? `<button class="new-posts" id="newBtn">Show ${n} new post${n > 1 ? 's' : ''}</button>` : '';
    if (n) $('#newBtn').onclick = loadFeed;
  } catch { /* network error ignore */ }
}

startPage('home', renderHome);
