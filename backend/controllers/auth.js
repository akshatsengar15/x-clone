const crypto = require('crypto');
const User = require('../models/User');
const { wrap, publicUser } = require('../utils');

const hashPassword = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');

exports.signup = wrap(async (req, res) => {
  const username = String((req.body || {}).username || '').toLowerCase().trim();
  const password = String((req.body || {}).password || '');
  if (!username || password.length < 6)
    return res.status(400).json({ error: 'username and password (min 6 chars) required' });
  if (await User.exists({ username }))
    return res.status(409).json({ error: 'Username already taken' });

  const salt = crypto.randomBytes(8).toString('hex');
  const user = await User.create({ username, salt, passwordHash: hashPassword(password, salt), name: username });
  res.status(201).json(publicUser(user));
});

exports.login = wrap(async (req, res) => {
  const username = String((req.body || {}).username || '').toLowerCase().trim();
  const password = String((req.body || {}).password || '');
  const user = await User.findOne({ username });
  if (!user || user.passwordHash !== hashPassword(password, user.salt))
    return res.status(401).json({ error: 'Invalid username or password' });
  res.json(publicUser(user));
});

exports.me = wrap(async (req, res) =>
  res.json({ ...publicUser(req.user), following: req.user.following.map(String) }));
