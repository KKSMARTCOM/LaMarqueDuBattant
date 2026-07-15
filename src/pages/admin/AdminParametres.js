/**
 * AdminParametres.js — Page Paramètres de l'interface admin
 * Layout : 2 colonnes sur xl — Profil | Sécurité + Session
 */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiUser, FiMail, FiLock, FiShield, FiLogOut,
  FiSave, FiEye, FiEyeOff, FiCheckCircle,
  FiAlertCircle, FiCalendar, FiInfo, FiX,
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { API_BASE_URL, authHeaders } from '../../services/apiConfig';
import ConfirmModal from '../../components/admin/ConfirmModal';

/* ── Styles partagés ── */
const inputCls = 'block w-full px-4 py-3 text-base text-[#1A1D27] bg-[#F8F9FC] border border-[#E5E9F2] rounded-xl placeholder-[#A0A9C4] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-colors';
const labelCls = 'block text-base font-medium text-[#1A1D27] mb-2';
const cardCls  = 'bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] p-7';

const toast = (type, message) =>
  window.dispatchEvent(new CustomEvent('admin:toast', { detail: { type, message } }));

/* ── Champ mot de passe avec toggle ── */
const PasswordField = ({ id, label, value, onChange, placeholder, hint }) => {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className={labelCls}>{label}</label>
      <div className="relative">
        <FiLock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0A9C4]" />
        <input
          id={id} type={show ? 'text' : 'password'} value={value} onChange={onChange}
          placeholder={placeholder} className={`${inputCls} pl-11 pr-11`}
        />
        <button type="button" onClick={() => setShow(v => !v)} tabIndex={-1}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#A0A9C4] hover:text-[#6B7594] transition-colors">
          {show ? <FiEyeOff size={15} /> : <FiEye size={15} />}
        </button>
      </div>
      {hint && <p className="mt-1.5 text-sm text-[#A0A9C4]">{hint}</p>}
    </div>
  );
};

/* ── Badge rôle ── */
const RoleBadge = ({ role }) => {
  const cfg = {
    superadmin: { label: 'Super Admin', cls: 'bg-violet-50 text-violet-700 border-violet-100' },
    admin:      { label: 'Admin',       cls: 'bg-indigo-50 text-indigo-700 border-indigo-100' },
  };
  const c = cfg[role] || cfg.admin;
  return (
    <span className={`ml-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border ${c.cls}`}>
      <FiShield size={12} />{c.label}
    </span>
  );
};

/* ── Spinner inline ── */
const Spinner = () => (
  <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
  </svg>
);

/* ── Banner statut (succès / erreur) affiché sous un formulaire ── */
const StatusBanner = ({ status }) => {
  if (!status) return null;
  const isSuccess = status.type === 'success';
  return (
    <div className={`flex items-center gap-3 px-4 py-3.5 rounded-xl border text-base font-medium animate-fade-in
      ${isSuccess
        ? 'bg-emerald-50 border-emerald-100 text-emerald-800'
        : 'bg-red-50 border-red-100 text-red-700'
      }`}>
      {isSuccess
        ? <FiCheckCircle size={18} className="text-emerald-500 flex-shrink-0" />
        : <FiAlertCircle size={18} className="text-red-500 flex-shrink-0" />
      }
      <span className="flex-1">{status.message}</span>
    </div>
  );
};

