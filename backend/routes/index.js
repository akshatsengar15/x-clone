const router = require('express').Router();
const requireAuth = require('../middleware/auth');
const auth = require('../controllers/auth');
const users = require('../controllers/users');
const posts = require('../controllers/posts');
const explore = require('../controllers/explore');

// Auth
router.post('/auth/signup', auth.signup);
router.post('/auth/login', auth.login);
router.get('/auth/me', requireAuth, auth.me);

// Users
router.put('/users/onboarding', requireAuth, users.onboarding);
router.put('/users/profile', requireAuth, users.updateProfile);
router.get('/users/:handle', requireAuth, users.getProfile);
router.post('/users/:id/follow', requireAuth, users.toggleFollow);

// Posts (fixed paths like /feed and /bookmarks must come BEFORE /:id)
router.get('/posts/feed', requireAuth, posts.feed);
router.get('/posts/bookmarks', requireAuth, posts.bookmarks);
router.post('/posts', requireAuth, posts.createPost);
router.get('/posts/:id', requireAuth, posts.getPost);
router.delete('/posts/:id', requireAuth, posts.deletePost);
router.post('/posts/:id/like', requireAuth, posts.like);
router.post('/posts/:id/repost', requireAuth, posts.repost);
router.post('/posts/:id/bookmark', requireAuth, posts.bookmark);
router.post('/posts/:id/reply', requireAuth, posts.reply);

// Explore & notifications
router.get('/search', requireAuth, explore.search);
router.get('/trends', requireAuth, explore.trends);
router.get('/notifications', requireAuth, explore.notifications);

module.exports = router;
