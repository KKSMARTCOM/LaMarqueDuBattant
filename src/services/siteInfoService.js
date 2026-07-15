/**
 * siteInfoService.js — Source : API PostgreSQL via /api/brand-info
 */
import { API_BASE_URL } from './apiConfig';
import { invalidateBrandCache } from './brandService';

export const updateSiteInfo = async (siteData) => {
  const res = await fetch(`${API_BASE_URL}/brand-info`, {
    method:  'PUT',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${localStorage.getItem('adminToken') || ''}`,
    },
    body: JSON.stringify(siteData),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Erreur lors de la mise à jour');
  }
  return res.json();
};

export const saveSiteInfo = async (siteData) => {
  try {
    const response = await updateSiteInfo(siteData);
    invalidateBrandCache();
    return {
      success: true,
      message: 'Les modifications ont été enregistrées avec succès',
      data:    response.data ?? response,
    };
  } catch (error) {
    return {
      success: false,
      message: error.message || 'Une erreur est survenue lors de la sauvegarde',
    };
  }
};

export const apiConfig = { API_BASE_URL };

/* eslint-disable import/no-anonymous-default-export */
export default { updateSiteInfo, saveSiteInfo };
/* eslint-enable import/no-anonymous-default-export */
