const crypto = require('crypto');
const { store, newId, publicUser, hashPassword } = require('../store');

exports.signup = (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password || password.length < 6)
    return res.status(400).json({ error: 'username and password (min 6 chars) required' });
  const uname = username.toLowerCase().trim();
  if (store.users.some((u) => u.username === uname))
    return res.status(409).json({ error: 'Username already taken' });

  const salt = crypto.randomBytes(8).toString('hex');
  const user = {
    id: newId(), username: uname, salt, passwordHash: hashPassword(password, salt),
    handle: null, name: uname, bio: '', followers: [], following: [],
    onboarded: false, isAI: false, createdAt: new Date(),
  };
  store.users.push(user);
  res.status(201).json(publicUser(user));
};

exports.login = (req, res) => {
  const { username, password } = req.body || {};
  const user = store.users.find((u) => u.username === (username || '').toLowerCase());
  if (!user || user.passwordHash !== hashPassword(password || '', user.salt))
    return res.status(401).json({ error: 'Invalid username or password' });
  res.json(publicUser(user));
};

exports.me = (req, res) => res.json({ ...publicUser(req.user), following: req.user.following });
