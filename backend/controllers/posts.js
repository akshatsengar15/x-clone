const { store, newId, serializePost, extract, notify } = require('../store');

const findPost = (id) => store.posts.find((p) => p.id === id);

exports.feed = (req, res) => {
  const tab = req.query.tab === 'following' ? 'following' : 'foryou';
  let posts = store.posts.filter((p) => !p.parentId); // top-level only
  if (tab === 'following')
    posts = posts.filter((p) => req.user.following.includes(p.authorId) || p.authorId === req.user.id);
  posts.sort((a, b) => b.createdAt - a.createdAt);
  res.json(posts.map((p) => serializePost(p, req.user.id)));
};

const create = (req, res, parentId = null) => {
  const text = ((req.body || {}).text || '').trim();
  if (!text || text.length > 280) return res.status(400).json({ error: 'Text must be 1-280 characters' });
  if (parentId && !findPost(parentId)) return res.status(404).json({ error: 'Post not found' });

  const post = {
    id: newId(), authorId: req.user.id, text, parentId, ...extract(text),
    likes: [], reposts: [], bookmarks: [], views: 0, createdAt: new Date(),
  };
  store.posts.push(post);

  if (parentId) notify(findPost(parentId).authorId, 'reply', req.user.id, post.id);
  post.mentions.forEach((h) => {
    const u = store.users.find((x) => x.handle === h);
    if (u && !u.isAI) notify(u.id, 'mention', req.user.id, post.id);
    // TODO Stage 4: if u.isAI (grok/gemini/groq/openrouter) -> call the LLM and add its reply to this thread
  });
  res.status(201).json(serializePost(post, req.user.id));
};

exports.createPost = (req, res) => create(req, res, null);
exports.reply = (req, res) => create(req, res, req.params.id);

exports.getPost = (req, res) => {
  const post = findPost(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  post.views += 1; // view count increment
  const replies = store.posts
    .filter((p) => p.parentId === post.id)
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((p) => serializePost(p, req.user.id));
  res.json({ post: serializePost(post, req.user.id), replies });
};

exports.deletePost = (req, res) => {
  const post = findPost(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.authorId !== req.user.id) return res.status(403).json({ error: 'You can only delete your own posts' });
  store.posts = store.posts.filter((p) => p.id !== post.id && p.parentId !== post.id);
  res.json({ deleted: true });
};

// Like / repost / bookmark all work the same way, so one factory function handles them
const toggle = (field, notifType) => (req, res) => {
  const post = findPost(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const i = post[field].indexOf(req.user.id);
  if (i > -1) post[field].splice(i, 1);
  else {
    post[field].push(req.user.id);
    if (notifType) notify(post.authorId, notifType, req.user.id, post.id);
  }
  res.json(serializePost(post, req.user.id));
};
exports.like = toggle('likes', 'like');
exports.repost = toggle('reposts', 'repost');
exports.bookmark = toggle('bookmarks', null);

exports.bookmarks = (req, res) =>
  res.json(store.posts.filter((p) => p.bookmarks.includes(req.user.id)).map((p) => serializePost(p, req.user.id)));
