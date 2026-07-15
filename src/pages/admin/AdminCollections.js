/**
 * AdminCollections.js — Gestion des collections
 * Liste · Créer · Modifier · Supprimer · Activer/désactiver
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  FiPlus, FiEdit2, FiTrash2, FiRefreshCw, FiX,
  FiSave, FiEye, FiEyeOff, FiImage, FiAlertCircle,
  FiCheck, FiToggleLeft, FiToggleRight, FiTag,
} from 'react-icons/fi';
import { API_BASE_URL, authHeaders } from '../../services/apiConfig';

/* ── Shared styles ── */
const inputCls = 'block w-full px-4 py-3 text-base text-[#1A1D27] bg-[#F8F9FC] border border-[#E5E9F2] rounded-lg placeholder-[#A0A9C4] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-colors';
const labelCls = 'block text-base font-medium text-[#1A1D27] mb-2';

const EMPTY_FORM = {
  nom: '', slogan: '', categorie: '', description: '',
  annee: new Date().getFullYear(), couleur_principale: '#6366F1',
  date_lancement: '', visible: true, images: [], articles: [],
};

/* ── Upload image vers /api/upload/collections ── */
const uploadImage = async (file) => {
  const token = localStorage.getItem('adminToken') || '';
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch(`${API_BASE_URL}/upload/collections`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fd,
  });
  if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || 'Erreur upload'); }
  return res.json(); // { url, public_id }
};

/* ─────────────────────────────────────────
   BADGE VISIBILITÉ
───────────────────────────────────────── */
const VisibleBadge = ({ visible }) => visible
  ? <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium bg-emerald-50 text-emerald-700 border border-emerald-100"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500"/>Visible</span>
  : <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-500 border border-gray-200"><span className="w-1.5 h-1.5 rounded-full bg-gray-400"/>Masquée</span>;

