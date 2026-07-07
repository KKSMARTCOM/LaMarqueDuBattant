/**
 * apiConfig.js
 *
 * Point central de configuration de l'URL de l'API.
 *
 * UTILISATION ACTUELLE
 * --------------------
 * L'application tourne avec un serveur Express local (server/) qui lit/écrit
 * dans des fichiers JSON (public/data/*.json).
 * URL par défaut : http://localhost:5000/api
 *
 * MIGRATION VERS UNE BASE DE DONNÉES
 * ------------------------------------
 * Quand tu connectes ta BDD, tu n'as qu'à modifier REACT_APP_API_URL
 * dans ton fichier .env (ou .env.production) — aucun autre fichier à toucher.
 *
 * Exemple .env (développement) :
 *   REACT_APP_API_URL=http://localhost:5000/api
 *
 * Exemple .env.production (production / Netlify) :
 *   REACT_APP_API_URL=https://ton-backend.com/api
 *
 * Toutes les ressources de l'API suivent ce pattern :
 *   ${API_BASE_URL}/articles          → GET, POST
 *   ${API_BASE_URL}/articles/:id      → GET, PUT, DELETE
 *   ${API_BASE_URL}/articles/batch    → POST (opérations en lot)
 *   ${API_BASE_URL}/events            → GET, POST
 *   ${API_BASE_URL}/events/:id        → GET, PUT, DELETE
 *   ${API_BASE_URL}/brand-info        → GET, PUT  (TODO: à créer côté serveur)
 *   ${API_BASE_URL}/collections       → GET, POST (TODO: à créer côté serveur)
 *   ${API_BASE_URL}/collections/:id   → GET, PUT, DELETE
 *   ${API_BASE_URL}/filters           → GET       (TODO: à créer côté serveur)
 *   ${API_BASE_URL}/site-info         → PUT
 */

export const API_BASE_URL =
  process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
