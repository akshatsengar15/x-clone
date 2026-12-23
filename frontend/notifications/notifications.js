// ---------- notifications ----------
const NOTIF = {
  like: [icon('heart'), 'liked your post'], repost: [icon('repost'), 'reposted your post'],
  follow: [icon('user'), 'followed you'], reply: [icon('comment'), 'replied to your post'], mention: ['@', 'mentioned you'],
};
async function renderNotifications() {
  const list = await api('/notifications');
  $('#center').innerHTML = `${header('Notifications')}` + (list.map((n) => {
    const [icon, text] = NOTIF[n.type] || ['🔔', n.type];
    const href = n.postId ? `../post/post.html?id=${n.postId}` : `../profile/profile.html?u=${n.from.handle}`;
    return `<a class="notif" href="${href}"><span class="nicon">${icon}</span>
      <div><div class="avatar small" style="${avBg(n.from)}">${initials(n.from)}</div>
      <div><b>${esc(n.from.name)}</b> ${text} <span class="muted">· ${timeAgo(n.createdAt)}</span></div></div></a>`;
  }).join('') || '<div class="empty muted">No notifications yet</div>');
}

startPage('notifications', renderNotifications);
