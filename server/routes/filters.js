/**
 * routes/filters.js — Filtres produits (une seule ligne JSONB)
 */
const express = require('express');
const router  = express.Router();
const pool    = require('../db');
const { requireAuth } = require('../middleware/auth');

/* ── GET /api/filters ── */
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT data FROM product_filters WHERE id = 1');
    if (!rows.length) {
      // Retourner des valeurs par défaut si pas encore initialisé
      return res.json({
        categories: ['Tshirt','Pantalon','Veste','Chaussure','Accessoire','Bijou'],
        collections: [],
        couleurs: [],
        remises: ['Sans remise','-10%','-20%','-30%','-40%','-50%'],
        tailles: ['XS','S','M','L','XL','XXL','XXXL'],
        sexe: ['Homme','Femme','Unisexe'],
      });
    }
    // Fusionner les collections dynamiques depuis la table collections
    const { rows: cols } = await pool.query(
      'SELECT id, nom AS name FROM collections WHERE visible = true ORDER BY id ASC'
    );
    const data = { ...rows[0].data, collections: cols };
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── PUT /api/filters  (remplace tout l'objet) ── */
router.put('/', requireAuth, async (req, res) => {
  try {
    const data = req.body;
    const { rows } = await pool.query(
      `INSERT INTO product_filters (id, data) VALUES (1, $1)
       ON CONFLICT (id) DO UPDATE SET data = $1
       RETURNING data`,
      [JSON.stringify(data)]
    );
    res.json(rows[0].data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
