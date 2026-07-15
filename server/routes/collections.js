/**
 * routes/collections.js — CRUD collections
 */
const express = require('express');
const router  = express.Router();
const pool    = require('../db');
const { requireAuth } = require('../middleware/auth');
const { createUploader, deleteFromCloudinary } = require('../config/cloudinary');

const upload = createUploader('lmdb/collections');
const toArr  = (v) => (Array.isArray(v) ? v : []);

const rowToCollection = (r) => ({
  id:                r.id,
  nom:               r.nom,
  slogan:            r.slogan,
  categorie:         r.categorie,
  description:       r.description,
  annee:             r.annee,
  couleur_principale: r.couleur_principale,
  date_lancement:    r.date_lancement,
  visible:           r.visible,
  images:            toArr(r.images),
  articles:          toArr(r.articles),
  created_at:        r.created_at,
  updated_at:        r.updated_at,
});

/* ── GET /api/collections ── */
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM collections ORDER BY id ASC');
    res.json(rows.map(rowToCollection));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── GET /api/collections/:id ── */
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM collections WHERE id=$1', [parseInt(req.params.id, 10)]
    );
    if (!rows.length) return res.status(404).json({ error: 'Collection non trouvée' });
    res.json(rowToCollection(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── POST /api/collections ── */
router.post('/', requireAuth, upload.single('image'), async (req, res) => {
  try {
    const b      = req.body;
    const images = typeof b.images === 'string' ? JSON.parse(b.images) : toArr(b.images);

    const { rows } = await pool.query(
      `INSERT INTO collections
        (nom, slogan, categorie, description, annee, couleur_principale, date_lancement, visible, images, articles)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [
        b.nom, b.slogan || null, b.categorie || null, b.description || null,
        b.annee ? parseInt(b.annee, 10) : null,
        b.couleur_principale || null,
        b.date_lancement     || null,
        b.visible !== undefined ? b.visible === 'true' || b.visible === true : true,
        JSON.stringify(images),
        typeof b.articles === 'string' ? JSON.parse(b.articles) : toArr(b.articles),
      ]
    );
    res.status(201).json(rowToCollection(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── PUT /api/collections/:id ── */
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const b  = req.body;
    const images = typeof b.images === 'string' ? JSON.parse(b.images) : toArr(b.images);

    const { rows } = await pool.query(
      `UPDATE collections SET
        nom=$1, slogan=$2, categorie=$3, description=$4, annee=$5,
        couleur_principale=$6, date_lancement=$7, visible=$8, images=$9, articles=$10
       WHERE id=$11 RETURNING *`,
      [
        b.nom, b.slogan || null, b.categorie || null, b.description || null,
        b.annee ? parseInt(b.annee, 10) : null,
        b.couleur_principale || null,
        b.date_lancement     || null,
        b.visible !== undefined ? b.visible === 'true' || b.visible === true : true,
        JSON.stringify(images),
        typeof b.articles === 'string' ? JSON.parse(b.articles) : toArr(b.articles),
        id,
      ]
    );
    if (!rows.length) return res.status(404).json({ error: 'Collection non trouvée' });
    res.json(rowToCollection(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── DELETE /api/collections/:id ── */
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM collections WHERE id=$1', [parseInt(req.params.id, 10)]
    );
    if (!rowCount) return res.status(404).json({ error: 'Collection non trouvée' });
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
