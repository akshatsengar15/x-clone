const express = require('express');
const cors = require('cors');
const connect = require('./db'); // yeh .env bhi load karta hai
const routes = require('./routes');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api', routes);
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === 11000) return res.status(409).json({ error: 'Already taken' });
  res.status(err.status || 500).json({ error: 'Something went wrong' });
});

const PORT = process.env.PORT || 5001;

// pehle database connect, phir server start
connect()
  .then(() => app.listen(PORT, '0.0.0.0', () => console.log(`API running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
