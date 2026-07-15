/**
 * routes/articles.js — CRUD articles + batch + upload Cloudinary
 */
const express  = require('express');
const router   = express.Router();
const pool     = require('../db');
const { requireAuth }         = require('../middleware/auth');
const { createUploader, deleteFromCloudinary } = require('../config/cloudinary');

const upload = createUploader('lmdb/articles');

/* ── helpers ── */
const toArr = (v) => (Array.isArray(v) ? v : []);

/**
 * Normalise secondary_images pour pg :
 * accepte string JSON, tableau d'objets, tableau de strings
 */
const normalizeSecondaryImages = (val) => {
  if (!val) return [];
  if (typeof val === 'string') {
    try { val = JSON.parse(val); } catch { return []; }
  }
  if (!Array.isArray(val)) return [];
  // Chaque élément doit être { url, public_id } — on garde la forme
  return val.map(img =>
    typeof img === 'string' ? { url: img, public_id: null } : img
  );
};

/**
 * Normalise available_colors pour pg TEXT[] :
 * accepte string JSON ou tableau
 */
const normalizeColors = (val) => {
  if (!val) return [];
  if (typeof val === 'string') {
    try { val = JSON.parse(val); } catch { return val ? [val] : []; }
  }
  return Array.isArray(val) ? val : [];
};

/**
 * Normalise sizes pour pg TEXT[] :
 * accepte string JSON ou tableau
 */
const normalizeSizes = (val) => {
  if (!val) return [];
  if (typeof val === 'string') {
    try { val = JSON.parse(val); } catch { return val ? [val] : []; }
  }
  return Array.isArray(val) ? val : [];
};

/** Mappe une row PG → format attendu par le front */
const rowToArticle = (r) => ({
  id:               r.id,
  title:            r.title,
  summary:          r.summary,
  image:            r.image,
  image_public_id:  r.image_public_id,
  price:            r.price,
  discount_price:   r.discount_price,
  discount_percent: r.discount_percent,
  category:         r.category,
  sexe:             r.sexe,
  sizes:            toArr(r.sizes),
  availableColors:  toArr(r.available_colors),
  stockQuantity:    r.stock_quantity,
  // Toujours retourner des strings URL, jamais des objets {url, public_id}
  // Les composants front n'ont pas besoin du public_id pour l'affichage
  secondaryImages:  toArr(r.secondary_images).map(img => {
    if (!img) return null;
    if (typeof img === 'object') return img.url || null;
    return img;
  }).filter(Boolean),
  collectionId:     r.collection_id,
  status:           r.status,
  link:             r.link,
  dateAdded:        r.date_added,
  dateUpdated:      r.date_updated,
});

