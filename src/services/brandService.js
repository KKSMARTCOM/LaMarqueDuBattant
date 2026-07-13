/**
 * brandService.js
 *
 * SOURCE ACTUELLE : public/data/brandInfo.json (fichier JSON statique)
 *
 * TODO [DB] : Quand la base de données sera connectée, remplacer fetch('/data/brandInfo.json')
 * par un appel à l'API : GET /api/brand-info
 * Décommenter le bloc marqué TODO [DB] dans fetchBrandData() ci-dessous.
 */

let brandData = null;

/**
 * Charge et met en cache les données de la marque.
 * @returns {Promise<Object>}
 */
export const fetchBrandData = async () => {
  if (!brandData) {
    try {
      // -----------------------------------------------------------------------
      // SOURCE ACTUELLE : fichier JSON statique
      // -----------------------------------------------------------------------
      const response = await fetch('/data/brandInfo.json');
      if (!response.ok) throw new Error('Failed to fetch brand data');
      brandData = await response.json();
      // -----------------------------------------------------------------------
      // TODO [DB] : Remplacer le bloc ci-dessus par :
      //
      // import { API_BASE_URL } from './apiConfig';
      // const response = await fetch(`${API_BASE_URL}/brand-info`);
      // if (!response.ok) throw new Error('Failed to fetch brand data');
      // brandData = await response.json();
      // -----------------------------------------------------------------------
    } catch (error) {
      console.error('Error loading brand data:', error);
      brandData = {
        brand: { name: 'La Marque Du Battant' },
        contact: { email: 'contact@lamarquedubattant.com', phone: '+229 50111555' },
        legal: {}
      };
    }
  }
  return brandData;
};

// Invalide le cache (à appeler après une mise à jour BDD)
export const invalidateBrandCache = () => { brandData = null; };

export const getBrandInfo = async () => (await fetchBrandData()).brand;
export const getContactInfo = async () => (await fetchBrandData()).contact;
export const getLegalInfo = async () => (await fetchBrandData()).legal;
export const getStats = async () => (await fetchBrandData()).stats || {};
export const getAboutInfo = async () => (await fetchBrandData()).about || {};
export const getShippingInfo = async () => (await fetchBrandData()).shipping || {};
export const getReturnsInfo = async () => (await fetchBrandData()).returns || {};
export const getSeoInfo = async () => (await fetchBrandData()).seo || {};

/**
 * Récupère les données d'une section spécifique d'une page.
 * @param {string} pageName
 * @param {string} sectionName
 */
export const getPageSection = async (pageName, sectionName) => {
  try {
    const data = await fetchBrandData();
    if (data?.PageData?.[pageName]?.[sectionName] !== undefined) {
      return data.PageData[pageName][sectionName];
    }
    console.log(`Section ${sectionName} non trouvée dans la page ${pageName}`);
    return {};
  } catch (error) {
    console.error('Erreur lors de la récupération des données de la section:', error);
    return {};
  }
};
