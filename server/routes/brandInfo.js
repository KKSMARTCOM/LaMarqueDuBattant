/**
 * routes/brandInfo.js — Infos marque (une seule ligne JSONB, id=1 toujours)
 * GET  /api/brand-info         → lecture publique
 * PUT  /api/brand-info         → mise à jour complète (admin)
 */
const express = require('express');
const router  = express.Router();
const pool    = require('../db');
const { requireAuth } = require('../middleware/auth');

/* ── GET /api/brand-info ── */
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT data FROM brand_info WHERE id = 1');
    if (!rows.length) return res.status(404).json({ error: 'Aucune info marque trouvée' });
    res.json(rows[0].data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── PUT /api/brand-info ── */
router.put('/', requireAuth, async (req, res) => {
  try {
    const data = { ...req.body, lastUpdated: new Date().toISOString().split('T')[0] };

    const { rows } = await pool.query(
      `INSERT INTO brand_info (id, data) VALUES (1, $1)
       ON CONFLICT (id) DO UPDATE SET data = $1, updated_at = NOW()
       RETURNING data`,
      [JSON.stringify(data)]
    );
    res.json({ success: true, message: 'Informations mises à jour', data: rows[0].data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
