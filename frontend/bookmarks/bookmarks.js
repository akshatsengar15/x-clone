// ---------- bookmarks ----------
async function renderBookmarks() {
  const posts = await api('/posts/bookmarks');
  $('#center').innerHTML = `${header('Bookmarks')}<div id="feed">${listHtml(posts, 'Bookmark a post to see it here')}</div>`;
  bindPosts($('#feed'), renderBookmarks);
}

startPage('bookmarks', renderBookmarks);
