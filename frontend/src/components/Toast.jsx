import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ToastCtx = createContext(null);

/** Global toast provider — wrap the app once, then call useToast() anywhere. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);

  const push = useCallback((message, type = 'success') => {
    const id = ++counter.current;
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3800);
  }, []);

  const dismiss = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  return (
    <ToastCtx.Provider value={push}>
      {children}
      {/* Floating stack — top-right on desktop, bottom-centre on mobile */}
      <div className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex flex-col gap-2 sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-20 sm:w-80">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="alert"
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur animate-in slide-in-from-right-4 fade-in duration-300 ${
              t.type === 'error'
                ? 'border-rose-500/40 bg-rose-950/90 text-rose-200'
                : t.type === 'info'
                ? 'border-sky-500/40 bg-sky-950/90 text-sky-200'
                : 'border-emerald-500/40 bg-emerald-950/90 text-emerald-200'
            }`}
          >
            <span className="mt-0.5 shrink-0 text-base">
              {t.type === 'error' ? '✕' : t.type === 'info' ? 'ℹ' : '✓'}
            </span>
            <span className="flex-1">{t.message}</span>
            <button
              className="shrink-0 opacity-50 hover:opacity-100 transition"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss"
            >✕</button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
};
