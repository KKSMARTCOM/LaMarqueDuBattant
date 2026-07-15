/**
 * filterService.js — Source : API PostgreSQL via /api/filters
 * Les collections dynamiques sont fusionnées côté serveur.
 */
import { API_BASE_URL } from './apiConfig';

let _cache = null;

export async function loadProductFilters() {
  if (_cache) return _cache;
  try {
    const res = await fetch(`${API_BASE_URL}/filters`);
    if (!res.ok) throw new Error('Erreur chargement filtres');
    _cache = await res.json();
    return _cache;
  } catch (error) {
    console.error('filterService:', error);
    return { categories: [], collections: [], couleurs: [], remises: [], tailles: [], sexe: [] };
  }
}

export const invalidateFiltersCache = () => { _cache = null; };

export async function getFilterValues(filterName) {
  const filters = await loadProductFilters();
  return filters[filterName] || [];
}

export async function getColorCodeMap() {
  const couleurs = await getFilterValues('couleurs');
  if (!Array.isArray(couleurs)) return {};
  return couleurs.reduce((acc, c) => {
    if (c?.name && c?.code) acc[String(c.name).toLowerCase()] = c.code;
    return acc;
  }, {});
}

export async function getCollectionsMap() {
  const collections = await getFilterValues('collections');
  if (!Array.isArray(collections)) return {};
  return collections.reduce((acc, c) => {
    if (c && c.id !== undefined) acc[c.id] = c.name || c.nom || '';
    return acc;
  }, {});
}

export async function isValidFilterValue(filterName, value) {
  const values = await getFilterValues(filterName);
  return values.includes(value);
}
