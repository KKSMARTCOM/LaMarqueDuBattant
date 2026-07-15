/**
 * server.js — Serveur Express principal
 * Sources de données : PostgreSQL (via server/db.js)
 * Images            : Cloudinary (via server/config/cloudinary.js)
 */

require('dotenv').config({ path: __dirname + '/.env' });

const express    = require('express');
const cors       = require('cors');
const bodyParser = require('body-parser');
const path       = require('path');
const fs         = require('fs');

const IS_DEV  = (process.env.NODE_ENV || 'development') === 'development';
const BUILD   = path.join(__dirname, '../build');

// ── Routes ──────────────────────────────────────────────────
const authRoutes       = require('./routes/auth');
const usersRoutes      = require('./routes/users');
const articlesRoutes   = require('./routes/articles');
const eventsRoutes     = require('./routes/events');
const collectionsRoutes = require('./routes/collections');
const filtersRoutes    = require('./routes/filters');
const brandInfoRoutes  = require('./routes/brandInfo');
const uploadRoutes     = require('./routes/upload');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── CORS ────────────────────────────────────────────────────
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:3030',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3030',
];

app.use(cors({
  origin: (origin, cb) => {
    // Autoriser les requêtes sans origin (ex: Postman, mobile)
    if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
    cb(new Error(`CORS bloqué pour l'origine: ${origin}`));
  },
  methods:          ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders:   ['Content-Type', 'Authorization'],
  credentials:      true,
  optionsSuccessStatus: 204,
}));
app.options('*', cors());

// ── Body parsers (exclure les routes upload — multer gère leur body) ─
app.use((req, res, next) => {
  // Ne pas appliquer bodyParser sur les routes upload multipart
  if (req.path.startsWith('/api/upload')) return next();
  bodyParser.json({ limit: '10mb' })(req, res, (err) => {
    if (err) return next(err);
    bodyParser.urlencoded({ extended: true, limit: '10mb' })(req, res, next);
  });
});

// ── Assets statiques ─────────────────────────────────────────
// En production : servir le build React
if (!IS_DEV && fs.existsSync(BUILD)) {
  app.use(express.static(BUILD));
}
// Images legacy (toujours servies quel que soit l'env)
app.use('/assets/images', express.static(path.join(__dirname, '../public/assets/images')));
app.use('/images',        express.static(path.join(__dirname, '../public/assets/images')));
app.use('/data',          express.static(path.join(__dirname, '../public/data')));

// ── Logging minimal ─────────────────────────────────────────
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  next();
});

// ── Routes API ───────────────────────────────────────────────
app.use('/api/auth',        authRoutes);
app.use('/api/users',       usersRoutes);
app.use('/api/articles',    articlesRoutes);
app.use('/api/events',      eventsRoutes);
app.use('/api/collections', collectionsRoutes);
app.use('/api/filters',     filtersRoutes);
app.use('/api/brand-info',  brandInfoRoutes);
app.use('/api/site-info',   brandInfoRoutes);   // alias rétrocompatibilité
app.use('/api/upload',      uploadRoutes);

// ── Route de santé ───────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
  try {
    const pool = require('./db');
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'disconnected', error: err.message });
  }
});

// ── SPA fallback (React Router) — prod uniquement ────────────
if (!IS_DEV && fs.existsSync(BUILD)) {
  app.get('*', (_req, res) => {
    res.sendFile(path.join(BUILD, 'index.html'));
  });
} else if (IS_DEV) {
  // En dev : les routes inconnues retournent un 404 JSON propre
  app.use((_req, res, next) => {
    if (_req.path.startsWith('/api')) return next();
    res.status(404).json({ error: 'Route inconnue — le front React tourne sur le port 3030 en mode dev' });
  });
}

// ── Gestion globale des erreurs ──────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err.message);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'development' ? err.message : 'Erreur interne du serveur',
  });
});

// ── Démarrage ────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Serveur démarré sur http://localhost:${PORT}`);
  console.log(`   Base de données : ${process.env.DATABASE_URL}`);
  console.log(`   Cloudinary      : ${process.env.CLOUDINARY_CLOUD_NAME}`);
  console.log(`   Environnement   : ${process.env.NODE_ENV || 'development'}\n`);
});
