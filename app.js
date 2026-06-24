const express    = require('express');
const cors       = require('cors');
const helmet     = require('helmet');
const compression = require('compression');
const rateLimit  = require('express-rate-limit');

const authRoutes      = require('./src/routes/auth');
const novelRoutes     = require('./src/routes/novels');
const chapterRoutes   = require('./src/routes/chapters');
const bookmarkRoutes  = require('./src/routes/bookmarks');
const commentRoutes   = require('./src/routes/comments');
const searchRoutes    = require('./src/routes/search');

const app = express();

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:3000', 'http://localhost:3001'];

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error('Not allowed by CORS: ' + origin));
  },
  credentials: true,
}));

// ── Core middleware ────────────────────────────────────────────────────────────
app.use(helmet());
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Rate limiting ─────────────────────────────────────────────────────────────
app.use(rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
}));

// ── Health check ──────────────────────────────────────────────────────────────
const mongoose = require('mongoose');
app.get('/health', (_, res) => res.json({
  status: 'ok',
  ts: Date.now(),
  db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
}));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/auth',     authRoutes);
app.use('/api/novels',   novelRoutes);
app.use('/api/chapters', chapterRoutes);
app.use('/api/users',    bookmarkRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/search',   searchRoutes);

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('[error]', err.message);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error' });
});

module.exports = app;
