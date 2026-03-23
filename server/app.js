const express = require('express');
const cors    = require('cors');
const app     = express();

// ── Middleware ───────────────────────────────────────────
app.use(cors({
  origin: '*',          // allow all origins in dev
  methods: ['GET','POST','PUT','DELETE'],
  allowedHeaders: ['Content-Type','Authorization'],
}));
app.use(express.json());

// ── Routes ───────────────────────────────────────────────
app.use('/api/auth',        require('./routes/auth.routes'));
app.use('/api/profile',     require('./routes/profile.routes'));
app.use('/api/aptitude',    require('./routes/aptitude.routes'));
app.use('/api/test',        require('./routes/test.routes'));
app.use('/api/leaderboard', require('./routes/leaderboard.routes'));

// ── Health check ─────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'PlacementPrep API is running' });
});

// ── 404 handler ──────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
});

// ── Global error handler ─────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Server error:', err.message);
  res.status(err.status || 500).json({
    message: err.message || 'Internal server error',
  });
});

module.exports = app;
