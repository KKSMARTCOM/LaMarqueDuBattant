/**
 * collectionService.js — Source : API PostgreSQL via /api/collections
 */
import { API_BASE_URL } from './apiConfig';

export const loadCollections = async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/collections`);
    if (!res.ok) throw new Error('Erreur chargement collections');
    const collections = await res.json();
    const categories  = [...new Set(collections.map(c => c.categorie).filter(Boolean))];
    return { collections, categories };
  } catch (error) {
    console.error('collectionService:', error);
    return { collections: [], categories: [] };
  }
};

export const getCollectionById = async (id) => {
  try {
    const res = await fetch(`${API_BASE_URL}/collections/${id}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
};
