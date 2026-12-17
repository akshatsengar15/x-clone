const { store, publicUser, serializePost } = require('../store');

exports.search = (req, res) => {
  const q = (req.query.q || '').toLowerCase().replace(/^[@#]/, '').trim();
  if (!q) return res.json({ users: [], posts: [] });
  res.json({
    users: store.users.filter((u) => u.handle && (u.handle.includes(q) || u.name.toLowerCase().includes(q))).map(publicUser),
    posts: store.posts.filter((p) => p.text.toLowerCase().includes(q)).map((p) => serializePost(p, req.user.id)),
  });
};

// Count hashtag usage across all posts, return top 10
exports.trends = (_req, res) => {
  const counts = {};
  store.posts.forEach((p) => p.hashtags.forEach((h) => (counts[h] = (counts[h] || 0) + 1)));
  res.json(Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([tag, count]) => ({ tag, count })));
};

exports.notifications = (req, res) => {
  const list = store.notifications
    .filter((n) => n.userId === req.user.id)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((n) => ({ ...n, from: publicUser(store.users.find((u) => u.id === n.fromId)) }));
  res.json(list);
};
