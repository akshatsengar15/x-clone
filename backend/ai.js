// Stage 4: @grok, @groq, @gemini, @openrouter ke jawab
const Post = require('./models/Post');
const User = require('./models/User');
const AIMessageMeta = require('./models/AIMessageMeta');

// Teeno providers ka API format OpenAI jaisa hai, isliye ek hi function kaafi hai
const PROVIDERS = {
  groq: {
    url: 'https://api.groq.com/openai/v1/chat/completions',
    key: () => process.env.GROQ_API_KEY,
    model: () => process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
  },
  gemini: {
    url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
    key: () => process.env.GEMINI_API_KEY,
    model: () => process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
  },
  openrouter: {
    url: 'https://openrouter.ai/api/v1/chat/completions',
    key: () => process.env.OPENROUTER_API_KEY,
    model: () => process.env.OPENROUTER_MODEL || 'openrouter/free',
  },
};
const AI_HANDLES = ['grok', ...Object.keys(PROVIDERS)];

// @grok: sawaal ke type ke hisaab se provider chunta hai
function route(text) {
  if (/\b(code|bug|error|debug|function|javascript|python|why|explain|solve|prove)\b/i.test(text)) return 'groq';
  if (/\b(write|poem|story|caption|joke|idea|tweet)\b/i.test(text)) return 'openrouter';
  return 'gemini'; // chhote factual sawaal
}

async function callProvider(name, messages) {
  const p = PROVIDERS[name];
  if (!p.key()) throw new Error(`${name}: API key missing`);
  const model = p.model();
  const start = Date.now();
  const res = await fetch(p.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.key()}` },
    body: JSON.stringify({ model, messages, max_tokens: 1000 }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    const err = new Error(`${name}: HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  const answer = data.choices?.[0]?.message?.content?.trim();
  if (!answer) throw new Error(`${name}: empty answer`);
  return {
    answer, model: data.model || model,
    tokens: data.usage?.total_tokens || 0, latencyMs: Date.now() - start,
  };
}

// Pehla provider fail ho to baaki try karo. 429 par ek baar ruk ke dobara.
async function callWithFallback(first, messages) {
  const order = [first, ...Object.keys(PROVIDERS).filter((n) => n !== first)];
  for (const name of order) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        return await callProvider(name, messages);
      } catch (err) {
        console.warn(err.message);
        if (err.status !== 429 || attempt === 2) break;
        await new Promise((done) => setTimeout(done, 1500));
      }
    }
  }
  return null;
}

// Parent posts ko upar tak jodta hai. Token bachane ke liye root + aakhri 5.
async function buildMessages(post) {
  const thread = [];
  let current = post;
  while (current) {
    await current.populate('author', 'handle');
    thread.unshift(current);
    current = current.parentPostId ? await Post.findById(current.parentPostId) : null;
  }
  const recent = thread.length > 6 ? [thread[0], ...thread.slice(-5)] : thread;
  const history = recent.map((p) => `@${p.author?.handle}: ${p.text}`).join('\n');
  return [
    { role: 'system', content: 'You reply inside a thread on a social app. Answer the last post in plain text, under 220 characters.' },
    { role: 'user', content: history },
  ];
}

// Post mein jitne AI tag hue hain, har ek ek reply deta hai
async function replyAsAI(post, askerId, notify) {
  for (const handle of post.mentions.filter((h) => AI_HANDLES.includes(h))) {
    try {
      const bot = await User.findOne({ handle, isAI: true });
      if (!bot) continue;
      const first = handle === 'grok' ? route(post.text) : handle;
      const result = await callWithFallback(first, await buildMessages(post));
      const text = result
        ? `[${result.model}] ${result.answer}`
        : 'AI abhi available nahi hai, thodi der baad try karo.';
      const reply = await Post.create({
        author: bot._id, parentPostId: post._id,
        text: text.length > 280 ? `${text.slice(0, 277)}...` : text,
      });
      if (result) {
        await AIMessageMeta.create({
          post: reply._id, modelUsed: result.model, tokens: result.tokens, latencyMs: result.latencyMs,
        });
      }
      await notify(askerId, 'reply', bot._id, reply._id);
    } catch (err) {
      console.error('AI reply failed:', err.message); // user ki post phir bhi save rahegi
    }
  }
}

module.exports = { replyAsAI, route, callWithFallback };
