// Controllers ke common helper functions
const { isValidObjectId } = require('mongoose');
const Post = require('./models/Post');
const Notification = require('./models/Notification');

// async function ka error Express ke error handler tak pahunchata hai
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

const hasId = (list, id) => list.some((x) => String(x) === String(id));

// galat id par crash ke bajay null
const findById = (Model, id) => (isValidObjectId(id) ? Model.findById(id) : null);

// salt aur passwordHash client ko kabhi nahi bhejte
const publicUser = (u) => ({
  id: String(u._id), handle: u.handle || null, name: u.name, bio: u.bio,
  onboarded: u.onboarded, isAI: u.isAI, createdAt: u.createdAt,
  followersCount: u.followers.length, followingCount: u.following.length,
});

// Posts ko frontend wale format mein badalta hai
async function serializePosts(posts, viewerId) {
  await Post.populate(posts, { path: 'author' });
  const counts = await Post.aggregate([
    { $match: { parentPostId: { $in: posts.map((p) => p._id) } } },
    { $group: { _id: '$parentPostId', n: { $sum: 1 } } },
  ]);
  const replies = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  return posts.map((p) => ({
    id: String(p._id), text: p.text, parentId: p.parentPostId ? String(p.parentPostId) : null,
    hashtags: p.hashtags, mentions: p.mentions, views: p.views, createdAt: p.createdAt,
    author: p.author ? publicUser(p.author) : null,
    likeCount: p.likes.length, repostCount: p.reposts.length, bookmarkCount: p.bookmarks.length,
    replyCount: replies[String(p._id)] || 0,
    liked: hasId(p.likes, viewerId), reposted: hasId(p.reposts, viewerId),
    bookmarked: hasId(p.bookmarks, viewerId),
  }));
}

const serializePost = async (post, viewerId) => (await serializePosts([post], viewerId))[0];

const extract = (text) => ({
  hashtags: [...new Set((text.match(/#\w+/g) || []).map((h) => h.slice(1).toLowerCase()))],
  mentions: [...new Set((text.match(/@\w+/g) || []).map((m) => m.slice(1).toLowerCase()))],
});

const notify = async (user, type, from, post = null) => {
  if (String(user) === String(from)) return; // khud ko notification nahi
  await Notification.create({ user, type, from, post });
};

module.exports = { wrap, hasId, findById, publicUser, serializePosts, serializePost, extract, notify };
