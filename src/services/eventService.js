/**
 * eventService.js — Source : API PostgreSQL via /api/events
 * Toutes les opérations d'écriture envoient le token JWT.
 */
import { API_BASE_URL, authHeaders } from './apiConfig';

const CART_STORAGE_KEY = 'lmdb_changes_cart';

/* ── Lecture publique ─────────────────────────────────────── */

export const getAllEvents = async () => {
  const res = await fetch(`${API_BASE_URL}/events`);
  if (!res.ok) throw new Error(`Erreur récupération événements: HTTP ${res.status}`);
  return res.json();
};

export const getEventById = async (id) => {
  const eventId = typeof id === 'string' ? parseInt(id, 10) : id;
  const res = await fetch(`${API_BASE_URL}/events/${eventId}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Erreur récupération événement ${id}`);
  return res.json();
};

/* ── Écriture (JWT requis) ────────────────────────────────── */

export const createEvent = async (eventData) => {
  const res = await fetch(`${API_BASE_URL}/events`, {
    method:  'POST',
    headers: authHeaders(),
    body:    JSON.stringify(eventData),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Erreur lors de la création de l'événement");
  }
  return res.json();
};

export const updateEvent = async (id, data) => {
  const eventId = typeof id === 'string' ? parseInt(id, 10) : id;
  const res = await fetch(`${API_BASE_URL}/events/${eventId}`, {
    method:  'PUT',
    headers: authHeaders(),
    body:    JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Erreur mise à jour événement ${eventId}`);
  }
  return res.json();
};

export const deleteEvent = async (id) => {
  const eventId = typeof id === 'string' ? parseInt(id, 10) : id;
  const res = await fetch(`${API_BASE_URL}/events/${eventId}`, {
    method:  'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Erreur suppression événement ${eventId}`);
  }
  return true;
};

/**
 * Batch create/update/delete — envoyé en JSON avec JWT.
 */
export const applyBatch = async (changes) => {
  const res = await fetch(`${API_BASE_URL}/events/batch`, {
    method:  'POST',
    headers: authHeaders(),
    body:    JSON.stringify({ changes }),
  });
  if (!res.ok && res.status !== 207) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Erreur batch événements");
  }
  return res.json();
};

/**
 * Calcule le prochain ID événement disponible.
 */
export const getNextEventId = async () => {
  const events      = await getAllEvents();
  const maxExisting = events.length > 0 ? Math.max(...events.map(e => Number(e.id) || 0)) : 0;

  let maxCart = 0;
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(CART_STORAGE_KEY) : null;
    if (raw) {
      const items = JSON.parse(raw);
      if (Array.isArray(items)) {
        for (const it of items) {
          if (it?.type === 'create') {
            const isEvent = it.resource === 'event'
              || (it.payload && (typeof it.payload.titre === 'string' || typeof it.payload.date === 'string'));
            if (!isEvent) continue;
            const num = Number(it.payload?.id);
            if (!Number.isNaN(num)) maxCart = Math.max(maxCart, num);
          }
        }
      }
    }
  } catch { maxCart = 0; }

  return Math.max(maxExisting, maxCart) + 1;
};

const eventService = {
  getAllEvents, getEventById,
  createEvent, updateEvent, deleteEvent,
  getNextEventId, applyBatch,
};
export default eventService;
