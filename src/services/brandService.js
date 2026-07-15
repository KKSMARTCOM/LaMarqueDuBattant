/**
 * brandService.js — Source : API PostgreSQL via /api/brand-info
 */
import { API_BASE_URL } from './apiConfig';

let _cache = null;

export const fetchBrandData = async () => {
  if (_cache) return _cache;
  const res = await fetch(`${API_BASE_URL}/brand-info`);
  if (!res.ok) throw new Error('Erreur chargement brandInfo');
  _cache = await res.json();
  return _cache;
};

export const invalidateBrandCache = () => { _cache = null; };

export const getBrandInfo     = async () => (await fetchBrandData()).brand       || {};
export const getContactInfo   = async () => (await fetchBrandData()).contact     || {};
export const getLegalInfo     = async () => (await fetchBrandData()).legal       || {};
export const getStats         = async () => (await fetchBrandData()).stats       || {};
export const getAboutInfo     = async () => (await fetchBrandData()).about       || {};
export const getShippingInfo  = async () => (await fetchBrandData()).shipping    || {};
export const getReturnsInfo   = async () => (await fetchBrandData()).returns     || {};
export const getSeoInfo       = async () => (await fetchBrandData()).seo         || {};

export const getPageSection = async (pageName, sectionName) => {
  try {
    const data = await fetchBrandData();
    return data?.PageData?.[pageName]?.[sectionName] ?? {};
  } catch {
    return {};
  }
};
