/**
 * routes/events.js — CRUD événements + batch + upload Cloudinary
 */
const express = require('express');
const router  = express.Router();
const pool    = require('../db');
const { requireAuth }         = require('../middleware/auth');
const { createUploader, deleteFromCloudinary } = require('../config/cloudinary');

const upload = createUploader('lmdb/events');

const toArr = (v) => (Array.isArray(v) ? v : []);

/** Normalise contributors/gallery depuis localStorage (parfois sérialisés en string JSON) */
const normalizeJsonField = (val) => {
  if (!val) return [];
  if (typeof val === 'string') {
    try { return JSON.parse(val); } catch { return []; }
  }
  return Array.isArray(val) ? val : [];
};

/** Mappe une row PG → format attendu par le front */
const rowToEvent = (r) => ({
  id:               r.id,
  titre:            r.titre,
  type:             r.type,
  date:             r.date,
  lieu:             r.lieu,
  image:            r.image,
  image_public_id:  r.image_public_id,
  description:      r.description,
  fullDescription:  r.full_description,
  cta:              r.cta,
  placesLeft:       r.places_left,
  details:          r.details,
  schedule:         r.schedule,
  price:            r.price,
  registrationLink: r.registration_link,
  contributors:     toArr(r.contributors),
  // Normaliser gallery : chaque item garde {image (URL string), caption, public_id}
  gallery:          toArr(r.gallery).map(item => {
    if (!item) return null;
    if (typeof item === 'object') {
      return {
        ...item,
        // Normaliser item.image si c'est un objet imbriqué
        image: (typeof item.image === 'object' && item.image)
          ? (item.image.url || '')
          : (item.image || ''),
      };
    }
    return item;
  }).filter(Boolean),
  quote:            r.quote,
  quoteAuthor:      r.quote_author,
  status:           r.status,
  dateAdded:        r.date_added,
  dateUpdated:      r.date_updated,
});

