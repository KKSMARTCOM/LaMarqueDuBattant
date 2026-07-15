/**
 * AdminUsers.js — Gestion des comptes administrateurs
 * Accessible uniquement aux superadmin.
 * CRUD complet : lister, créer, modifier, activer/désactiver, supprimer.
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  FiPlus, FiEdit2, FiTrash2, FiRefreshCw, FiX,
  FiUser, FiMail, FiLock, FiShield, FiCheck,
  FiAlertCircle, FiEyeOff, FiEye, FiToggleLeft, FiToggleRight,
} from 'react-icons/fi';
import { API_BASE_URL } from '../../services/apiConfig';

/* ── helpers ── */
const token   = () => localStorage.getItem('adminToken') || '';
const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });

const RoleBadge = ({ role }) => {
  const cfg = {
    superadmin: 'bg-violet-50 text-violet-700 border-violet-100',
    admin:      'bg-indigo-50 text-indigo-700 border-indigo-100',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm font-medium border ${cfg[role] || cfg.admin}`}>
      <FiShield size={12} />
      {role === 'superadmin' ? 'Super Admin' : 'Admin'}
    </span>
  );
};

const StatusBadge = ({ actif }) => actif
  ? <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm font-medium bg-emerald-50 text-emerald-700 border border-emerald-100"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Actif</span>
  : <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-500 border border-gray-200"><span className="w-1.5 h-1.5 rounded-full bg-gray-400" />Inactif</span>;

/* ═══════════════════════════════════════
   MODAL CRÉER / MODIFIER
═══════════════════════════════════════ */
const UserModal = ({ user, onClose, onSaved }) => {
  const isEditing = !!user?.id;
  const [form, setForm] = useState({
    email:    user?.email    || '',
    password: '',
    nom:      user?.nom      || '',
    prenom:   user?.prenom   || '',
    role:     user?.role     || 'admin',
    actif:    user?.actif    !== undefined ? user.actif : true,
  });
  const [showPwd, setShowPwd]   = useState(false);
  const [saving,  setSaving]    = useState(false);
  const [error,   setError]     = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email) { setError('L\'email est requis'); return; }
    if (!isEditing && !form.password) { setError('Le mot de passe est requis'); return; }
    if (form.password && form.password.length < 8) { setError('Mot de passe min. 8 caractères'); return; }

    setSaving(true); setError('');
    try {
      const body = { ...form };
      if (isEditing && !form.password) delete body.password;

      const res = await fetch(
        isEditing ? `${API_BASE_URL}/users/${user.id}` : `${API_BASE_URL}/users`,
        { method: isEditing ? 'PUT' : 'POST', headers: headers(), body: JSON.stringify(body) }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur serveur');
      onSaved(data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const inputCls = "block w-full px-4 py-3 text-base text-[#1A1D27] bg-[#F8F9FC] border border-[#E5E9F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-colors";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-[18px] shadow-[0_20px_60px_-10px_rgba(0,0,0,.30)] w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-7 py-5 border-b border-[#F1F4F9]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
              <FiUser size={18} className="text-indigo-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[#1A1D27]">
                {isEditing ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur'}
              </h3>
              <p className="text-sm text-[#6B7594]">
                {isEditing ? `Édition de ${user.email}` : 'Créer un compte administrateur'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-[#A0A9C4] hover:text-[#1A1D27] hover:bg-[#F8F9FC] rounded-lg transition-colors">
            <FiX size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-7 py-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-red-700 text-base">
              <FiAlertCircle size={16} className="flex-shrink-0" />
              {error}
            </div>
          )}

          {/* Prénom + Nom */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-base font-medium text-[#1A1D27] mb-2">Prénom</label>
              <input type="text" value={form.prenom} onChange={e => set('prenom', e.target.value)}
                className={inputCls} placeholder="Jean" />
            </div>
            <div>
              <label className="block text-base font-medium text-[#1A1D27] mb-2">Nom</label>
              <input type="text" value={form.nom} onChange={e => set('nom', e.target.value)}
                className={inputCls} placeholder="Dupont" />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-base font-medium text-[#1A1D27] mb-2">
              Email <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <FiMail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0A9C4]" />
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                className={`${inputCls} pl-10`} placeholder="admin@exemple.com" required />
            </div>
          </div>

          {/* Mot de passe */}
          <div>
            <label className="block text-base font-medium text-[#1A1D27] mb-2">
              Mot de passe {isEditing ? <span className="text-sm text-[#A0A9C4] font-normal">(laisser vide = inchangé)</span> : <span className="text-red-500">*</span>}
            </label>
            <div className="relative">
              <FiLock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0A9C4]" />
              <input type={showPwd ? 'text' : 'password'} value={form.password}
                onChange={e => set('password', e.target.value)}
                className={`${inputCls} pl-10 pr-10`} placeholder="Min. 8 caractères"
                required={!isEditing} />
              <button type="button" onClick={() => setShowPwd(v => !v)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A0A9C4] hover:text-[#6B7594]">
                {showPwd ? <FiEyeOff size={15} /> : <FiEye size={15} />}
              </button>
            </div>
          </div>

          {/* Rôle + Statut */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-base font-medium text-[#1A1D27] mb-2">Rôle</label>
              <select value={form.role} onChange={e => set('role', e.target.value)}
                className={inputCls}>
                <option value="admin">Admin</option>
                <option value="superadmin">Super Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-base font-medium text-[#1A1D27] mb-2">Statut</label>
              <button type="button" onClick={() => set('actif', !form.actif)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border text-base font-medium transition-colors
                  ${form.actif
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-gray-50 border-gray-200 text-gray-500'
                  }`}>
                <span>{form.actif ? 'Actif' : 'Inactif'}</span>
                {form.actif ? <FiToggleRight size={20} className="text-emerald-500" /> : <FiToggleLeft size={20} />}
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 px-4 py-3 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:text-[#1A1D27] hover:border-[#D0D7E6] transition-colors">
              Annuler
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_2px_8px_rgba(99,102,241,0.35)] transition-all">
              {saving ? (
                <><svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>Enregistrement…</>
              ) : (
                <><FiCheck size={16} />{isEditing ? 'Enregistrer' : 'Créer le compte'}</>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════
   PAGE PRINCIPALE
═══════════════════════════════════════ */
const AdminUsers = () => {
  const [users,      setUsers]      = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [modalUser,  setModalUser]  = useState(null);  // null = fermé, {} = création, {id,...} = édition
  const [deleteId,   setDeleteId]   = useState(null);
  const [deleting,   setDeleting]   = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  /* ── Chargement ── */
  const loadUsers = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/users`, { headers: headers() });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || `Erreur ${res.status}`);
      }
      setUsers(await res.json());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers, refreshKey]);

  /* ── Suppression ── */
  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/users/${deleteId}`, {
        method: 'DELETE', headers: headers(),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Erreur suppression');
      }
      setUsers(u => u.filter(x => x.id !== deleteId));
      setDeleteId(null);
    } catch (e) {
      setError(e.message);
    } finally {
      setDeleting(false);
    }
  };

  /* ── Callback après création/édition ── */
  const handleSaved = (saved) => {
    setUsers(prev => {
      const idx = prev.findIndex(u => u.id === saved.id);
      if (idx >= 0) { const next = [...prev]; next[idx] = saved; return next; }
      return [...prev, saved];
    });
  };

  const currentUserId = (() => {
    try { return JSON.parse(localStorage.getItem('adminUser') || '{}').id; } catch { return null; }
  })();

  const formatDate = (d) => d
    ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';

  return (
    <div className="space-y-6">
      {/* ── Toolbar ── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm text-[#A0A9C4]">
            {users.length} compte{users.length > 1 ? 's' : ''} administrateur{users.length > 1 ? 's' : ''}
          </p>
        </div>
        <button onClick={() => setRefreshKey(k => k + 1)}
          className="flex items-center gap-2 px-4 py-3 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:text-[#1A1D27] hover:border-[#D0D7E6] transition-colors">
          <FiRefreshCw size={16} />
          <span className="hidden sm:inline">Actualiser</span>
        </button>
        <button onClick={() => setModalUser({})}
          className="flex items-center gap-2 px-5 py-3 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-[0_2px_8px_rgba(99,102,241,0.3)] transition-all">
          <FiPlus size={18} />
          Nouvel utilisateur
        </button>
      </div>

      {/* ── Erreur globale ── */}
      {error && (
        <div className="flex items-center gap-3 px-5 py-4 bg-red-50 border border-red-100 rounded-xl text-red-700 text-base">
          <FiAlertCircle size={18} className="flex-shrink-0" />
          {error}
        </div>
      )}

      {/* ── Table ── */}
      {loading ? (
        <div className="flex justify-center items-center min-h-[300px]">
          <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
        </div>
      ) : (
        <div className="bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="bg-[#F8F9FC] border-b border-[#E5E9F2]">
                  {['Utilisateur', 'Rôle', 'Statut', 'Créé le', 'Actions'].map(h => (
                    <th key={h} className="px-5 py-4 text-left text-sm font-semibold text-[#6B7594] uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-14 text-center">
                      <div className="flex flex-col items-center gap-3 text-[#A0A9C4]">
                        <FiUser size={28} />
                        <p className="text-base font-medium">Aucun utilisateur</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="border-b border-[#F1F4F9] last:border-0 hover:bg-[#F8F9FC] transition-colors">
                      {/* Utilisateur */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-indigo-100 border border-indigo-200 flex items-center justify-center flex-shrink-0">
                            <span className="text-indigo-700 text-base font-bold">
                              {(u.prenom?.[0] || u.email?.[0] || '?').toUpperCase()}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="text-base font-medium text-[#1A1D27] truncate">
                              {u.prenom || u.nom
                                ? `${u.prenom || ''} ${u.nom || ''}`.trim()
                                : <span className="text-[#A0A9C4] italic">Sans nom</span>
                              }
                              {u.id === currentUserId && (
                                <span className="ml-2 px-2 py-0.5 text-sm bg-indigo-50 text-indigo-600 border border-indigo-100 rounded-full">vous</span>
                              )}
                            </p>
                            <p className="text-sm text-[#A0A9C4] truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      {/* Rôle */}
                      <td className="px-5 py-4"><RoleBadge role={u.role} /></td>
                      {/* Statut */}
                      <td className="px-5 py-4"><StatusBadge actif={u.actif} /></td>
                      {/* Date */}
                      <td className="px-5 py-4">
                        <span className="text-base text-[#6B7594]">{formatDate(u.created_at)}</span>
                      </td>
                      {/* Actions */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1">
                          <button onClick={() => setModalUser(u)}
                            title="Modifier"
                            className="p-2.5 text-indigo-500 hover:bg-indigo-50 hover:text-indigo-700 rounded-lg transition-colors">
                            <FiEdit2 size={16} />
                          </button>
                          {u.id !== currentUserId && (
                            <button onClick={() => setDeleteId(u.id)}
                              title="Supprimer"
                              className="p-2.5 text-red-400 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors">
                              <FiTrash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Modal création / édition ── */}
      {modalUser !== null && (
        <UserModal
          user={modalUser.id ? modalUser : null}
          onClose={() => setModalUser(null)}
          onSaved={handleSaved}
        />
      )}

      {/* ── Confirmation suppression ── */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteId(null)} />
          <div className="relative bg-white rounded-[18px] shadow-[0_20px_60px_-10px_rgba(0,0,0,.30)] w-full max-w-sm p-7">
            <div className="w-12 h-12 rounded-full bg-red-50 border border-red-100 flex items-center justify-center mx-auto mb-4">
              <FiTrash2 size={20} className="text-red-500" />
            </div>
            <h3 className="text-lg font-semibold text-[#1A1D27] text-center mb-2">Supprimer ce compte ?</h3>
            <p className="text-base text-[#6B7594] text-center mb-6">
              Cette action est irréversible. L'utilisateur perdra tout accès à l'administration.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)}
                className="flex-1 px-4 py-3 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:border-[#D0D7E6] transition-colors">
                Annuler
              </button>
              <button onClick={handleDelete} disabled={deleting}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 text-base font-semibold text-white bg-red-500 rounded-lg hover:bg-red-600 disabled:opacity-50 transition-colors">
                {deleting
                  ? <><svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>Suppression…</>
                  : <><FiTrash2 size={15} />Supprimer</>
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