/* ─────────────────────────────────────────
   MODAL FORMULAIRE COLLECTION
───────────────────────────────────────── */
const CollectionModal = ({ collection, onClose, onSaved }) => {
  const isEditing = !!collection?.id;
  const [form,       setForm]       = useState(collection?.id ? {
    nom:               collection.nom               || '',
    slogan:            collection.slogan            || '',
    categorie:         collection.categorie         || '',
    description:       collection.description       || '',
    annee:             collection.annee             || new Date().getFullYear(),
    couleur_principale: collection.couleur_principale || '#6366F1',
    date_lancement:    collection.date_lancement    || '',
    visible:           collection.visible           !== false,
    images:            collection.images            || [],
    articles:          collection.articles          || [],
  } : { ...EMPTY_FORM });
  const [saving,     setSaving]     = useState(false);
  const [error,      setError]      = useState('');
  const [imgLoading, setImgLoading] = useState(false);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  /* ── Ajout image ── */
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImgLoading(true);
    try {
      const { url, public_id } = await uploadImage(file);
      set('images', [...form.images, { url, public_id, text: '' }]);
    } catch (err) {
      setError(`Upload échoué : ${err.message}`);
    } finally {
      setImgLoading(false);
    }
  };

  const updateImageText = (idx, text) =>
    set('images', form.images.map((img, i) => i === idx ? { ...img, text } : img));

  const removeImage = async (idx) => {
    const img = form.images[idx];
    if (img?.public_id) {
      try {
        await fetch(`${API_BASE_URL}/upload`, {
          method: 'DELETE', headers: authHeaders(),
          body: JSON.stringify({ public_id: img.public_id }),
        });
      } catch { /* ignore */ }
    }
    set('images', form.images.filter((_, i) => i !== idx));
  };

  /* ── Soumission ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nom.trim()) { setError('Le nom est requis'); return; }
    setSaving(true); setError('');
    try {
      const body = {
        ...form,
        annee:    form.annee    ? parseInt(form.annee, 10)   : null,
        visible:  form.visible,
        images:   JSON.stringify(form.images),
        articles: JSON.stringify(form.articles),
      };
      const url    = isEditing ? `${API_BASE_URL}/collections/${collection.id}` : `${API_BASE_URL}/collections`;
      const method = isEditing ? 'PUT' : 'POST';
      const res    = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(body) });
      const data   = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erreur serveur');
      onSaved(data);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}/>
      <div className="relative bg-white rounded-[18px] shadow-[0_20px_60px_-10px_rgba(0,0,0,.30)] w-full max-w-2xl my-8">

        {/* Header */}
        <div className="flex items-center justify-between px-7 py-5 border-b border-[#F1F4F9]">
          <div>
            <h3 className="text-lg font-semibold text-[#1A1D27]">
              {isEditing ? 'Modifier la collection' : 'Nouvelle collection'}
            </h3>
            <p className="text-sm text-[#6B7594] mt-0.5">
              {isEditing ? collection.nom : 'Créer une nouvelle collection'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 text-[#A0A9C4] hover:text-[#1A1D27] hover:bg-[#F8F9FC] rounded-lg transition-colors">
            <FiX size={18}/>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-7 py-6 space-y-5">
          {error && (
            <div className="flex items-center gap-2.5 px-4 py-3 bg-red-50 border border-red-100 rounded-xl text-red-700 text-base">
              <FiAlertCircle size={16} className="flex-shrink-0"/>{error}
            </div>
          )}

          {/* Nom + Catégorie */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Nom <span className="text-red-500">*</span></label>
              <input type="text" value={form.nom} onChange={e => set('nom', e.target.value)}
                className={inputCls} placeholder="Ex: Collection Été 2024" required/>
            </div>
            <div>
              <label className={labelCls}>Catégorie</label>
              <input type="text" value={form.categorie} onChange={e => set('categorie', e.target.value)}
                className={inputCls} placeholder="Ex: Été, Hiver, Automne…"/>
            </div>
          </div>

          {/* Slogan */}
          <div>
            <label className={labelCls}>Slogan</label>
            <input type="text" value={form.slogan} onChange={e => set('slogan', e.target.value)}
              className={inputCls} placeholder="Une phrase accrocheuse…"/>
          </div>

          {/* Description */}
          <div>
            <label className={labelCls}>Description</label>
            <textarea rows={3} value={form.description} onChange={e => set('description', e.target.value)}
              className={inputCls} placeholder="Décrivez cette collection…"/>
          </div>

          {/* Année + Date lancement + Couleur + Visible */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className={labelCls}>Année</label>
              <input type="number" min="2000" max="2100" value={form.annee}
                onChange={e => set('annee', e.target.value)} className={inputCls}/>
            </div>
            <div>
              <label className={labelCls}>Date lancement</label>
              <input type="date" value={form.date_lancement} onChange={e => set('date_lancement', e.target.value)}
                className={inputCls}/>
            </div>
            <div>
              <label className={labelCls}>Couleur principale</label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.couleur_principale}
                  onChange={e => set('couleur_principale', e.target.value)}
                  className="w-12 h-12 rounded-lg border border-[#E5E9F2] cursor-pointer p-1 bg-white"/>
                <input type="text" value={form.couleur_principale}
                  onChange={e => set('couleur_principale', e.target.value)}
                  className="flex-1 px-3 py-3 text-base font-mono text-[#1A1D27] bg-[#F8F9FC] border border-[#E5E9F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"/>
              </div>
            </div>
            <div>
              <label className={labelCls}>Visibilité</label>
              <button type="button" onClick={() => set('visible', !form.visible)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border text-base font-medium transition-colors
                  ${form.visible ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-gray-50 border-gray-200 text-gray-500'}`}>
                <span>{form.visible ? 'Visible' : 'Masquée'}</span>
                {form.visible ? <FiToggleRight size={20} className="text-emerald-500"/> : <FiToggleLeft size={20}/>}
              </button>
            </div>
          </div>

          {/* Images */}
          <div>
            <label className={labelCls}>Images de la collection</label>
            <div className="space-y-3">
              {form.images.map((img, idx) => (
                <div key={idx} className="flex items-start gap-3 bg-[#F8F9FC] rounded-xl border border-[#E5E9F2] p-4">
                  {/* Miniature */}
                  <div className="w-20 h-20 rounded-lg overflow-hidden bg-white border border-[#E5E9F2] flex-shrink-0">
                    <img src={img.url || img.file ? (img.url || `/assets/images/CoverImage/${img.file}`) : ''} alt=""
                      className="w-full h-full object-cover"
                      onError={e => { e.target.style.display='none'; }}/>
                  </div>
                  {/* Texte */}
                  <div className="flex-1 min-w-0">
                    <label className="block text-sm text-[#6B7594] mb-1">Légende</label>
                    <input type="text" value={img.text || ''} onChange={e => updateImageText(idx, e.target.value)}
                      className={inputCls} placeholder="Texte associé à cette image…"/>
                  </div>
                  {/* Supprimer */}
                  <button type="button" onClick={() => removeImage(idx)}
                    className="p-2.5 text-red-400 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors flex-shrink-0 mt-6">
                    <FiTrash2 size={16}/>
                  </button>
                </div>
              ))}

              {/* Zone upload */}
              <label className={`flex flex-col items-center justify-center w-full h-28 border-2 border-dashed rounded-xl cursor-pointer transition-colors
                ${imgLoading ? 'border-indigo-300 bg-indigo-50/30' : 'border-[#E5E9F2] bg-[#F8F9FC] hover:border-indigo-300 hover:bg-indigo-50/30'}`}>
                {imgLoading
                  ? <><div className="w-6 h-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin mb-2"/><span className="text-sm text-indigo-600">Upload en cours…</span></>
                  : <><FiImage size={24} className="text-[#A0A9C4] mb-2"/><span className="text-base font-medium text-indigo-600">Ajouter une image</span><span className="text-sm text-[#A0A9C4]">JPG, PNG, WebP (max 10 Mo)</span></>
                }
                <input type="file" className="sr-only" accept="image/*" onChange={handleImageUpload} disabled={imgLoading}/>
              </label>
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
              {saving
                ? <><svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>Enregistrement…</>
                : <><FiSave size={16}/>{isEditing ? 'Enregistrer' : 'Créer la collection'}</>
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────
   PAGE PRINCIPALE
───────────────────────────────────────── */
const AdminCollections = () => {
  const [collections, setCollections] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState('');
  const [status,      setStatus]      = useState({ type: '', message: '' });
  const [modal,       setModal]       = useState(null);  // null | {} (new) | {id,...} (edit)
  const [deleteId,    setDeleteId]    = useState(null);
  const [deleting,    setDeleting]    = useState(false);
  const [refreshKey,  setRefreshKey]  = useState(0);

  /* ── Chargement ── */
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API_BASE_URL}/collections`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setCollections(await res.json());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  /* ── Toggle visibilité rapide ── */
  const toggleVisible = async (col) => {
    try {
      const res = await fetch(`${API_BASE_URL}/collections/${col.id}`, {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({
          ...col,
          visible:  !col.visible,
          images:   JSON.stringify(col.images   || []),
          articles: JSON.stringify(col.articles || []),
        }),
      });
      if (!res.ok) throw new Error('Erreur');
      const updated = await res.json();
      setCollections(prev => prev.map(c => c.id === updated.id ? updated : c));
      setStatus({ type: 'success', message: `"${updated.nom}" ${updated.visible ? 'rendue visible' : 'masquée'}` });
      setTimeout(() => setStatus({ type: '', message: '' }), 3000);
    } catch {
      setStatus({ type: 'error', message: 'Impossible de modifier la visibilité' });
    }
  };

  /* ── Suppression ── */
  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/collections/${deleteId}`, {
        method: 'DELETE', headers: authHeaders(),
      });
      if (!res.ok) throw new Error('Erreur suppression');
      setCollections(prev => prev.filter(c => c.id !== deleteId));
      setDeleteId(null);
      setStatus({ type: 'success', message: 'Collection supprimée' });
      setTimeout(() => setStatus({ type: '', message: '' }), 3000);
    } catch (e) {
      setError(e.message);
    } finally {
      setDeleting(false);
    }
  };

  /* ── Callback après sauvegarde ── */
  const handleSaved = (saved) => {
    setCollections(prev => {
      const idx = prev.findIndex(c => c.id === saved.id);
      if (idx >= 0) { const next = [...prev]; next[idx] = saved; return next; }
      return [...prev, saved];
    });
    setStatus({ type: 'success', message: `Collection "${saved.nom}" enregistrée` });
    setTimeout(() => setStatus({ type: '', message: '' }), 4000);
  };

  const formatDate = (d) => {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  return (
    <div className="space-y-6">

      {/* ── Toolbar ── */}
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex-1 text-sm text-[#A0A9C4]">
          {collections.length} collection{collections.length > 1 ? 's' : ''} ·{' '}
          {collections.filter(c => c.visible).length} visible{collections.filter(c => c.visible).length > 1 ? 's' : ''}
        </p>
        <button onClick={() => setRefreshKey(k => k + 1)}
          className="flex items-center gap-2 px-4 py-3 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:text-[#1A1D27] hover:border-[#D0D7E6] transition-colors">
          <FiRefreshCw size={16} className={loading ? 'animate-spin' : ''}/>
          <span className="hidden sm:inline">Actualiser</span>
        </button>
        <button onClick={() => setModal({})}
          className="flex items-center gap-2 px-5 py-3 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-[0_2px_8px_rgba(99,102,241,0.3)] transition-all">
          <FiPlus size={18}/>
          Nouvelle collection
        </button>
      </div>

      {/* ── Statut ── */}
      {(status.message || error) && (
        <div className={`flex items-center gap-3 px-5 py-4 rounded-xl border text-base font-medium
          ${error || status.type === 'error'
            ? 'bg-red-50 border-red-100 text-red-700'
            : 'bg-emerald-50 border-emerald-100 text-emerald-700'
          }`}>
          {error || status.type === 'error' ? <FiAlertCircle size={18}/> : <FiCheck size={18}/>}
          {error || status.message}
        </div>
      )}

      {/* ── Contenu ── */}
      {loading ? (
        <div className="flex justify-center items-center min-h-[300px]">
          <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"/>
        </div>
      ) : collections.length === 0 ? (
        <div className="bg-white rounded-[14px] border border-[#E5E9F2] flex flex-col items-center justify-center py-20 gap-4 text-[#A0A9C4]">
          <FiTag size={32}/>
          <p className="text-lg font-medium">Aucune collection</p>
          <button onClick={() => setModal({})}
            className="flex items-center gap-2 px-5 py-3 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-all">
            <FiPlus size={16}/>Créer la première collection
          </button>
        </div>
      ) : (
        /* ── Grille de cards ── */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {collections.map(col => (
            <div key={col.id}
              className={`bg-white rounded-[14px] border shadow-[0_1px_3px_0_rgba(0,0,0,.06)] overflow-hidden flex flex-col transition-shadow hover:shadow-[0_4px_12px_0_rgba(0,0,0,.08)]
                ${col.visible ? 'border-[#E5E9F2]' : 'border-[#E5E9F2] opacity-70'}`}>

              {/* Bande couleur + image */}
              <div className="relative h-36 overflow-hidden bg-[#F8F9FC]"
                style={{ backgroundColor: col.couleur_principale || '#F8F9FC' }}>
                {col.images?.[0]?.url && (
                  <img src={col.images[0].url} alt={col.nom}
                    className="w-full h-full object-cover opacity-80"/>
                )}
                {/* Badge visible */}
                <div className="absolute top-3 right-3">
                  <VisibleBadge visible={col.visible}/>
                </div>
                {/* Couleur principale dot */}
                {col.couleur_principale && (
                  <div className="absolute bottom-3 left-3 flex items-center gap-1.5 px-2.5 py-1 bg-black/30 backdrop-blur-sm rounded-full">
                    <div className="w-3 h-3 rounded-full border border-white/50" style={{ backgroundColor: col.couleur_principale }}/>
                    <span className="text-xs text-white font-mono">{col.couleur_principale}</span>
                  </div>
                )}
              </div>

              {/* Corps */}
              <div className="p-5 flex-1 flex flex-col gap-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-lg font-semibold text-[#1A1D27] leading-tight">{col.nom}</h3>
                    {col.categorie && (
                      <span className="flex-shrink-0 px-2.5 py-1 bg-indigo-50 text-indigo-700 text-sm font-medium rounded-full border border-indigo-100">
                        {col.categorie}
                      </span>
                    )}
                  </div>
                  {col.slogan && (
                    <p className="text-sm text-[#6B7594] mt-1 italic">"{col.slogan}"</p>
                  )}
                </div>

                {col.description && (
                  <p className="text-sm text-[#6B7594] leading-relaxed line-clamp-2">{col.description}</p>
                )}

                {/* Meta */}
                <div className="flex flex-wrap gap-3 text-sm text-[#A0A9C4] mt-auto">
                  {col.annee && <span>Année {col.annee}</span>}
                  {col.date_lancement && <span>Lancée le {formatDate(col.date_lancement)}</span>}
                  <span>{(col.images || []).length} image{(col.images || []).length > 1 ? 's' : ''}</span>
                  <span>{(col.articles || []).length} article{(col.articles || []).length > 1 ? 's' : ''}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 px-5 py-3 border-t border-[#F1F4F9] bg-[#F8F9FC]">
                {/* Toggle visible */}
                <button onClick={() => toggleVisible(col)} title={col.visible ? 'Masquer' : 'Rendre visible'}
                  className={`p-2.5 rounded-lg transition-colors ${col.visible ? 'text-emerald-500 hover:bg-emerald-50' : 'text-[#A0A9C4] hover:bg-[#F1F4F9]'}`}>
                  {col.visible ? <FiEye size={16}/> : <FiEyeOff size={16}/>}
                </button>
                {/* Modifier */}
                <button onClick={() => setModal(col)} title="Modifier"
                  className="p-2.5 text-indigo-500 hover:bg-indigo-50 hover:text-indigo-700 rounded-lg transition-colors">
                  <FiEdit2 size={16}/>
                </button>
                {/* Supprimer */}
                <button onClick={() => setDeleteId(col.id)} title="Supprimer"
                  className="p-2.5 text-red-400 hover:bg-red-50 hover:text-red-600 rounded-lg transition-colors ml-auto">
                  <FiTrash2 size={16}/>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Modal création / édition ── */}
      {modal !== null && (
        <CollectionModal
          collection={modal?.id ? modal : null}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}

      {/* ── Confirmation suppression ── */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setDeleteId(null)}/>
          <div className="relative bg-white rounded-[18px] shadow-[0_20px_60px_-10px_rgba(0,0,0,.30)] w-full max-w-sm p-7">
            <div className="w-12 h-12 rounded-full bg-red-50 border border-red-100 flex items-center justify-center mx-auto mb-4">
              <FiTrash2 size={20} className="text-red-500"/>
            </div>
            <h3 className="text-lg font-semibold text-[#1A1D27] text-center mb-2">Supprimer cette collection ?</h3>
            <p className="text-base text-[#6B7594] text-center mb-6">
              Les articles liés ne seront pas supprimés, mais ils perdront le lien avec cette collection.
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
                  : <><FiTrash2 size={15}/>Supprimer</>
                }
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCollections;
