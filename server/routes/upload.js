/**
 * routes/upload.js — Upload générique vers Cloudinary
 * POST /api/upload/:folder  → retourne { url, public_id }
 * DELETE /api/upload        → supprime par public_id
 */
const express = require('express');
const router  = express.Router();
const { requireAuth }         = require('../middleware/auth');
const { createUploader, deleteFromCloudinary } = require('../config/cloudinary');

/* ── POST /api/upload/:folder ── */
router.post('/:folder', requireAuth, (req, res) => {
  const folder   = `lmdb/${req.params.folder}`;
  const uploader = createUploader(folder);

  uploader.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Aucun fichier reçu' });
    }
    res.json({
      url:       req.file.path,
      public_id: req.file.filename,
      filename:  req.file.originalname,
    });
  });
});

/* ── DELETE /api/upload ── */
router.delete('/', requireAuth, async (req, res) => {
  const { public_id } = req.body || {};
  if (!public_id) return res.status(400).json({ error: 'public_id requis' });

  try {
    await deleteFromCloudinary(public_id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
