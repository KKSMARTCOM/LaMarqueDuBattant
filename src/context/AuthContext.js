/**
 * AuthContext.js — Authentification via JWT (API PostgreSQL)
 * - login()  → POST /api/auth/login  → stocke token + user dans localStorage
 * - logout() → vide localStorage
 * - user     → { id, email, nom, prenom, role }
 */
import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { API_BASE_URL } from '../services/apiConfig';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  /* ── Rehydratation depuis localStorage au montage ── */
  useEffect(() => {
    const token     = localStorage.getItem('adminToken');
    const storedUser = localStorage.getItem('adminUser');

    if (token && storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        setUser(parsed);
        // Vérification silencieuse du token auprès de l'API
        fetch(`${API_BASE_URL}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then(res => { if (!res.ok) throw new Error('Token invalide'); return res.json(); })
          .then(me  => setUser(me))
          .catch(() => {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminUser');
            setUser(null);
          })
          .finally(() => setLoading(false));
        return;
      } catch {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminUser');
      }
    }
    setLoading(false);
  }, []);

  /* ── Login ── */
  const login = useCallback(async (email, password) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.error || 'Identifiants incorrects' };
      }

      localStorage.setItem('adminToken', data.token);
      localStorage.setItem('adminUser',  JSON.stringify(data.user));
      setUser(data.user);
      return { success: true };

    } catch (err) {
      console.error('[AuthContext] login error:', err);
      return { success: false, error: 'Erreur de connexion au serveur' };
    }
  }, []);

  /* ── Logout ── */
  const logout = useCallback(() => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthContext;
