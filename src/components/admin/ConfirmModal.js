/**
 * ConfirmModal.js — Boîte de confirmation React réutilisable (remplace window.confirm)
 *
 * Usage :
 *   <ConfirmModal
 *     isOpen={!!deleteTarget}
 *     title="Supprimer cet article ?"
 *     message="Cette action est irréversible."
 *     confirmLabel="Supprimer"
 *     confirmVariant="danger"   // "danger" | "primary"
 *     loading={deleting}
 *     onConfirm={handleDelete}
 *     onCancel={() => setDeleteTarget(null)}
 *   />
 */
import React from 'react';
import { FiAlertTriangle, FiTrash2, FiCheck } from 'react-icons/fi';

const ConfirmModal = ({
  isOpen,
  title       = 'Confirmer l\'action',
  message     = 'Voulez-vous vraiment effectuer cette action ?',
  confirmLabel = 'Confirmer',
  cancelLabel  = 'Annuler',
  confirmVariant = 'danger',   // 'danger' | 'primary'
  loading     = false,
  onConfirm,
  onCancel,
  icon,
}) => {
  if (!isOpen) return null;

  const isDanger = confirmVariant === 'danger';

  const IconComp = icon || (isDanger ? FiTrash2 : FiCheck);

  const btnCls = isDanger
    ? 'bg-red-500 hover:bg-red-600 shadow-[0_2px_8px_rgba(239,68,68,0.35)]'
    : 'bg-indigo-600 hover:bg-indigo-700 shadow-[0_2px_8px_rgba(99,102,241,0.35)]';

  const iconWrapCls = isDanger
    ? 'bg-red-50 border-red-100'
    : 'bg-indigo-50 border-indigo-100';

  const iconCls = isDanger ? 'text-red-500' : 'text-indigo-600';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={loading ? undefined : onCancel}
      />

      {/* Carte */}
      <div className="relative bg-white rounded-[18px] shadow-[0_20px_60px_-10px_rgba(0,0,0,.30)] w-full max-w-sm p-7 animate-scale-in">
        {/* Icône */}
        <div className={`w-14 h-14 rounded-full border-2 flex items-center justify-center mx-auto mb-5 ${iconWrapCls}`}>
          <IconComp size={24} className={iconCls} />
        </div>

        {/* Texte */}
        <h3 className="text-xl font-semibold text-[#1A1D27] text-center mb-2">{title}</h3>
        <p className="text-base text-[#6B7594] text-center leading-relaxed mb-7">{message}</p>

        {/* Boutons */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 px-4 py-3 text-base font-medium text-[#6B7594] bg-white border border-[#E5E9F2] rounded-xl hover:text-[#1A1D27] hover:border-[#D0D7E6] disabled:opacity-50 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-base font-semibold text-white rounded-xl disabled:opacity-50 transition-all ${btnCls}`}
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                </svg>
                Traitement…
              </>
            ) : (
              <>
                <IconComp size={16} />
                {confirmLabel}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
