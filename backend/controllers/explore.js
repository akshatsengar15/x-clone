const User = require('../models/User');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const { wrap, publicUser, serializePosts } = require('../utils');

exports.search = wrap(async (req, res) => {
  const q = String(req.query.q || '').replace(/^[@#]/, '').trim();
  if (!q) return res.json({ users: [], posts: [] });
  // special characters ko escape karte hain taaki regex na toote
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const users = await User.find({ handle: { $exists: true }, $or: [{ handle: re }, { name: re }] });
  const posts = await Post.find({ text: re }).sort({ createdAt: -1 });
  res.json({ users: users.map(publicUser), posts: await serializePosts(posts, req.user._id) });
});

// sabse zyada use hone wale 10 hashtags
exports.trends = wrap(async (_req, res) => {
  const top = await Post.aggregate([
    { $unwind: '$hashtags' },
    { $group: { _id: '$hashtags', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: 10 },
  ]);
  res.json(top.map((t) => ({ tag: t._id, count: t.count })));
});

exports.notifications = wrap(async (req, res) => {
  const list = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).populate('from');
  res.json(list.filter((n) => n.from).map((n) => ({
    id: String(n._id), type: n.type, postId: n.post ? String(n.post) : null,
    createdAt: n.createdAt, from: publicUser(n.from),
  })));
});
