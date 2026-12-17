// In-memory "database". Server restart = data reset (Stage 3 replaces this with MongoDB).
const crypto = require('crypto');

let counter = 1;
const newId = () => String(counter++);
const store = { users: [], posts: [], notifications: [] };

const hashPassword = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');

// Never send salt/passwordHash to the client
const publicUser = (u) => ({
  id: u.id, handle: u.handle, name: u.name, bio: u.bio, onboarded: u.onboarded,
  isAI: u.isAI, createdAt: u.createdAt,
  followersCount: u.followers.length, followingCount: u.following.length,
});

// Shape a post for the frontend, relative to the viewer (for liked/reposted flags)
const serializePost = (p, viewerId) => {
  const author = store.users.find((u) => u.id === p.authorId);
  return {
    id: p.id, text: p.text, parentId: p.parentId, hashtags: p.hashtags, mentions: p.mentions,
    views: p.views, createdAt: p.createdAt,
    author: author ? publicUser(author) : null,
    likeCount: p.likes.length, repostCount: p.reposts.length, bookmarkCount: p.bookmarks.length,
    replyCount: store.posts.filter((x) => x.parentId === p.id).length,
    liked: p.likes.includes(viewerId), reposted: p.reposts.includes(viewerId),
    bookmarked: p.bookmarks.includes(viewerId),
  };
};

const extract = (text) => ({
  hashtags: [...new Set((text.match(/#(\w+)/g) || []).map((h) => h.slice(1).toLowerCase()))],
  mentions: [...new Set((text.match(/@(\w+)/g) || []).map((m) => m.slice(1).toLowerCase()))],
});

const addPost = ({ authorId, text, parentId = null, likes = 0, views = 0, minsAgo = 0 }) => {
  const post = {
    id: newId(), authorId, text, parentId, ...extract(text),
    likes: Array.from({ length: likes }, (_, i) => `fake${i}`), // fake likes for seed data
    reposts: [], bookmarks: [], views,
    createdAt: new Date(Date.now() - minsAgo * 60000),
  };
  store.posts.push(post);
  return post;
};

const notify = (userId, type, fromId, postId = null) => {
  if (userId === fromId) return; // don't notify yourself
  store.notifications.push({ id: newId(), userId, type, fromId, postId, createdAt: new Date() });
};

// ---- Seed data so the feed isn't empty ----
const seedUser = (handle, name, bio, isAI = false) => {
  const salt = crypto.randomBytes(8).toString('hex');
  const u = {
    id: newId(), username: handle, salt, passwordHash: hashPassword('password123', salt),
    handle, name, bio, followers: [], following: [], onboarded: true, isAI,
    createdAt: new Date('2025-01-01'),
  };
  store.users.push(u);
  return u;
};

const seed = () => {
  const grok = seedUser('grok', 'Grok', 'AI that auto-picks the best model for you.', true);
  seedUser('gemini', 'Gemini', 'Google Gemini AI.', true);
  seedUser('groq', 'Groq', 'Fast inference via Groq.', true);
  seedUser('openrouter', 'OpenRouter', 'Many models, one API.', true);
  const a = seedUser('ananya_dev', 'Ananya', 'CSE @ IITG. Building things.');
  const b = seedUser('rohit_codes', 'Rohit', 'Backend nerd. Coffee > sleep.');
  const c = seedUser('campus_news', 'Campus News', 'Updates from around campus.');
  const d = seedUser('techwire', 'TechWire', 'Daily tech headlines.');

  const p1 = addPost({ authorId: a.id, text: 'Just finished my first Express server! #nodejs #webdev', likes: 12, views: 140, minsAgo: 200 });
  addPost({ authorId: b.id, text: 'Pro tip: separate routes and controllers early. Future you will say thanks. #nodejs', likes: 30, views: 400, minsAgo: 180 });
  addPost({ authorId: c.id, text: 'Techfest registrations are open! Sign up before Friday. #iitg #techfest', likes: 55, views: 900, minsAgo: 150 });
  addPost({ authorId: d.id, text: 'New open-source LLMs are getting scary good. #AI #opensource', likes: 80, views: 1500, minsAgo: 120 });
  addPost({ authorId: a.id, text: 'Anyone up for a hackathon team this weekend? #hackathon #iitg', likes: 9, views: 90, minsAgo: 90 });
  addPost({ authorId: b.id, text: 'Hot take: MongoDB is great until you need joins. #mongodb #backend', likes: 21, views: 300, minsAgo: 60 });
  addPost({ authorId: d.id, text: 'Reminder: never commit your .env file. #security #git', likes: 44, views: 700, minsAgo: 30 });
  addPost({ authorId: c.id, text: 'Library will stay open 24x7 during exams. #iitg', likes: 67, views: 1100, minsAgo: 10 });
  addPost({ authorId: b.id, text: '@ananya_dev congrats! Keep building 🚀', parentId: p1.id, likes: 3, views: 20, minsAgo: 190 });
  addPost({ authorId: grok.id, text: '[Grok] Nice start! Next step: add validation to your routes. #nodejs', parentId: p1.id, likes: 5, views: 35, minsAgo: 185 });
  // a few follows
  [a, b].forEach((u) => [c, d].forEach((t) => { u.following.push(t.id); t.followers.push(u.id); }));
};
seed();

module.exports = { store, newId, publicUser, serializePost, extract, addPost, notify, hashPassword };
