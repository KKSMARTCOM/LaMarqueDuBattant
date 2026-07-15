/**
 * AdminFilters.js — Gestion des filtres produits
 * Catégories · Tailles · Couleurs · Sexe
 * Toutes les modifications sont sauvegardées en base via PUT /api/filters
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  FiPlus, FiTrash2, FiSave, FiRefreshCw,
  FiTag, FiGrid, FiSliders, FiUsers,
  FiAlertCircle, FiCheck,
} from 'react-icons/fi';
import { API_BASE_URL, authHeaders } from '../../services/apiConfig';

/* ─────────────────────────────────────────
   CONSTANTES
───────────────────────────────────────── */
const TABS = [
  { id: 'categories', label: 'Catégories',  icon: FiGrid },
  { id: 'tailles',    label: 'Tailles',     icon: FiSliders },
  { id: 'couleurs',   label: 'Couleurs',    icon: FiTag },
  { id: 'sexe',       label: 'Sexe',        icon: FiUsers },
];

const inputCls = 'block w-full px-4 py-3 text-base text-[#1A1D27] bg-[#F8F9FC] border border-[#E5E9F2] rounded-lg placeholder-[#A0A9C4] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-colors';

/* ─────────────────────────────────────────
   COMPOSANT — Liste de tags simples
   (catégories, tailles, sexe)
───────────────────────────────────────── */
const TagList = ({ items, onAdd, onRemove, placeholder }) => {
  const [input, setInput] = useState('');

  const handleAdd = () => {
    const val = input.trim();
    if (!val || items.includes(val)) { setInput(''); return; }
    onAdd(val);
    setInput('');
  };

  return (
    <div className="space-y-4">
      {/* Ajout */}
      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAdd(); } }}
          placeholder={placeholder}
          className={inputCls + ' flex-1'}
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!input.trim()}
          className="flex items-center gap-2 px-5 py-3 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_2px_8px_rgba(99,102,241,0.3)] transition-all"
        >
          <FiPlus size={18} />
          Ajouter
        </button>
      </div>

      {/* Tags */}
      {items.length === 0 ? (
        <p className="text-base text-[#A0A9C4] italic py-4 text-center">Aucun élément — ajoutez-en un ci-dessus.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {items.map(item => (
            <div key={item}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-[#E5E9F2] rounded-xl text-base font-medium text-[#1A1D27] shadow-[0_1px_2px_0_rgba(0,0,0,.04)]">
              <span>{item}</span>
              <button
                type="button"
                onClick={() => onRemove(item)}
                className="ml-1 p-0.5 text-[#A0A9C4] hover:text-red-500 transition-colors rounded"
                title="Supprimer"
              >
                <FiTrash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ─────────────────────────────────────────
   COMPOSANT — Liste de couleurs (nom + code hex)
───────────────────────────────────────── */
const ColorList = ({ colors, onAdd, onRemove, onUpdate }) => {
  const [name,  setName]  = useState('');
  const [code,  setCode]  = useState('#000000');
  const [error, setError] = useState('');

  const handleAdd = () => {
    const n = name.trim().toLowerCase();
    if (!n) { setError('Le nom est requis'); return; }
    if (colors.find(c => c.name === n)) { setError('Cette couleur existe déjà'); return; }
    onAdd({ name: n, code });
    setName(''); setCode('#000000'); setError('');
  };

  return (
    <div className="space-y-5">
      {/* Formulaire ajout */}
      <div className="bg-[#F8F9FC] rounded-xl border border-[#E5E9F2] p-5">
        <p className="text-base font-semibold text-[#1A1D27] mb-4">Ajouter une couleur</p>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-sm font-medium text-[#6B7594] mb-1.5">Nom</label>
            <input
              type="text"
              value={name}
              onChange={e => { setName(e.target.value); setError(''); }}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAdd(); } }}
              placeholder="ex: rouge bordeaux"
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#6B7594] mb-1.5">Code HEX</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={code}
                onChange={e => setCode(e.target.value)}
                className="w-12 h-12 rounded-lg border border-[#E5E9F2] cursor-pointer p-1 bg-white"
              />
              <input
                type="text"
                value={code}
                onChange={e => setCode(e.target.value)}
                className="w-28 px-3 py-3 text-base font-mono text-[#1A1D27] bg-[#F8F9FC] border border-[#E5E9F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                placeholder="#000000"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            className="flex items-center gap-2 px-5 py-3 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-[0_2px_8px_rgba(99,102,241,0.3)] transition-all"
          >
            <FiPlus size={18} />
            Ajouter
          </button>
        </div>
        {error && (
          <p className="mt-2 text-sm text-red-500 flex items-center gap-1.5">
            <FiAlertCircle size={13} />{error}
          </p>
        )}
      </div>

      {/* Liste */}
      {colors.length === 0 ? (
        <p className="text-base text-[#A0A9C4] italic py-4 text-center">Aucune couleur — ajoutez-en une ci-dessus.</p>
      ) : (
        <div className="bg-white rounded-[14px] border border-[#E5E9F2] overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-[auto_1fr_180px_60px] gap-4 px-5 py-3 bg-[#F8F9FC] border-b border-[#E5E9F2]">
            {['Aperçu', 'Nom', 'Code HEX', ''].map(h => (
              <span key={h} className="text-sm font-semibold text-[#6B7594] uppercase tracking-wide">{h}</span>
            ))}
          </div>
          {/* Rows */}
          {colors.map((color, idx) => (
            <div key={idx} className={`grid grid-cols-[auto_1fr_180px_60px] gap-4 items-center px-5 py-3.5 ${idx < colors.length - 1 ? 'border-b border-[#F1F4F9]' : ''}`}>
              {/* Swatch */}
              <div
                className="w-9 h-9 rounded-lg border border-[#E5E9F2] shadow-sm flex-shrink-0"
                style={{ backgroundColor: color.code }}
              />
              {/* Nom éditable */}
              <input
                type="text"
                value={color.name}
                onChange={e => onUpdate(idx, 'name', e.target.value.toLowerCase())}
                className="px-3 py-2 text-base text-[#1A1D27] bg-[#F8F9FC] border border-[#E5E9F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-colors"
              />
              {/* Code éditable */}
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={color.code}
                  onChange={e => onUpdate(idx, 'code', e.target.value)}
                  className="w-8 h-8 rounded border border-[#E5E9F2] cursor-pointer p-0.5 bg-white flex-shrink-0"
                />
                <input
                  type="text"
                  value={color.code}
                  onChange={e => onUpdate(idx, 'code', e.target.value)}
                  className="flex-1 px-3 py-2 text-base font-mono text-[#1A1D27] bg-[#F8F9FC] border border-[#E5E9F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
                />
              </div>
              {/* Supprimer */}
              <button
                type="button"
                onClick={() => onRemove(idx)}
                className="p-2.5 text-red-400 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors justify-self-center"
                title="Supprimer"
              >
                <FiTrash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ─────────────────────────────────────────
   PAGE PRINCIPALE
───────────────────────────────────────── */
const AdminFilters = () => {
  const [activeTab, setActiveTab] = useState('categories');
  const [filters,   setFilters]   = useState({
    categories: [], tailles: [], couleurs: [], sexe: [], remises: [],
  });
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  const [dirty,    setDirty]    = useState(false);
  const [status,   setStatus]   = useState({ type: '', message: '' });

  /* ── Chargement ── */
  const loadFilters = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/filters`);
      if (!res.ok) throw new Error('Erreur chargement filtres');
      const data = await res.json();
      setFilters({
        categories: data.categories || [],
        tailles:    data.tailles    || [],
        couleurs:   data.couleurs   || [],
        sexe:       data.sexe       || [],
        remises:    data.remises    || [],
      });
      setDirty(false);
    } catch (e) {
      setStatus({ type: 'error', message: e.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadFilters(); }, [loadFilters]);

  /* ── Mutation générique ── */
  const mutate = (fn) => {
    setFilters(prev => fn(prev));
    setDirty(true);
    setStatus({ type: '', message: '' });
  };

  /* ── Handlers tags simples ── */
  const addTag    = (key) => (val) => mutate(f => ({ ...f, [key]: [...f[key], val] }));
  const removeTag = (key) => (val) => mutate(f => ({ ...f, [key]: f[key].filter(x => x !== val) }));

  /* ── Handlers couleurs ── */
  const addColor    = (c)         => mutate(f => ({ ...f, couleurs: [...f.couleurs, c] }));
  const removeColor = (idx)       => mutate(f => ({ ...f, couleurs: f.couleurs.filter((_, i) => i !== idx) }));
  const updateColor = (idx, k, v) => mutate(f => {
    const c = [...f.couleurs];
    c[idx]  = { ...c[idx], [k]: v };
    return { ...f, couleurs: c };
  });

  /* ── Sauvegarde ── */
  const save = async () => {
    setSaving(true);
    setStatus({ type: '', message: '' });
    try {
      const res = await fetch(`${API_BASE_URL}/filters`, {
        method:  'PUT',
        headers: authHeaders(),
        body:    JSON.stringify(filters),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Erreur sauvegarde');
      }
      setDirty(false);
      setStatus({ type: 'success', message: 'Filtres enregistrés avec succès' });
      setTimeout(() => setStatus({ type: '', message: '' }), 4000);
    } catch (e) {
      setStatus({ type: 'error', message: e.message });
    } finally {
      setSaving(false);
    }
  };

  const currentTab = TABS.find(t => t.id === activeTab); // eslint-disable-line no-unused-vars

  return (
    <div className="space-y-6">

      {/* ── Toolbar ── */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm text-[#A0A9C4]">
            Gérez les options de filtre affichées sur le catalogue client.
            {dirty && <span className="ml-2 text-amber-600 font-medium">· Modifications non sauvegardées</span>}
          </p>
        </div>

        <button
          onClick={loadFilters}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-3 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:text-[#1A1D27] hover:border-[#D0D7E6] disabled:opacity-40 transition-colors"
        >
          <FiRefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">Actualiser</span>
        </button>

        <button
          onClick={save}
          disabled={!dirty || saving}
          className="flex items-center gap-2 px-5 py-3 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_2px_8px_rgba(99,102,241,0.3)] transition-all"
        >
          {saving ? (
            <><svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>Enregistrement…</>
          ) : (
            <><FiSave size={16} />Enregistrer</>
          )}
        </button>
      </div>

      {/* ── Message statut ── */}
      {status.message && (
        <div className={`flex items-center gap-3 px-5 py-4 rounded-xl border text-base font-medium
          ${status.type === 'success'
            ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
            : 'bg-red-50 border-red-100 text-red-700'
          }`}>
          {status.type === 'success' ? <FiCheck size={18} /> : <FiAlertCircle size={18} />}
          {status.message}
        </div>
      )}

      {/* ── Tabs ── */}
      <div className="bg-white rounded-[14px] border border-[#E5E9F2] shadow-[0_1px_3px_0_rgba(0,0,0,.06)] overflow-hidden">

        {/* Tab bar */}
        <div className="flex border-b border-[#E5E9F2] overflow-x-auto">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2.5 px-6 py-4 text-base font-medium whitespace-nowrap border-b-2 transition-colors
                ${activeTab === tab.id
                  ? 'border-indigo-500 text-indigo-600 bg-indigo-50/50'
                  : 'border-transparent text-[#6B7594] hover:text-[#1A1D27] hover:bg-[#F8F9FC]'
                }`}
            >
              <tab.icon size={17} />
              {tab.label}
              <span className={`ml-1 px-2 py-0.5 rounded-full text-sm font-semibold
                ${activeTab === tab.id ? 'bg-indigo-100 text-indigo-700' : 'bg-[#F1F4F9] text-[#6B7594]'}`}>
                {activeTab === tab.id
                  ? (tab.id === 'couleurs' ? filters.couleurs.length : filters[tab.id]?.length ?? 0)
                  : (tab.id === 'couleurs' ? filters.couleurs.length : filters[tab.id]?.length ?? 0)
                }
              </span>
            </button>
          ))}
        </div>

        {/* Contenu tab */}
        <div className="p-7">
          {loading ? (
            <div className="flex justify-center items-center py-16">
              <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
            </div>
          ) : (
            <>
              {/* Catégories */}
              {activeTab === 'categories' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-lg font-semibold text-[#1A1D27] mb-1">Catégories d'articles</h3>
                    <p className="text-base text-[#6B7594]">
                      Ces catégories apparaissent dans les filtres du catalogue et dans le formulaire de création d'article.
                    </p>
                  </div>
                  <TagList
                    items={filters.categories}
                    onAdd={addTag('categories')}
                    onRemove={removeTag('categories')}
                    placeholder="Ex: Manteau, Robe, Casquette…"
                  />
                </div>
              )}

              {/* Tailles */}
              {activeTab === 'tailles' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-lg font-semibold text-[#1A1D27] mb-1">Tailles disponibles</h3>
                    <p className="text-base text-[#6B7594]">
                      Tailles proposées à la sélection lors de la création d'un article.
                    </p>
                  </div>
                  <TagList
                    items={filters.tailles}
                    onAdd={addTag('tailles')}
                    onRemove={removeTag('tailles')}
                    placeholder="Ex: 36, 38, 40 ou XS, S, M…"
                  />
                  {/* Aperçu ordre */}
                  {filters.tailles.length > 0 && (
                    <div className="bg-[#F8F9FC] rounded-xl border border-[#E5E9F2] p-4">
                      <p className="text-sm font-medium text-[#6B7594] mb-3">Aperçu dans le formulaire article :</p>
                      <div className="flex flex-wrap gap-2">
                        {filters.tailles.map(t => (
                          <span key={t} className="px-4 py-2 bg-white border border-[#E5E9F2] rounded-lg text-base font-medium text-[#1A1D27]">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Couleurs */}
              {activeTab === 'couleurs' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-lg font-semibold text-[#1A1D27] mb-1">Palette de couleurs</h3>
                    <p className="text-base text-[#6B7594]">
                      Couleurs disponibles pour les articles. Cliquez sur le nom ou le code pour les modifier directement.
                    </p>
                  </div>
                  <ColorList
                    colors={filters.couleurs}
                    onAdd={addColor}
                    onRemove={removeColor}
                    onUpdate={updateColor}
                  />
                </div>
              )}

              {/* Sexe */}
              {activeTab === 'sexe' && (
                <div className="space-y-5">
                  <div>
                    <h3 className="text-lg font-semibold text-[#1A1D27] mb-1">Options de genre</h3>
                    <p className="text-base text-[#6B7594]">
                      Options affichées dans le filtre "Genre" du catalogue et dans le formulaire article.
                    </p>
                  </div>
                  <TagList
                    items={filters.sexe}
                    onAdd={addTag('sexe')}
                    onRemove={removeTag('sexe')}
                    placeholder="Ex: Enfant, Mixte…"
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminFilters;
