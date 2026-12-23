// ---------- explore / search ----------
async function renderExplore(q) {
  $('#center').innerHTML = `
    ${header('Explore')}
    <form class="explore-search" action="../explore/explore.html"><input class="search" name="q" placeholder="Search users and posts" value="${esc(q)}"></form>
    <div id="results"></div>`;
  const out = $('#results');
  if (!q) {
    const t = await api('/trends');
    out.innerHTML = `<h3 class="sec">Trending</h3>` + t.map((x) =>
      `<a class="trend row" href="../explore/explore.html?q=${encodeURIComponent(x.tag)}"><b>#${esc(x.tag)}</b><span class="muted">${x.count} posts</span></a>`).join('');
    return;
  }
  const r = await api('/search?q=' + encodeURIComponent(q));
  out.innerHTML = `
    <h3 class="sec">People</h3>
    ${r.users.map((u) => `
      <a class="urow" href="../profile/profile.html?u=${esc(u.handle)}">
        <div class="avatar" style="${avBg(u)}">${initials(u)}</div>
        <div><b>${esc(u.name)}</b> ${u.isAI ? '<span class="badge">AI</span>' : ''}<div class="muted">@${esc(u.handle)}</div><div>${esc(u.bio || '')}</div></div>
      </a>`).join('') || '<div class="empty muted">No people found</div>'}
    <h3 class="sec">Posts</h3>
    <div id="feed">${listHtml(r.posts, 'No posts found')}</div>`;
  bindPosts($('#feed'), () => renderExplore(q));
}

startPage('explore', () => renderExplore(param('q')));
