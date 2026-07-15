/**
 * ChangesCartModal.js — Modale panier de modifications redesignée
 */
import React, { useState } from 'react';
import { FiX, FiTrash2, FiCheckCircle, FiChevronDown, FiChevronUp, FiAlertCircle, FiCheck, FiShoppingCart } from 'react-icons/fi';
import * as articleService from '../../services/articleService';
import * as eventService from '../../services/eventService';
import useChangesCart from '../../hooks/useChangesCart';

/* ── Badge type opération ── */
const TypeBadge = ({ type }) => {
  const cfg = {
    create: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-100', label: 'Créer' },
    update: { bg: 'bg-indigo-50 text-indigo-700 border-indigo-100', label: 'Modifier' },
    delete: { bg: 'bg-red-50 text-red-600 border-red-100', label: 'Supprimer' },
  };
  const c = cfg[type] || cfg.update;
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-sm font-semibold border ${c.bg}`}>
      {c.label}
    </span>
  );
};

/* ── Badge ressource ── */
const ResourceBadge = ({ resource }) => (
  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium border
    ${resource === 'event'
      ? 'bg-violet-50 text-violet-700 border-violet-100'
      : 'bg-amber-50 text-amber-700 border-amber-100'
    }`}>
    {resource === 'event' ? 'Événement' : 'Article'}
  </span>
);

