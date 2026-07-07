/**
 * collectionService.js
 *
 * SOURCE ACTUELLE : public/data/collection.json (fichier JSON statique)
 *
 * TODO [DB] : Quand la base de données sera connectée, remplacer le fetch statique
 * par des appels API : GET /api/collections et GET /api/collections/:id
 * Décommenter les blocs marqués TODO [DB] ci-dessous.
 */

/**
 * Charge les collections.
 * @returns {Promise<{collections:Array<Object>, categories:Array<string>}>}
 */
export const loadCollections = async () => {
  try {
    // -------------------------------------------------------------------------
    // SOURCE ACTUELLE : fichier JSON statique
    // -------------------------------------------------------------------------
    const response = await fetch('/data/collection.json');
    if (!response.ok) throw new Error('Erreur lors du chargement des collections');
    const collections = await response.json();
    // -------------------------------------------------------------------------
    // TODO [DB] : Remplacer les 3 lignes ci-dessus par :
    //
    // import { API_BASE_URL } from './apiConfig';
    // const response = await fetch(`${API_BASE_URL}/collections`);
    // if (!response.ok) throw new Error('Erreur lors du chargement des collections');
    // const collections = await response.json();
    // -------------------------------------------------------------------------

    const categories = [...new Set(collections.map(c => c.categorie))];
    return { collections, categories };
  } catch (error) {
    console.error('Erreur dans collectionService:', error);
    return { collections: [], categories: [] };
  }
};

/**
 * Récupère une collection par son identifiant.
 * @param {number} id
 * @returns {Promise<Object|null>}
 */
export const getCollectionById = async (id) => {
  try {
    // -------------------------------------------------------------------------
    // SOURCE ACTUELLE : filtre en mémoire après chargement complet
    // -------------------------------------------------------------------------
    const { collections } = await loadCollections();
    return collections.find(c => c.id === id) || null;
    // -------------------------------------------------------------------------
    // TODO [DB] : Remplacer par un appel direct :
    //
    // import { API_BASE_URL } from './apiConfig';
    // const response = await fetch(`${API_BASE_URL}/collections/${id}`);
    // if (!response.ok) return null;
    // return await response.json();
    // -------------------------------------------------------------------------
  } catch (error) {
    console.error('Erreur lors de la récupération de la collection:', error);
    return null;
  }
};
