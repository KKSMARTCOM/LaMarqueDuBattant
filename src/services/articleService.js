/**
 * articleService.js — Source : API PostgreSQL via /api/articles
 * Toutes les opérations d'écriture envoient le token JWT.
 */
import { API_BASE_URL, authHeaders } from './apiConfig';

const CART_STORAGE_KEY = 'lmdb_changes_cart';

/* ── Lecture publique ─────────────────────────────────────── */

export const getAllArticles = async () => {
  const res = await fetch(`${API_BASE_URL}/articles`);
  if (!res.ok) throw new Error('Erreur lors de la récupération des articles');
  return res.json();
};

export const getArticleById = async (id) => {
  const articleId = typeof id === 'string' ? parseInt(id, 10) : id;
  const res = await fetch(`${API_BASE_URL}/articles/${articleId}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Erreur lors de la récupération de l'article ${id}`);
  return res.json();
};

/* ── Écriture (JWT requis) ────────────────────────────────── */

export const createArticle = async (articleData) => {
  const res = await fetch(`${API_BASE_URL}/articles`, {
    method:  'POST',
    headers: authHeaders(),
    body:    JSON.stringify(articleData),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Erreur lors de la création de l'article");
  }
  return res.json();
};

export const updateArticle = async (id, articleData) => {
  const articleId = typeof id === 'string' ? parseInt(id, 10) : id;
  const res = await fetch(`${API_BASE_URL}/articles/${articleId}`, {
    method:  'PUT',
    headers: authHeaders(),
    body:    JSON.stringify(articleData),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Erreur lors de la mise à jour de l'article ${id}`);
  }
  return res.json();
};

export const deleteArticle = async (id) => {
  const articleId = typeof id === 'string' ? parseInt(id, 10) : id;
  const res = await fetch(`${API_BASE_URL}/articles/${articleId}`, {
    method:  'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Erreur lors de la suppression de l'article ${id}`);
  }
  return true;
};

/**
 * Upload d'image principal via Cloudinary (multipart/form-data).
 * Retourne { url, public_id }.
 */
export const uploadArticleImage = async (file) => {
  const token = localStorage.getItem('adminToken') || '';
  const fd = new FormData();
  fd.append('image', file);
  const res = await fetch(`${API_BASE_URL}/articles`, {
    method:  'POST',
    headers: { Authorization: `Bearer ${token}` },
    body:    fd,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Erreur upload image");
  }
  return res.json();
};

/**
 * Batch create/update/delete — envoyé en JSON avec JWT.
 */
export const applyBatch = async (changes) => {
  const res = await fetch(`${API_BASE_URL}/articles/batch`, {
    method:  'POST',
    headers: authHeaders(),
    body:    JSON.stringify({ changes }),
  });
  if (!res.ok && res.status !== 207) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Erreur lors de l'application du batch");
  }
  return res.json();
};

/**
 * Calcule le prochain ID disponible (max BDD + max panier local + 1).
 */
export const getNextArticleId = async () => {
  const articles     = await getAllArticles();
  const maxExisting  = articles.length > 0 ? Math.max(...articles.map(a => Number(a.id) || 0)) : 0;

  let maxCart = 0;
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(CART_STORAGE_KEY) : null;
    if (raw) {
      const items = JSON.parse(raw);
      if (Array.isArray(items)) {
        for (const it of items) {
          if (it?.type === 'create') {
            const num = Number(it.payload?.id);
            if (!Number.isNaN(num)) maxCart = Math.max(maxCart, num);
          }
        }
      }
    }
  } catch { maxCart = 0; }

  return Math.max(maxExisting, maxCart) + 1;
};

const articleService = {
  getAllArticles, getArticleById,
  createArticle, updateArticle, deleteArticle,
  getNextArticleId, applyBatch, uploadArticleImage,
};
export default articleService;
