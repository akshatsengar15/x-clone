# X Clone

A text-based clone of X built for the Coding Club IITG recruitment task.

**Stack:** HTML, CSS, JavaScript, Node.js, Express, MongoDB, Mongoose

## Completed stages

- Stage 1: Frontend (light theme, 3-column layout, all screens, optional dark mode)
- Stage 2: REST APIs and username/password auth
- Stage 3: MongoDB persistence and seed script
- Stage 4: LLM replies with @grok auto-routing and provider fallback (see ARCHITECTURE.pdf)

Stage 5 (Redis) is not implemented.

## Setup

You need Node.js, a MongoDB database (local or Atlas) and Python 3 to serve the frontend.

### Backend

```bash
cd backend
npm install
cp .env.example .env    # then fill in the values in .env
npm run seed            # adds sample accounts and posts
npm start               # http://localhost:5001
```

### Frontend

In a second terminal:

```bash
cd frontend
python3 -m http.server 5500
```

Open http://localhost:5500

**Demo login:** `ananya_dev` / `password123`

## AI tags

Mention `@groq`, `@gemini`, `@openrouter` or `@grok` in a post or reply. Add `GROQ_API_KEY`, `GEMINI_API_KEY` and `OPENROUTER_API_KEY` to `backend/.env`.

## Features

- Sign up, log in and onboarding
- For you and Following feeds with a new-posts button
- Posts with a 280-character limit, hashtags and mentions
- Like, repost, bookmark, reply, delete and view counts
- Profiles, edit profile and follow/unfollow
- Search, trending hashtags and notifications

## Folder structure

```
backend/
  controllers/  request handling
  middleware/   login check
  models/       Mongoose schemas
  routes/       API routes
  ai.js         LLM calls, routing and fallback
  seed.js       sample data
frontend/
  shared/       common JS and CSS
  <page>/       HTML, JS and CSS for each page
```

## Auth note

As allowed by the task, there is no JWT. The client sends the user id in the `x-user-id` header. This is not secure enough for a real application.

## Demo Video
[Watch the demo](https://drive.google.com/file/d/1Ne_3cl2s67ZJheYyelr6zjgHmBjvaBSa/view?usp=sharing)