const ChangesCartModal = () => {
  const { items, isOpen, closeModal, removeChange, clear } = useChangesCart();
  const [applying, setApplying] = useState(false);
  const [applyReport, setApplyReport] = useState(null);
  const [expanded, setExpanded] = useState({});

  const toggleExpanded = (id) => setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  const stats = {
    create: items.filter(i => i.type === 'create').length,
    update: items.filter(i => i.type === 'update').length,
    delete: items.filter(i => i.type === 'delete').length,
  };

  const applyAll = async () => {
    if (items.length === 0) return;
    setApplying(true);
    try {
      const changesByResource = items.reduce((acc, item) => {
        const resource = item.resource || 'article';
        if (!acc[resource]) acc[resource] = [];
        acc[resource].push(item);
        return acc;
      }, {});
      const allResults = [];
      for (const [resource, resourceItems] of Object.entries(changesByResource)) {
        const service = resource === 'event' ? eventService : articleService;
        const toApply = resourceItems.slice().reverse().map(it => ({
          type: it.type, payload: it.payload, targetId: it.targetId ?? it.payload?.id,
        }));
        const resp = await service.applyBatch(toApply);
        const batchResults = resp?.results || [];
        batchResults.forEach((r, idx) => {
          const originalItem = resourceItems.slice().reverse()[idx];
          allResults.push({ id: originalItem?.id ?? `${resource}-${idx}`, ok: !!r.success, msg: r.message || (r.success ? 'OK' : 'Erreur'), resource });
        });
      }
      setApplyReport(allResults);
      const allOk = allResults.every(r => r.ok);
      if (allOk) {
        clear();
        closeModal();
        // Toast succès visible via un event custom (écouté par un composant toast global)
        window.dispatchEvent(new CustomEvent('admin:toast', {
          detail: {
            type: 'success',
            message: `${allResults.length} modification${allResults.length > 1 ? 's' : ''} appliquée${allResults.length > 1 ? 's' : ''} avec succès`
          }
        }));
      }
    } catch (err) {
      console.error(err);
      setApplyReport([{ id: 'batch', ok: false, msg: err?.message || 'Erreur lors de l\'application', resource: 'global' }]);
    } finally {
      setApplying(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={closeModal}/>

      {/* Modal */}
      <div className="relative bg-white w-full max-w-2xl rounded-[18px] shadow-[0_20px_60px_-10px_rgba(0,0,0,.30)] overflow-hidden flex flex-col max-h-[90vh]">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#F1F4F9] flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
              <FiShoppingCart size={20} className="text-indigo-600"/>
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[#1A1D27]">Panier de modifications</h3>
              <p className="text-sm text-[#6B7594]">{items.length} modification{items.length>1?'s':''} en attente</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Compteurs */}
            {items.length > 0 && (
              <div className="hidden sm:flex items-center gap-2">
                {stats.create>0&&<span className="px-2.5 py-1 text-sm font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">+{stats.create}</span>}
                {stats.update>0&&<span className="px-2.5 py-1 text-sm font-semibold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">~{stats.update}</span>}
                {stats.delete>0&&<span className="px-2.5 py-1 text-sm font-semibold rounded-full bg-red-50 text-red-600 border border-red-100">-{stats.delete}</span>}
              </div>
            )}
            <button onClick={closeModal} className="p-2.5 text-[#A0A9C4] hover:text-[#1A1D27] hover:bg-[#F8F9FC] rounded-lg transition-colors" aria-label="Fermer">
              <FiX size={18}/>
            </button>
          </div>
        </div>

        {/* ── Liste des items ── */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-[#A0A9C4]">
              <FiShoppingCart size={36} className="mb-3"/>
              <p className="text-base font-medium">Aucune modification en attente</p>
              <p className="text-sm mt-1">Les changements apparaîtront ici avant application</p>
            </div>
          ) : (
            items.map(it => {
              const label = it.type==='create'
                ? `Créer : ${it.payload?.title||it.payload?.titre||'Sans titre'}${it.payload?.id?` (#${it.payload.id})`:''}`
                : it.type==='update'
                  ? `Modifier : #${it.targetId??it.payload?.id}`
                  : `Supprimer : #${it.targetId}`;
              const isExp = !!expanded[it.id];
              return (
                <div key={it.id} className="bg-[#F8F9FC] border border-[#E5E9F2] rounded-xl overflow-hidden">
                  <div className="flex items-start gap-3 p-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <TypeBadge type={it.type}/>
                        <ResourceBadge resource={it.resource||'article'}/>
                        <span className="text-base font-medium text-[#1A1D27] truncate">{label}</span>
                      </div>
                      <p className="text-sm text-[#A0A9C4]">
                        {new Date(it.createdAt).toLocaleString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button onClick={()=>toggleExpanded(it.id)}
                        className="p-2 text-[#6B7594] hover:text-[#1A1D27] hover:bg-white rounded-lg transition-colors" aria-label={isExp?'Réduire':'Développer'}>
                        {isExp?<FiChevronUp size={16}/>:<FiChevronDown size={16}/>}
                      </button>
                      <button onClick={()=>removeChange(it.id)}
                        className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" aria-label="Supprimer">
                        <FiTrash2 size={16}/>
                      </button>
                    </div>
                  </div>
                  {isExp && (
                    <div className="px-4 pb-4">
                      <pre className="text-sm bg-white border border-[#E5E9F2] rounded-lg p-4 overflow-auto max-h-48 text-[#6B7594]">
                        {JSON.stringify({targetId:it.targetId,payload:it.payload},null,2)}
                      </pre>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* ── Rapport d'application ── */}
        {applyReport && (
          <div className="px-5 pb-3 flex-shrink-0">
            <div className="bg-[#F8F9FC] border border-[#E5E9F2] rounded-xl p-4">
              <p className="text-base font-semibold text-[#1A1D27] mb-3">Résultat</p>
              <ul className="space-y-1.5 max-h-36 overflow-auto">
                {applyReport.map((r,idx)=>(
                  <li key={idx} className={`flex items-center gap-2 text-sm ${r.ok?'text-emerald-700':'text-red-600'}`}>
                    {r.ok?<FiCheck size={14}/>:<FiAlertCircle size={14}/>}
                    {r.msg}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-5 py-4 border-t border-[#F1F4F9] bg-white flex-shrink-0">
          <button onClick={clear} disabled={items.length===0||applying}
            className="flex items-center gap-2 px-4 py-2.5 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-lg hover:text-red-600 hover:border-red-200 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
            <FiTrash2 size={16}/>Vider le panier
          </button>
          <button onClick={applyAll} disabled={items.length===0||applying}
            className="flex items-center gap-2 px-6 py-2.5 text-base font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 shadow-[0_2px_8px_rgba(99,102,241,0.35)] disabled:opacity-40 disabled:cursor-not-allowed transition-all">
            {applying?(
              <><svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>Application…</>
            ):(
              <><FiCheckCircle size={16}/>Appliquer les modifications</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChangesCartModal;
