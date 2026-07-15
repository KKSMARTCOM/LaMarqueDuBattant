/**
 * AdminToast.js — Notification toast globale pour l'interface admin
 * Écoute l'événement custom `admin:toast` dispatché depuis ChangesCartModal.
 *
 * Usage depuis n'importe quel composant :
 *   window.dispatchEvent(new CustomEvent('admin:toast', {
 *     detail: { type: 'success' | 'error' | 'info', message: '...' }
 *   }));
 */
import React, { useState, useEffect, useCallback } from 'react';
import { FiCheckCircle, FiAlertCircle, FiInfo, FiX } from 'react-icons/fi';

const DURATION = 4500; // ms avant disparition auto

const VARIANTS = {
  success: {
    wrapper: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    icon:    <FiCheckCircle size={20} className="text-emerald-500 flex-shrink-0" />,
  },
  error: {
    wrapper: 'bg-red-50 border-red-200 text-red-800',
    icon:    <FiAlertCircle size={20} className="text-red-500 flex-shrink-0" />,
  },
  info: {
    wrapper: 'bg-indigo-50 border-indigo-200 text-indigo-800',
    icon:    <FiInfo size={20} className="text-indigo-500 flex-shrink-0" />,
  },
};

const AdminToast = () => {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  useEffect(() => {
    const handler = (e) => {
      const { type = 'success', message = '' } = e.detail || {};
      const id = Date.now() + Math.random();
      setToasts(prev => [...prev, { id, type, message }]);
      setTimeout(() => dismiss(id), DURATION);
    };

    window.addEventListener('admin:toast', handler);
    return () => window.removeEventListener('admin:toast', handler);
  }, [dismiss]);

  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none"
      aria-live="polite"
    >
      {toasts.map(toast => {
        const v = VARIANTS[toast.type] || VARIANTS.info;
        return (
          <div
            key={toast.id}
            className={`
              pointer-events-auto flex items-center gap-3
              px-5 py-4 rounded-[14px] border shadow-[0_8px_24px_rgba(0,0,0,.12)]
              text-base font-medium max-w-sm w-full
              animate-slide-left
              ${v.wrapper}
            `}
          >
            {v.icon}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              onClick={() => dismiss(toast.id)}
              className="ml-2 p-1 opacity-60 hover:opacity-100 transition-opacity rounded"
              aria-label="Fermer"
            >
              <FiX size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default AdminToast;
