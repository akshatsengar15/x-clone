const User = require('../models/User');
const Post = require('../models/Post');
const { wrap, hasId, findById, publicUser, serializePosts, notify } = require('../utils');

const HANDLE_RE = /^[a-z0-9_]{3,15}$/;

// dono taraf update: meri following aur uske followers
async function follow(me, target) {
  await User.updateOne({ _id: me }, { $addToSet: { following: target } });
  await User.updateOne({ _id: target }, { $addToSet: { followers: me } });
  await notify(target, 'follow', me);
}

exports.onboarding = wrap(async (req, res) => {
  const { name, handle, bio = '', follow: list = [] } = req.body || {};
  const h = String(handle || '').toLowerCase();
  if (!name || !HANDLE_RE.test(h))
    return res.status(400).json({ error: 'name required; handle must be 3-15 chars (a-z, 0-9, _)' });
  if (await User.exists({ handle: h, _id: { $ne: req.user._id } }))
    return res.status(409).json({ error: 'Handle already taken' });

  Object.assign(req.user, { name, handle: h, bio, onboarded: true });
  await req.user.save();

  const targets = await User.find({ handle: { $in: [].concat(list).map(String) }, _id: { $ne: req.user._id } });
  for (const t of targets) {
    if (!hasId(req.user.following, t._id)) await follow(req.user._id, t._id);
  }
  res.json(publicUser(await User.findById(req.user._id)));
});

exports.getProfile = wrap(async (req, res) => {
  const user = await User.findOne({ handle: req.params.handle.toLowerCase() });
  if (!user) return res.status(404).json({ error: 'User not found' });
  const viewerId = req.user._id;
  const mine = await Post.find({ author: user._id }).sort({ createdAt: -1 });
  const liked = await Post.find({ likes: user._id }).sort({ createdAt: -1 });
  res.json({
    ...publicUser(user),
    isFollowing: hasId(user.followers, viewerId),
    posts: await serializePosts(mine.filter((p) => !p.parentPostId), viewerId),
    replies: await serializePosts(mine.filter((p) => p.parentPostId), viewerId),
    likes: await serializePosts(liked, viewerId),
  });
});

exports.updateProfile = wrap(async (req, res) => {
  const { name, bio } = req.body || {};
  if (name !== undefined) req.user.name = name;
  if (bio !== undefined) req.user.bio = bio;
  await req.user.save();
  res.json(publicUser(req.user));
});

exports.toggleFollow = wrap(async (req, res) => {
  const target = await findById(User, req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found' });
  if (String(target._id) === String(req.user._id))
    return res.status(400).json({ error: "You can't follow yourself" });

  const already = hasId(req.user.following, target._id);
  if (already) {
    await User.updateOne({ _id: req.user._id }, { $pull: { following: target._id } });
    await User.updateOne({ _id: target._id }, { $pull: { followers: req.user._id } });
  } else {
    await follow(req.user._id, target._id);
  }
  const fresh = await User.findById(target._id);
  res.json({ following: !already, followersCount: fresh.followers.length });
});
