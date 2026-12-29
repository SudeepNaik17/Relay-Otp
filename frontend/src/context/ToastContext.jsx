import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { STATUS_ERROR_HINTS } from '../api/client';

const ToastContext = createContext(null);

let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    ({ type = 'info', title, message, status, duration = 4500 }) => {
      const id = nextId++;
      const resolvedMessage = message || (status ? STATUS_ERROR_HINTS[status] : '') || '';
      setToasts((prev) => [...prev.slice(-4), { id, type, title, message: resolvedMessage, status }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
      return id;
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      toasts,
      dismiss,
      push,
      success: (title, message) => push({ type: 'success', title, message }),
      warning: (title, message, status) => push({ type: 'warning', title, message, status }),
      info: (title, message) => push({ type: 'info', title, message }),
      error: (errOrMessage, fallbackTitle = 'Request failed') => {
        if (typeof errOrMessage === 'string') {
          return push({ type: 'error', title: fallbackTitle, message: errOrMessage, duration: 6000 });
        }
        const status = errOrMessage?.status;
        const label = status ? `${fallbackTitle} (${status})` : fallbackTitle;
        const msg = errOrMessage?.message || STATUS_ERROR_HINTS[status] || 'Something went wrong.';
        return push({ type: 'error', title: label, message: msg, status, duration: 6500 });
      },
    }),
    [toasts, dismiss, push]
  );

  return <ToastContext.Provider value={api}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
