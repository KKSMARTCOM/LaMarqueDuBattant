/**
 * db.js — Pool de connexion PostgreSQL
 * Utilise la variable DATABASE_URL définie dans server/.env
 */

require('dotenv').config({ path: __dirname + '/.env' });
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // SSL uniquement en production
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false,
});

pool.on('connect', () => {
  console.log('[DB] Connexion PostgreSQL établie');
});

pool.on('error', (err) => {
  console.error('[DB] Erreur inattendue du pool PostgreSQL:', err.message);
});

/**
 * Helper : exécute une requête et retourne les rows.
 * @param {string} text   — Requête SQL paramétrée
 * @param {Array}  params — Valeurs des paramètres
 */
pool.query_rows = async (text, params) => {
  const { rows } = await pool.query(text, params);
  return rows;
};

module.exports = pool;
