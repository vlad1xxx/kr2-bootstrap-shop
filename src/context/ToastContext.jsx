import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

/* Уведомления: notify({ title, text, variant, action }) из любого компонента.
   Стек тостов в правом нижнем углу, закрываются сами через 4,5 секунды. */

const ToastContext = createContext(null);

const ICONS = {
  success: 'bi-check-lg',
  info: 'bi-info-lg',
  warning: 'bi-exclamation-lg',
  danger: 'bi-x-lg',
  heart: 'bi-heart-fill',
  cart: 'bi-bag-check-fill',
};
const BADGES = { success: 'success', info: 'primary', warning: 'warning', danger: 'danger', heart: 'danger', cart: 'success' };

let nextId = 1;

function Toast({ toast, onClose }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLeaving(true), toast.duration);
    return () => clearTimeout(timer);
  }, [toast.duration]);

  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(() => onClose(toast.id), 250);
    return () => clearTimeout(timer);
  }, [leaving, onClose, toast.id]);

  const variant = toast.variant || 'success';
  return (
    <div className={`toast show border-0 shadow zc-toast${leaving ? ' is-leaving' : ''}`} role="status" aria-atomic="true">
      <div className="toast-header">
        <span className={`badge text-bg-${BADGES[variant]} rounded-pill me-2`}>
          <i className={`bi ${ICONS[variant]}`} aria-hidden="true" />
        </span>
        <strong className="me-auto">{toast.title}</strong>
        <small className="text-body-secondary">сейчас</small>
        <button type="button" className="btn-close" aria-label="Закрыть уведомление" onClick={() => setLeaving(true)} />
      </div>
      {(toast.text || toast.action) && (
        <div className="toast-body">
          {toast.text}
          {toast.action && (
            <div className="mt-2">
              <button type="button" className="btn btn-sm btn-primary" onClick={() => { toast.action.onClick(); setLeaving(true); }}>
                {toast.action.label}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const close = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const notify = useCallback((toast) => {
    const item = { duration: 4500, ...toast, id: nextId++ };
    setToasts((list) => [...list.slice(-3), item]); // на экране не больше четырёх
  }, []);

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-container position-fixed bottom-0 end-0 p-3 zc-toasts" aria-live="polite">
        {toasts.map((t) => <Toast key={t.id} toast={t} onClose={close} />)}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
