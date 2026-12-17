const { store } = require('../store');

// No JWT (as per task). Client sends the logged-in user's id in the "x-user-id" header.
module.exports = (req, res, next) => {
  const user = store.users.find((u) => u.id === req.header('x-user-id'));
  if (!user) return res.status(401).json({ error: 'Not logged in (missing/invalid x-user-id header)' });
  req.user = user;
  next();
};
