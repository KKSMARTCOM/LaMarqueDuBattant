/**
 * routes/users.js — Gestion des comptes admin
 * Toutes les routes nécessitent requireAuth.
 * La création / suppression nécessitent le rôle 'superadmin'.
 */
const express = require('express');
const router  = express.Router();
const bcrypt  = require('bcrypt');
const pool    = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const SALT_ROUNDS = 12;

const rowToUser = (r) => ({
  id:         r.id,
  email:      r.email,
  nom:        r.nom,
  prenom:     r.prenom,
  role:       r.role,
  actif:      r.actif,
  created_at: r.created_at,
  updated_at: r.updated_at,
});

/* ── GET /api/users  (superadmin seulement) ── */
router.get('/', requireAuth, requireRole('superadmin'), async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, email, nom, prenom, role, actif, created_at, updated_at FROM users ORDER BY id ASC'
    );
    res.json(rows.map(rowToUser));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── GET /api/users/:id ── */
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, email, nom, prenom, role, actif, created_at, updated_at FROM users WHERE id=$1',
      [parseInt(req.params.id, 10)]
    );
    if (!rows.length) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json(rowToUser(rows[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ── POST /api/users  (superadmin seulement) ── */
router.post('/', requireAuth, requireRole('superadmin'), async (req, res) => {
  const { email, password, nom, prenom, role } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis' });
  }

  try {
    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const { rows } = await pool.query(
      `INSERT INTO users (email, password, nom, prenom, role)
       VALUES ($1,$2,$3,$4,$5) RETURNING id, email, nom, prenom, role, actif, created_at`,
      [
        email.toLowerCase().trim(),
        hashed,
        nom    || null,
        prenom || null,
        role   || 'admin',
      ]
    );
    res.status(201).json(rowToUser(rows[0]));
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Cet email est déjà utilisé' });
    }
    res.status(500).json({ error: err.message });
  }
});

/* ── PUT /api/users/:id ── */
router.put('/:id', requireAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);

  // Un admin peut modifier son propre profil ; seul superadmin peut modifier les autres
  if (req.user.id !== id && req.user.role !== 'superadmin') {
    return res.status(403).json({ error: 'Accès interdit' });
  }

  const { email, password, nom, prenom, role, actif } = req.body || {};

  try {
    // Mise à jour sélective : ne toucher au password que si fourni
    let query, params;
    if (password) {
      const hashed = await bcrypt.hash(password, SALT_ROUNDS);
      query = `UPDATE users SET email=$1, password=$2, nom=$3, prenom=$4, role=$5, actif=$6
               WHERE id=$7 RETURNING id, email, nom, prenom, role, actif, updated_at`;
      params = [
        email ? email.toLowerCase().trim() : undefined,
        hashed,
        nom    !== undefined ? nom    : null,
        prenom !== undefined ? prenom : null,
        role   || 'admin',
        actif  !== undefined ? actif : true,
        id,
      ];
    } else {
      query = `UPDATE users SET email=$1, nom=$2, prenom=$3, role=$4, actif=$5
               WHERE id=$6 RETURNING id, email, nom, prenom, role, actif, updated_at`;
      params = [
        email ? email.toLowerCase().trim() : undefined,
        nom    !== undefined ? nom    : null,
        prenom !== undefined ? prenom : null,
        role   || 'admin',
        actif  !== undefined ? actif : true,
        id,
      ];
    }

    const { rows } = await pool.query(query, params);
    if (!rows.length) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json(rowToUser(rows[0]));
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email déjà utilisé' });
    res.status(500).json({ error: err.message });
  }
});

/* ── DELETE /api/users/:id  (superadmin seulement) ── */
router.delete('/:id', requireAuth, requireRole('superadmin'), async (req, res) => {
  const id = parseInt(req.params.id, 10);

  // Empêcher la suppression de son propre compte
  if (req.user.id === id) {
    return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte' });
  }

  try {
    const { rowCount } = await pool.query('DELETE FROM users WHERE id=$1', [id]);
    if (!rowCount) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.status(204).end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
