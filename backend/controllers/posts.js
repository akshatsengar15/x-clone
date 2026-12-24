const User = require('../models/User');
const Post = require('../models/Post');
const Notification = require('../models/Notification');
const { replyAsAI } = require('../ai');
const { wrap, hasId, findById, serializePosts, serializePost, extract, notify } = require('../utils');

exports.feed = wrap(async (req, res) => {
  const filter = { parentPostId: null }; // sirf top-level posts
  if (req.query.tab === 'following') filter.author = { $in: [...req.user.following, req.user._id] };
  const posts = await Post.find(filter).sort({ createdAt: -1 });
  res.json(await serializePosts(posts, req.user._id));
});

const create = async (req, res, parent = null) => {
  const text = String((req.body || {}).text || '').trim();
  if (!text || text.length > 280) return res.status(400).json({ error: 'Text must be 1-280 characters' });

  const post = await Post.create({
    author: req.user._id, text, parentPostId: parent ? parent._id : null, ...extract(text),
  });
  if (parent) await notify(parent.author, 'reply', req.user._id, post._id);
  const mentioned = await User.find({ handle: { $in: post.mentions }, isAI: false });
  for (const u of mentioned) await notify(u._id, 'mention', req.user._id, post._id);
  await replyAsAI(post, req.user._id, notify);
  res.status(201).json(await serializePost(post, req.user._id));
};

exports.createPost = wrap((req, res) => create(req, res));

exports.reply = wrap(async (req, res) => {
  const parent = await findById(Post, req.params.id);
  if (!parent) return res.status(404).json({ error: 'Post not found' });
  await create(req, res, parent);
});

exports.getPost = wrap(async (req, res) => {
  const post = await findById(Post, req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  await Post.updateOne({ _id: post._id }, { $inc: { views: 1 } }, { timestamps: false });
  post.views += 1;
  const replies = await Post.find({ parentPostId: post._id }).sort({ createdAt: 1 });
  res.json({
    post: await serializePost(post, req.user._id),
    replies: await serializePosts(replies, req.user._id),
  });
});

exports.deletePost = wrap(async (req, res) => {
  const post = await findById(Post, req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (String(post.author) !== String(req.user._id))
    return res.status(403).json({ error: 'You can only delete your own posts' });
  const ids = [post._id, ...(await Post.find({ parentPostId: post._id }).distinct('_id'))];
  await Post.deleteMany({ _id: { $in: ids } });
  await Notification.deleteMany({ post: { $in: ids } });
  res.json({ deleted: true });
});

// Like / repost / bookmark ek hi tarah kaam karte hain
const toggle = (field, notifType) => wrap(async (req, res) => {
  const post = await findById(Post, req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const on = hasId(post[field], req.user._id);
  await Post.updateOne({ _id: post._id }, { [on ? '$pull' : '$addToSet']: { [field]: req.user._id } });
  if (!on && notifType) await notify(post.author, notifType, req.user._id, post._id);
  res.json(await serializePost(await Post.findById(post._id), req.user._id));
});
exports.like = toggle('likes', 'like');
exports.repost = toggle('reposts', 'repost');
exports.bookmark = toggle('bookmarks', null);

exports.bookmarks = wrap(async (req, res) => {
  const posts = await Post.find({ bookmarks: req.user._id }).sort({ createdAt: -1 });
  res.json(await serializePosts(posts, req.user._id));
});
