import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const STYLE_MAP = {
  success: {
    wrap: 'border-emerald-500/35 bg-zinc-900/95 text-emerald-100',
    icon: CheckCircle2,
    iconColor: 'text-emerald-400',
  },
  error: {
    wrap: 'border-rose-500/40 bg-zinc-900/95 text-rose-100',
    icon: XCircle,
    iconColor: 'text-rose-400',
  },
  warning: {
    wrap: 'border-amber-500/40 bg-zinc-900/95 text-amber-100',
    icon: AlertTriangle,
    iconColor: 'text-amber-400',
  },
  info: {
    wrap: 'border-sky-500/35 bg-zinc-900/95 text-sky-100',
    icon: Info,
    iconColor: 'text-sky-400',
  },
};

export default function ToastContainer() {
  const { toasts, dismiss } = useToast();

  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[100] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const cfg = STYLE_MAP[toast.type] || STYLE_MAP.info;
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={`animate-toast-in flex items-start gap-3 rounded-xl border p-3.5 shadow-2xl shadow-black/60 backdrop-blur-md ${cfg.wrap}`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cfg.iconColor}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.message && (
                <p className="mt-0.5 break-words text-xs text-zinc-300">{toast.message}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="rounded-md p-1 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