/* ──────────────────────────────────────────
   GET /api/articles
────────────────────────────────────────── */
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM articles ORDER BY date_added DESC'
    );
    res.json(rows.map(rowToArticle));
  } catch (err) {
    console.error('[articles GET /]', err.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/* ──────────────────────────────────────────
   GET /api/articles/:id
────────────────────────────────────────── */
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM articles WHERE id = $1',
      [parseInt(req.params.id, 10)]
    );
    if (!rows.length) return res.status(404).json({ error: 'Article non trouvé' });
    res.json(rowToArticle(rows[0]));
  } catch (err) {
    console.error('[articles GET /:id]', err.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/* ──────────────────────────────────────────
   POST /api/articles  (avec upload image optionnel)
────────────────────────────────────────── */
router.post('/', requireAuth, upload.single('image'), async (req, res) => {
  try {
    const body = req.body;
    const imageUrl      = req.file ? req.file.path       : (body.image      || null);
    const imagePublicId = req.file ? req.file.filename   : (body.image_public_id || null);

    const { rows } = await pool.query(
      `INSERT INTO articles
        (title, summary, image, image_public_id, price, discount_price, discount_percent,
         category, sexe, sizes, available_colors, stock_quantity, secondary_images,
         collection_id, status, link)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       RETURNING *`,
      [
        body.title,
        body.summary         || null,
        imageUrl,
        imagePublicId,
        parseFloat(body.price)            || 0,
        parseFloat(body.discount_price)   || null,
        parseInt(body.discount_percent, 10) || 0,
        body.category        || null,
        body.sexe            || 'Unisexe',
        toArr(typeof body.sizes === 'string' ? JSON.parse(body.sizes) : body.sizes),
        toArr(typeof body.availableColors === 'string' ? JSON.parse(body.availableColors) : body.availableColors),
        parseInt(body.stockQuantity, 10)  || 0,
        typeof body.secondaryImages === 'string' ? JSON.parse(body.secondaryImages) : toArr(body.secondaryImages),
        body.collectionId    ? parseInt(body.collectionId, 10) : null,
        body.status          || 'draft',
        body.link            || null,
      ]
    );
    res.status(201).json(rowToArticle(rows[0]));
  } catch (err) {
    console.error('[articles POST /]', err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ──────────────────────────────────────────
   PUT /api/articles/:id  (avec upload image optionnel)
────────────────────────────────────────── */
router.put('/:id', requireAuth, upload.single('image'), async (req, res) => {
  try {
    const id   = parseInt(req.params.id, 10);
    const body = req.body;

    // Si nouvelle image uploadée → supprimer l'ancienne de Cloudinary
    let imageUrl      = body.image            || null;
    let imagePublicId = body.image_public_id  || null;

    if (req.file) {
      // Récupérer l'ancien public_id
      const { rows: old } = await pool.query(
        'SELECT image_public_id FROM articles WHERE id = $1', [id]
      );
      if (old.length && old[0].image_public_id) {
        await deleteFromCloudinary(old[0].image_public_id);
      }
      imageUrl      = req.file.path;
      imagePublicId = req.file.filename;
    }

    const { rows } = await pool.query(
      `UPDATE articles SET
        title=$1, summary=$2, image=$3, image_public_id=$4,
        price=$5, discount_price=$6, discount_percent=$7,
        category=$8, sexe=$9, sizes=$10, available_colors=$11,
        stock_quantity=$12, secondary_images=$13, collection_id=$14,
        status=$15, link=$16
       WHERE id=$17 RETURNING *`,
      [
        body.title,
        body.summary         || null,
        imageUrl,
        imagePublicId,
        parseFloat(body.price)              || 0,
        parseFloat(body.discount_price)     || null,
        parseInt(body.discount_percent, 10) || 0,
        body.category        || null,
        body.sexe            || 'Unisexe',
        toArr(typeof body.sizes === 'string' ? JSON.parse(body.sizes) : body.sizes),
        toArr(typeof body.availableColors === 'string' ? JSON.parse(body.availableColors) : body.availableColors),
        parseInt(body.stockQuantity, 10)    || 0,
        typeof body.secondaryImages === 'string' ? JSON.parse(body.secondaryImages) : toArr(body.secondaryImages),
        body.collectionId    ? parseInt(body.collectionId, 10) : null,
        body.status          || 'draft',
        body.link            || null,
        id,
      ]
    );
    if (!rows.length) return res.status(404).json({ error: 'Article non trouvé' });
    res.json(rowToArticle(rows[0]));
  } catch (err) {
    console.error('[articles PUT /:id]', err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ──────────────────────────────────────────
   DELETE /api/articles/:id
────────────────────────────────────────── */
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { rows } = await pool.query(
      'DELETE FROM articles WHERE id = $1 RETURNING image_public_id, secondary_images',
      [id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Article non trouvé' });

    // Supprimer images Cloudinary
    const r = rows[0];
    if (r.image_public_id) await deleteFromCloudinary(r.image_public_id);
    const secondaries = toArr(r.secondary_images);
    for (const img of secondaries) {
      if (img?.public_id) await deleteFromCloudinary(img.public_id);
    }

    res.status(204).end();
  } catch (err) {
    console.error('[articles DELETE /:id]', err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ──────────────────────────────────────────
   POST /api/articles/batch
   Applique une liste de create/update/delete en une transaction
────────────────────────────────────────── */
router.post('/batch', requireAuth, async (req, res) => {
  const { changes } = req.body || {};
  if (!Array.isArray(changes)) {
    return res.status(400).json({ error: '"changes" doit être un tableau' });
  }

  const client  = await pool.connect();
  const results = [];

  try {
    await client.query('BEGIN');

    for (let i = 0; i < changes.length; i++) {
      const { type, payload = {}, targetId } = changes[i] || {};
      const id = targetId != null ? parseInt(targetId, 10) : parseInt(payload?.id, 10);

      try {
        if (type === 'create') {
          const { rows } = await client.query(
            `INSERT INTO articles
              (title, summary, image, price, discount_price, discount_percent,
               category, sexe, sizes, available_colors, stock_quantity,
               secondary_images, collection_id, status)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
             RETURNING id`,
            [
              payload.title,
              payload.summary || null,
              payload.image   || null,
              parseFloat(payload.price)             || 0,
              parseFloat(payload.discount_price)    || null,
              parseInt(payload.discount_percent, 10) || 0,
              payload.category || null,
              payload.sexe     || 'Unisexe',
              normalizeSizes(payload.sizes),
              normalizeColors(payload.availableColors),
              parseInt(payload.stockQuantity, 10)   || 0,
              JSON.stringify(normalizeSecondaryImages(payload.secondaryImages)),
              payload.collectionId ? parseInt(payload.collectionId, 10) : null,
              payload.status || 'draft',
            ]
          );
          results.push({ index: i, success: true, type, id: rows[0].id, message: 'Créé' });

        } else if (type === 'update') {
          const { rowCount } = await client.query(
            `UPDATE articles SET
              title=$1, summary=$2, image=$3, image_public_id=$4,
              price=$5, discount_price=$6, discount_percent=$7,
              category=$8, sexe=$9, sizes=$10,
              available_colors=$11, stock_quantity=$12, secondary_images=$13,
              collection_id=$14, status=$15
             WHERE id=$16`,
            [
              payload.title,
              payload.summary           || null,
              payload.image             || null,
              payload.image_public_id   || null,
              parseFloat(payload.price)             || 0,
              parseFloat(payload.discount_price)    || null,
              parseInt(payload.discount_percent, 10) || 0,
              payload.category || null,
              payload.sexe     || 'Unisexe',
              normalizeSizes(payload.sizes),
              normalizeColors(payload.availableColors),
              parseInt(payload.stockQuantity, 10)   || 0,
              JSON.stringify(normalizeSecondaryImages(payload.secondaryImages)),
              payload.collectionId ? parseInt(payload.collectionId, 10) : null,
              payload.status || 'draft',
              id,
            ]
          );
          if (!rowCount) results.push({ index: i, success: false, type, message: `Article ${id} introuvable` });
          else results.push({ index: i, success: true, type, id, message: 'Mis à jour' });

        } else if (type === 'delete') {
          const { rows: del } = await client.query(
            'DELETE FROM articles WHERE id=$1 RETURNING image_public_id, secondary_images', [id]
          );
          if (!del.length) {
            results.push({ index: i, success: false, type, message: `Article ${id} introuvable` });
          } else {
            // Nettoyage Cloudinary différé (après commit)
            results.push({ index: i, success: true, type, id, message: 'Supprimé', _del: del[0] });
          }
        } else {
          results.push({ index: i, success: false, type, message: `Type inconnu: ${type}` });
        }
      } catch (e) {
        results.push({ index: i, success: false, type, message: e.message });
      }
    }

    await client.query('COMMIT');

    // Nettoyage Cloudinary après commit
    for (const r of results) {
      if (r._del) {
        if (r._del.image_public_id) await deleteFromCloudinary(r._del.image_public_id);
        for (const img of toArr(r._del.secondary_images)) {
          if (img?.public_id) await deleteFromCloudinary(img.public_id);
        }
        delete r._del;
      }
    }

    const { rowCount } = await pool.query('SELECT COUNT(*) FROM articles');
    const allOk = results.every(r => r.success);
    res.status(allOk ? 200 : 207).json({ success: allOk, results, total: parseInt(rowCount, 10) });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[articles batch] ROLLBACK:', err.message);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

module.exports = router;
