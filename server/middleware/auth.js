/**
 * middleware/auth.js
 * Vérifie le token JWT dans le header Authorization: Bearer <token>
 * Injecte req.user = { id, email, role } si valide.
 */

require('dotenv').config({ path: __dirname + '/../.env' });
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

/**
 * Middleware d'authentification — protège les routes admin.
 */
const requireAuth = (req, res, next) => {
  const header = req.headers['authorization'] || '';
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Token manquant — authentification requise' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = { id: decoded.id, email: decoded.email, role: decoded.role };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token invalide ou expiré' });
  }
};

/**
 * Middleware de rôle — à utiliser après requireAuth.
 * @param {...string} roles — Rôles autorisés, ex: requireRole('superadmin')
 */
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'Accès interdit — droits insuffisants' });
  }
  next();
};

module.exports = { requireAuth, requireRole };
