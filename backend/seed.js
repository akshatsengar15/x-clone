// Database mein sample data daalta hai: npm run seed
const crypto = require('crypto');
const mongoose = require('mongoose');
const connect = require('./db');
const User = require('./models/User');
const Post = require('./models/Post');

const ACCOUNTS = [
  ['grok', 'Grok', 'AI that auto-picks the best model for you.', true],
  ['gemini', 'Gemini', 'Google Gemini AI.', true],
  ['groq', 'Groq', 'Fast inference via Groq.', true],
  ['openrouter', 'OpenRouter', 'Many models, one API.', true],
  ['ananya_dev', 'Ananya', 'CSE @ IITG. Building things.'],
  ['rohit_codes', 'Rohit', 'Backend nerd. Coffee > sleep.'],
  ['campus_news', 'Campus News', 'Updates from around campus.'],
  ['techwire', 'TechWire', 'Daily tech headlines.'],
];

// [author, text]
const POSTS = [
  ['ananya_dev', 'Just finished my first Express server! #nodejs #webdev'],
  ['rohit_codes', 'Separate routes and controllers early. Future you will say thanks. #nodejs'],
  ['campus_news', 'Techfest registrations are open! Sign up before Friday. #iitg #techfest'],
  ['techwire', 'New open-source LLMs are getting scary good. #AI #opensource'],
  ['ananya_dev', 'Anyone up for a hackathon team this weekend? #hackathon #iitg'],
  ['rohit_codes', 'Hot take: MongoDB is great until you need joins. #mongodb #backend'],
  ['techwire', 'Reminder: never commit your .env file. #security #git'],
  ['campus_news', 'Library will stay open 24x7 during exams. #iitg'],
  ['ananya_dev', 'CSS Flexbox finally makes sense to me. #webdev #css'],
  ['rohit_codes', 'Spent two hours on a bug. It was a missing await. #javascript'],
  ['campus_news', 'Coding Club session this Saturday. Bring your laptop! #iitg #coding'],
  ['techwire', 'JavaScript is still everywhere, from browsers to servers. #javascript #webdev'],
  ['ananya_dev', 'Learning Git branches today. Pull requests are less scary now. #git #opensource'],
  ['rohit_codes', 'Indexes can turn a slow query into a fast one. #mongodb #backend'],
  ['campus_news', 'Inter-hostel football starts next week. #iitg #sports'],
  ['techwire', 'Developers are using AI tools to read docs faster. #AI #coding'],
  ['ananya_dev', 'Dark mode or light mode? Choose wisely. @rohit_codes #webdev'],
  ['rohit_codes', 'Dark mode, obviously. @ananya_dev #webdev'],
  ['campus_news', 'Winter fest volunteers needed. DM to join. #techfest #iitg'],
  ['techwire', 'Strong passwords and 2FA save you a lot of pain. #security'],
  ['ananya_dev', 'My project now saves data in a real database! #mongodb #nodejs'],
  ['rohit_codes', 'Read the error message first. Then read it again. #coding'],
];

// [author, parent post ka index, text]
const REPLIES = [
  ['rohit_codes', 0, '@ananya_dev congrats! Keep building 🚀'],
  ['grok', 0, 'Nice start! Next step: add validation to your routes. #nodejs'],
  ['ananya_dev', 5, 'You can use populate for most of those cases. #mongodb'],
  ['campus_news', 4, 'Post your team size, people here are looking too. #hackathon'],
];

const extract = (text) => ({
  hashtags: [...new Set((text.match(/#\w+/g) || []).map((h) => h.slice(1).toLowerCase()))],
  mentions: [...new Set((text.match(/@\w+/g) || []).map((m) => m.slice(1).toLowerCase()))],
});

async function seedUsers() {
  const users = {};
  for (const [handle, name, bio, isAI = false] of ACCOUNTS) {
    let user = await User.findOne({ username: handle });
    if (!user) {
      const salt = crypto.randomBytes(8).toString('hex');
      const passwordHash = crypto.scryptSync('password123', salt, 32).toString('hex');
      user = await User.create({ username: handle, handle, name, bio, isAI, salt, passwordHash, onboarded: true });
    }
    users[handle] = user;
  }
  return users;
}

// Pehle se ho to dobara nahi banata (duplicate se bachne ke liye)
async function addPost(author, text, minsAgo, parentPostId = null) {
  const found = await Post.findOne({ author: author._id, text });
  return found || Post.create({
    author: author._id, text, parentPostId, ...extract(text),
    createdAt: new Date(Date.now() - minsAgo * 60000),
  });
}

async function seed() {
  await connect();
  const users = await seedUsers();
  const humans = Object.values(users).filter((u) => !u.isAI);
  const posts = [];

  for (const [i, [handle, text]] of POSTS.entries()) {
    const post = await addPost(users[handle], text, (POSTS.length - i) * 30);
    // engagement counts
    post.likes = humans.slice(0, (i % 4) + 1).map((u) => u._id);
    post.reposts = humans.slice(0, i % 3).map((u) => u._id);
    post.views = 50 + i * 37;
    posts.push(await post.save());
  }
  for (const [handle, parent, text] of REPLIES) {
    await addPost(users[handle], text, 5, posts[parent]._id);
  }

  // kuch follows ($addToSet duplicate nahi banne deta)
  for (const a of [users.ananya_dev, users.rohit_codes]) {
    for (const b of [users.campus_news, users.techwire]) {
      await User.updateOne({ _id: a._id }, { $addToSet: { following: b._id } });
      await User.updateOne({ _id: b._id }, { $addToSet: { followers: a._id } });
    }
  }

  console.log(`Seeded: ${await User.countDocuments()} users, ${await Post.countDocuments()} posts`);
}

seed()
  .catch((err) => { console.error(err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
