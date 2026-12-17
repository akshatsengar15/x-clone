const { store, publicUser, serializePost, notify } = require('../store');

const HANDLE_RE = /^[a-z0-9_]{3,15}$/;

exports.onboarding = (req, res) => {
  const { name, handle, bio = '', follow = [] } = req.body || {};
  const h = (handle || '').toLowerCase();
  if (!name || !HANDLE_RE.test(h))
    return res.status(400).json({ error: 'name required; handle must be 3-15 chars (a-z, 0-9, _)' });
  if (store.users.some((u) => u.handle === h && u.id !== req.user.id))
    return res.status(409).json({ error: 'Handle already taken' });

  Object.assign(req.user, { name, handle: h, bio, onboarded: true });
  follow.forEach((fh) => {
    const target = store.users.find((u) => u.handle === fh);
    if (target && target.id !== req.user.id && !req.user.following.includes(target.id)) {
      req.user.following.push(target.id);
      target.followers.push(req.user.id);
      notify(target.id, 'follow', req.user.id);
    }
  });
  res.json(publicUser(req.user));
};

exports.getProfile = (req, res) => {
  const user = store.users.find((u) => u.handle === req.params.handle.toLowerCase());
  if (!user) return res.status(404).json({ error: 'User not found' });
  const viewerId = req.user.id;
  const mine = store.posts.filter((p) => p.authorId === user.id).sort((a, b) => b.createdAt - a.createdAt);
  res.json({
    ...publicUser(user),
    isFollowing: user.followers.includes(viewerId),
    posts: mine.filter((p) => !p.parentId).map((p) => serializePost(p, viewerId)),
    replies: mine.filter((p) => p.parentId).map((p) => serializePost(p, viewerId)),
    likes: store.posts.filter((p) => p.likes.includes(user.id)).map((p) => serializePost(p, viewerId)),
  });
};

exports.updateProfile = (req, res) => {
  const { name, bio } = req.body || {};
  if (name !== undefined) req.user.name = name;
  if (bio !== undefined) req.user.bio = bio;
  res.json(publicUser(req.user));
};

// Toggle: follows if not following, unfollows if already following
exports.toggleFollow = (req, res) => {
  const target = store.users.find((u) => u.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (target.id === req.user.id) return res.status(400).json({ error: "You can't follow yourself" });

  const i = req.user.following.indexOf(target.id);
  if (i > -1) {
    req.user.following.splice(i, 1);
    target.followers = target.followers.filter((id) => id !== req.user.id);
  } else {
    req.user.following.push(target.id);
    target.followers.push(req.user.id);
    notify(target.id, 'follow', req.user.id);
  }
  res.json({ following: i === -1, followersCount: target.followers.length });
};
