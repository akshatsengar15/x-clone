# X Clone Backend

Node.js + Express backend (in-memory store) for the X clone.

## Setup
1. `npm install`
2. `npm start`

Server runs on http://localhost:5001

## Auth
No JWT (as per task). Send the logged-in user's id in the `x-user-id` header.
Seed users have password `password123`.

## Endpoints
- POST /api/auth/signup, POST /api/auth/login, GET /api/auth/me
- PUT /api/users/onboarding, PUT /api/users/profile, GET /api/users/:handle, POST /api/users/:id/follow
- GET /api/posts/feed?tab=foryou|following, POST /api/posts, GET /api/posts/:id, DELETE /api/posts/:id
- POST /api/posts/:id/like | repost | bookmark | reply
- GET /api/posts/bookmarks
- GET /api/search?q=, GET /api/trends, GET /api/notifications