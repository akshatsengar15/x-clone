const User = require('../models/User');
const { wrap, findById } = require('../utils');

// No JWT (task ke hisaab se). Client x-user-id header mein user id bhejta hai.
module.exports = wrap(async (req, res, next) => {
  const user = await findById(User, req.header('x-user-id'));
  if (!user) return res.status(401).json({ error: 'Not logged in (missing/invalid x-user-id header)' });
  req.user = user;
  next();
});