/* ════════════════════════════════════════
   PAGE PRINCIPALE
════════════════════════════════════════ */
const AdminParametres = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile]           = useState({ nom: '', prenom: '', email: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileDirty, setProfileDirty]  = useState(false);
  const [profileStatus, setProfileStatus] = useState(null); // { type: 'success'|'error', message }
  const [pwd, setPwd]                   = useState({ current: '', next: '', confirm: '' });
  const [savingPwd, setSavingPwd]        = useState(false);
  const [pwdStatus, setPwdStatus]        = useState(null);  // { type: 'success'|'error', message }
  const [accountInfo, setAccountInfo]   = useState(null);
  const [logoutConfirm, setLogoutConfirm] = useState(false);

  useEffect(() => {
    if (!user) return;
    setProfile({ nom: user.nom || '', prenom: user.prenom || '', email: user.email || '' });
    fetch(`${API_BASE_URL}/auth/me`, { headers: authHeaders() })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d) setAccountInfo(d); })
      .catch(() => {});
  }, [user]);

  const setP = (k, v) => { setProfile(f => ({ ...f, [k]: v })); setProfileDirty(true); };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profile.email.trim()) { setProfileStatus({ type: 'error', message: "L'email est requis" }); return; }
    setSavingProfile(true);
    setProfileStatus(null);
    try {
      const res  = await fetch(`${API_BASE_URL}/users/${user.id}`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ email: profile.email.trim(), nom: profile.nom.trim() || null, prenom: profile.prenom.trim() || null, role: user.role, actif: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur serveur');
      const stored = JSON.parse(localStorage.getItem('adminUser') || '{}');
      localStorage.setItem('adminUser', JSON.stringify({ ...stored, nom: data.nom, prenom: data.prenom, email: data.email }));
      setProfileDirty(false);
      setProfileStatus({ type: 'success', message: 'Profil mis à jour avec succès !' });
      toast('success', 'Profil mis à jour avec succès');
      setTimeout(() => setProfileStatus(null), 6000);
    } catch (err) {
      setProfileStatus({ type: 'error', message: err.message });
      toast('error', err.message);
    } finally { setSavingProfile(false); }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (!pwd.current)             { setPwdStatus({ type: 'error', message: 'Mot de passe actuel requis' }); return; }
    if (pwd.next.length < 8)      { setPwdStatus({ type: 'error', message: 'Min. 8 caractères requis' }); return; }
    if (pwd.next !== pwd.confirm) { setPwdStatus({ type: 'error', message: 'Les mots de passe ne correspondent pas' }); return; }
    setSavingPwd(true);
    setPwdStatus(null);
    try {
      const check = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: pwd.current }),
      });
      if (!check.ok) throw new Error('Mot de passe actuel incorrect');
      const res  = await fetch(`${API_BASE_URL}/users/${user.id}`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ email: profile.email || user.email, nom: profile.nom || user.nom, prenom: profile.prenom || user.prenom, role: user.role, actif: true, password: pwd.next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur serveur');
      setPwd({ current: '', next: '', confirm: '' });
      setPwdStatus({ type: 'success', message: 'Mot de passe modifié avec succès !' });
      toast('success', 'Mot de passe modifié avec succès');
      setTimeout(() => setPwdStatus(null), 6000);
    } catch (err) {
      setPwdStatus({ type: 'error', message: err.message });
      toast('error', err.message);
    } finally { setSavingPwd(false); }
  };

  const handleLogout = () => setLogoutConfirm(true);
  const confirmLogout = () => { logout(); navigate('/admin/login'); };

  const fmt = (d) => d ? new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }) : '—';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_420px] gap-6 items-start">

      {/* ══════════════════════════════════════
          COLONNE GAUCHE — PROFIL
      ══════════════════════════════════════ */}
      <div className={cardCls}>
        {/* Header */}
        <div className="flex items-center gap-4 pb-6 mb-7 border-b border-[#F1F4F9]">
          <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center flex-shrink-0">
            <FiUser size={20} className="text-indigo-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#1A1D27]">Profil</h2>
            <p className="text-base text-[#6B7594]">Modifiez vos informations personnelles</p>
          </div>
          {user?.role && <RoleBadge role={user.role} />}
        </div>

        {/* Avatar + nom */}
        <div className="flex items-center gap-5 mb-7">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center flex-shrink-0 shadow-[0_4px_14px_rgba(99,102,241,0.35)]">
            <span className="text-white text-2xl font-bold">
              {(profile.prenom?.[0] || profile.email?.[0] || 'A').toUpperCase()}
            </span>
          </div>
          <div>
            <p className="text-lg font-semibold text-[#1A1D27]">
              {profile.prenom || profile.nom ? `${profile.prenom} ${profile.nom}`.trim() : 'Sans nom'}
            </p>
            <p className="text-base text-[#6B7594]">{profile.email}</p>
          </div>
        </div>

        {/* Formulaire profil */}
        <form onSubmit={handleSaveProfile} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="prenom" className={labelCls}>Prénom</label>
              <div className="relative">
                <FiUser size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0A9C4]" />
                <input id="prenom" type="text" value={profile.prenom} onChange={e => setP('prenom', e.target.value)}
                  placeholder="Jean" className={`${inputCls} pl-11`} />
              </div>
            </div>
            <div>
              <label htmlFor="nom" className={labelCls}>Nom</label>
              <div className="relative">
                <FiUser size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0A9C4]" />
                <input id="nom" type="text" value={profile.nom} onChange={e => setP('nom', e.target.value)}
                  placeholder="Dupont" className={`${inputCls} pl-11`} />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="email" className={labelCls}>Adresse email <span className="text-red-500">*</span></label>
            <div className="relative">
              <FiMail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A0A9C4]" />
              <input id="email" type="email" required value={profile.email} onChange={e => setP('email', e.target.value)}
                placeholder="admin@exemple.com" className={`${inputCls} pl-11`} />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={savingProfile || !profileDirty}
              className="flex items-center gap-2 px-6 py-3 text-base font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_2px_8px_rgba(99,102,241,0.35)] transition-all">
              {savingProfile ? <><Spinner />Enregistrement…</> : <><FiSave size={16} />Enregistrer le profil</>}
            </button>
          </div>
        </form>
      </div>

      {/* ══════════════════════════════════════
          COLONNE DROITE — SÉCURITÉ + SESSION
      ══════════════════════════════════════ */}
      <div className="space-y-6">

        {/* ── Sécurité ── */}
        <div className={cardCls}>
          {/* Header */}
          <div className="flex items-center gap-4 pb-6 mb-7 border-b border-[#F1F4F9]">
            <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center flex-shrink-0">
              <FiShield size={20} className="text-amber-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#1A1D27]">Sécurité</h2>
              <p className="text-base text-[#6B7594]">Changez votre mot de passe</p>
            </div>
          </div>

          <form onSubmit={handleSavePassword} className="space-y-5">
            <PasswordField id="current-pwd" label="Mot de passe actuel"
              value={pwd.current} onChange={e => setPwd(f => ({ ...f, current: e.target.value }))}
              placeholder="••••••••" />
            <PasswordField id="new-pwd" label="Nouveau mot de passe"
              value={pwd.next} onChange={e => setPwd(f => ({ ...f, next: e.target.value }))}
              placeholder="Min. 8 caractères"
              hint="Mélangez lettres, chiffres et symboles." />
            <PasswordField id="confirm-pwd" label="Confirmer le nouveau mot de passe"
              value={pwd.confirm} onChange={e => setPwd(f => ({ ...f, confirm: e.target.value }))}
              placeholder="Répétez le nouveau mot de passe" />

            {pwd.next && pwd.confirm && (
              <div className={`flex items-center gap-2 text-sm font-medium ${pwd.next === pwd.confirm ? 'text-emerald-600' : 'text-red-500'}`}>
                {pwd.next === pwd.confirm
                  ? <><FiCheckCircle size={14} />Les mots de passe correspondent</>
                  : <><FiAlertCircle size={14} />Les mots de passe ne correspondent pas</>}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={savingPwd || !pwd.current || !pwd.next || !pwd.confirm}
                className="flex items-center gap-2 px-6 py-3 text-base font-semibold text-white bg-amber-500 rounded-xl hover:bg-amber-600 disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_2px_8px_rgba(245,158,11,0.35)] transition-all">
                {savingPwd ? <><Spinner />Modification…</> : <><FiLock size={16} />Changer le mot de passe</>}
              </button>
            </div>
          </form>
        </div>

        {/* ── Session & Compte ── */}
        <div className={cardCls}>
          {/* Header */}
          <div className="flex items-center gap-4 pb-6 mb-6 border-b border-[#F1F4F9]">
            <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center flex-shrink-0">
              <FiInfo size={20} className="text-slate-500" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#1A1D27]">Session & Compte</h2>
              <p className="text-base text-[#6B7594]">Informations sur votre session</p>
            </div>
          </div>

          {/* Infos */}
          <div className="space-y-3 mb-6">
            {[
              { icon: FiUser,     label: 'Identifiant', value: `#${user?.id || '—'}` },
              { icon: FiMail,     label: 'Email',        value: user?.email || '—' },
              { icon: FiShield,   label: 'Rôle',         value: user?.role === 'superadmin' ? 'Super Administrateur' : 'Administrateur' },
              { icon: FiCalendar, label: 'Créé le',      value: fmt(accountInfo?.created_at) },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3 px-4 py-3.5 bg-[#F8F9FC] rounded-xl border border-[#E5E9F2]">
                <div className="w-8 h-8 rounded-lg bg-white border border-[#E5E9F2] flex items-center justify-center flex-shrink-0">
                  <Icon size={14} className="text-[#6B7594]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[#A0A9C4] font-medium leading-none mb-0.5">{label}</p>
                  <p className="text-base font-semibold text-[#1A1D27] truncate">{value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Badge session */}
          <div className="flex items-start gap-3 px-4 py-3.5 bg-emerald-50 border border-emerald-100 rounded-xl mb-6">
            <FiCheckCircle size={16} className="text-emerald-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-base font-semibold text-emerald-800">Session active</p>
              <p className="text-sm text-emerald-700 mt-0.5">
                Valide 7 jours. La déconnexion invalide l'accès immédiatement.
              </p>
            </div>
          </div>

          {/* Déconnexion */}
          <div className="flex items-center justify-between pt-5 border-t border-[#F1F4F9]">
            <div>
              <p className="text-base font-medium text-[#1A1D27]">Se déconnecter</p>
              <p className="text-sm text-[#6B7594]">Redirection vers la page de connexion</p>
            </div>
            <button onClick={handleLogout}
              className="flex items-center gap-2 px-5 py-3 text-base font-semibold text-white bg-red-500 rounded-xl hover:bg-red-600 shadow-[0_2px_8px_rgba(239,68,68,0.3)] transition-all">
              <FiLogOut size={16} />Déconnexion
            </button>
          </div>
        </div>

      </div>{/* fin colonne droite */}
    </div>
    /* fin grid */
  );
};

export default AdminParametres;
