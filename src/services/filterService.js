/**
 * filterService.js
 *
 * SOURCE ACTUELLE : public/data/productFilters.json (fichier JSON statique)
 *
 * TODO [DB] : Quand la base de données sera connectée, remplacer le fetch statique
 * par un appel API : GET /api/filters
 * Décommenter le bloc marqué TODO [DB] dans loadProductFilters() ci-dessous.
 */

/** @type {null | Record<string, any>} Cache des filtres chargés */
let filtersCache = null;

/**
 * Charge les filtres produits.
 * @returns {Promise<Object>}
 */
export async function loadProductFilters() {
  if (filtersCache) return filtersCache;

  try {
    // -------------------------------------------------------------------------
    // SOURCE ACTUELLE : fichier JSON statique
    // -------------------------------------------------------------------------
    const response = await fetch('/data/productFilters.json');
    if (!response.ok) throw new Error('Failed to load product filters');
    filtersCache = await response.json();
    // -------------------------------------------------------------------------
    // TODO [DB] : Remplacer les 3 lignes ci-dessus par :
    //
    // import { API_BASE_URL } from './apiConfig';
    // const response = await fetch(`${API_BASE_URL}/filters`);
    // if (!response.ok) throw new Error('Failed to load product filters');
    // filtersCache = await response.json();
    // -------------------------------------------------------------------------
    return filtersCache;
  } catch (error) {
    console.error('Error loading product filters:', error);
    return { categories: [], collections: [], couleurs: [], remises: [], tailles: [], sexe: [] };
  }
}

// Invalide le cache (à appeler après une mise à jour BDD)
export const invalidateFiltersCache = () => { filtersCache = null; };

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
    if (c && typeof c.id !== 'undefined') acc[c.id] = c.name || '';
    return acc;
  }, {});
}

export async function isValidFilterValue(filterName, value) {
  const values = await getFilterValues(filterName);
  return values.includes(value);
}
