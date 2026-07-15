/**
 * apiConfig.js — Configuration centrale de l'API
 */
export const API_BASE_URL =
  process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

/** Retourne les headers avec Authorization JWT si le token est présent */
export const authHeaders = () => {
  const token = localStorage.getItem('adminToken');
  return {
    'Content-Type':  'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};