/* ── GET /api/events ── */
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM events ORDER BY date_added DESC');
    res.json(rows.map(rowToEvent));
  } catch (err) {
    console.error('[events GET /]', err.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/* ── GET /api/events/:id ── */
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM events WHERE id = $1',
      [parseInt(req.params.id, 10)]
    );
    if (!rows.length) return res.status(404).json({ error: 'Événement non trouvé' });
    res.json(rowToEvent(rows[0]));
  } catch (err) {
    console.error('[events GET /:id]', err.message);
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

/* ── POST /api/events ── */
router.post('/', requireAuth, upload.single('image'), async (req, res) => {
  try {
    const b = req.body;
    const imageUrl      = req.file ? req.file.path     : (b.image || null);
    const imagePublicId = req.file ? req.file.filename : (b.image_public_id || null);

    const contributors = typeof b.contributors === 'string' ? JSON.parse(b.contributors) : toArr(b.contributors);
    const gallery      = typeof b.gallery === 'string'      ? JSON.parse(b.gallery)      : toArr(b.gallery);

    const { rows } = await pool.query(
      `INSERT INTO events
        (titre, type, date, lieu, image, image_public_id, description, full_description,
         cta, places_left, details, schedule, price, registration_link,
         contributors, gallery, quote, quote_author, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
       RETURNING *`,
      [
        b.titre, b.type || null, b.date || null, b.lieu || null,
        imageUrl, imagePublicId,
        b.description || null, b.fullDescription || null,
        b.cta || 'Voir événement',
        b.placesLeft !== undefined ? parseInt(b.placesLeft, 10) : null,
        b.details || null, b.schedule || null, b.price || null,
        b.registrationLink || null,
        JSON.stringify(contributors), JSON.stringify(gallery),
        b.quote || null, b.quoteAuthor || null,
        b.status || 'draft',
      ]
    );
    res.status(201).json(rowToEvent(rows[0]));
  } catch (err) {
    console.error('[events POST /]', err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ── PUT /api/events/:id ── */
router.put('/:id', requireAuth, upload.single('image'), async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const b  = req.body;

    let imageUrl      = b.image            || null;
    let imagePublicId = b.image_public_id  || null;

    if (req.file) {
      const { rows: old } = await pool.query(
        'SELECT image_public_id FROM events WHERE id=$1', [id]
      );
      if (old.length && old[0].image_public_id) {
        await deleteFromCloudinary(old[0].image_public_id);
      }
      imageUrl      = req.file.path;
      imagePublicId = req.file.filename;
    }

    const contributors = typeof b.contributors === 'string' ? JSON.parse(b.contributors) : toArr(b.contributors);
    const gallery      = typeof b.gallery === 'string'      ? JSON.parse(b.gallery)      : toArr(b.gallery);

    const { rows } = await pool.query(
      `UPDATE events SET
        titre=$1, type=$2, date=$3, lieu=$4, image=$5, image_public_id=$6,
        description=$7, full_description=$8, cta=$9, places_left=$10,
        details=$11, schedule=$12, price=$13, registration_link=$14,
        contributors=$15, gallery=$16, quote=$17, quote_author=$18, status=$19
       WHERE id=$20 RETURNING *`,
      [
        b.titre, b.type || null, b.date || null, b.lieu || null,
        imageUrl, imagePublicId,
        b.description || null, b.fullDescription || null,
        b.cta || 'Voir événement',
        b.placesLeft !== undefined ? parseInt(b.placesLeft, 10) : null,
        b.details || null, b.schedule || null, b.price || null,
        b.registrationLink || null,
        JSON.stringify(contributors), JSON.stringify(gallery),
        b.quote || null, b.quoteAuthor || null,
        b.status || 'draft',
        id,
      ]
    );
    if (!rows.length) return res.status(404).json({ error: 'Événement non trouvé' });
    res.json(rowToEvent(rows[0]));
  } catch (err) {
    console.error('[events PUT /:id]', err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ── DELETE /api/events/:id ── */
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { rows } = await pool.query(
      'DELETE FROM events WHERE id=$1 RETURNING image_public_id, gallery', [id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Événement non trouvé' });

    const r = rows[0];
    if (r.image_public_id) await deleteFromCloudinary(r.image_public_id);
    for (const img of toArr(r.gallery)) {
      if (img?.public_id) await deleteFromCloudinary(img.public_id);
    }

    res.status(204).end();
  } catch (err) {
    console.error('[events DELETE /:id]', err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ── POST /api/events/batch ── */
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
          const contributors = normalizeJsonField(payload.contributors);
          const gallery      = normalizeJsonField(payload.gallery);
          const { rows } = await client.query(
            `INSERT INTO events
              (titre, type, date, lieu, image, description, full_description,
               cta, places_left, details, schedule, price, registration_link,
               contributors, gallery, quote, quote_author, status)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
             RETURNING id`,
            [
              payload.titre, payload.type || null, payload.date || null, payload.lieu || null,
              payload.image || null, payload.description || null, payload.fullDescription || null,
              payload.cta || 'Voir événement',
              payload.placesLeft !== undefined ? parseInt(payload.placesLeft, 10) : null,
              payload.details || null, payload.schedule || null, payload.price || null,
              payload.registrationLink || null,
              JSON.stringify(contributors), JSON.stringify(gallery),
              payload.quote || null, payload.quoteAuthor || null,
              payload.status || 'draft',
            ]
          );
          results.push({ index: i, success: true, type, id: rows[0].id, message: 'Créé' });

        } else if (type === 'update') {
          const contributors = normalizeJsonField(payload.contributors);
          const gallery      = normalizeJsonField(payload.gallery);
          const { rowCount } = await client.query(
            `UPDATE events SET
              titre=$1, type=$2, date=$3, lieu=$4, image=$5, image_public_id=$6,
              description=$7, full_description=$8, cta=$9, places_left=$10,
              details=$11, schedule=$12, price=$13, registration_link=$14,
              contributors=$15, gallery=$16, quote=$17, quote_author=$18, status=$19
             WHERE id=$20`,
            [
              payload.titre, payload.type || null, payload.date || null, payload.lieu || null,
              payload.image || null, payload.image_public_id || null,
              payload.description || null, payload.fullDescription || null,
              payload.cta || 'Voir événement',
              payload.placesLeft !== undefined ? parseInt(payload.placesLeft, 10) : null,
              payload.details || null, payload.schedule || null, payload.price || null,
              payload.registrationLink || null,
              JSON.stringify(contributors), JSON.stringify(gallery),
              payload.quote || null, payload.quoteAuthor || null,
              payload.status || 'draft',
              id,
            ]
          );
          if (!rowCount) results.push({ index: i, success: false, type, message: `Événement ${id} introuvable` });
          else results.push({ index: i, success: true, type, id, message: 'Mis à jour' });

        } else if (type === 'delete') {
          const { rows: del } = await client.query(
            'DELETE FROM events WHERE id=$1 RETURNING image_public_id, gallery', [id]
          );
          if (!del.length) results.push({ index: i, success: false, type, message: `Événement ${id} introuvable` });
          else results.push({ index: i, success: true, type, id, message: 'Supprimé', _del: del[0] });

        } else {
          results.push({ index: i, success: false, type, message: `Type inconnu: ${type}` });
        }
      } catch (e) {
        results.push({ index: i, success: false, type, message: e.message });
      }
    }

    await client.query('COMMIT');

    // Cloudinary cleanup
    for (const r of results) {
      if (r._del) {
        if (r._del.image_public_id) await deleteFromCloudinary(r._del.image_public_id);
        for (const img of toArr(r._del.gallery)) {
          if (img?.public_id) await deleteFromCloudinary(img.public_id);
        }
        delete r._del;
      }
    }

    const { rows: cnt } = await pool.query('SELECT COUNT(*) FROM events');
    const allOk = results.every(r => r.success);
    res.status(allOk ? 200 : 207).json({ success: allOk, results, total: parseInt(cnt[0].count, 10) });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[events batch] ROLLBACK:', err.message);
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

module.exports = router;
