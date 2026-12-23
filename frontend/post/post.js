// ---------- thread page ----------
async function renderThread(id) {
  const { post, replies } = await api('/posts/' + id);
  $('#center').innerHTML = `
    ${header('Post', true)}
    ${post.parentId ? `<a class="parent-link" href="../post/post.html?id=${post.parentId}">↩ View parent post</a>` : ''}
    <div id="main">${postCard(post, { big: true })}</div>
    <div class="composer">
      <div class="avatar" style="${avBg(me)}">${initials(me)}</div>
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
  const onDelete = (deletedId) => (deletedId === id ? goBack() : reload());
  bindPosts($('#main'), reload, onDelete);
  bindPosts($('#replies'), reload, onDelete);
}

startPage('post', () => renderThread(param('id')));
