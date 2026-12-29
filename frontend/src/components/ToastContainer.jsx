import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useToast } from '../context/ToastContext';

const STYLES = {
  success: {
    bar: 'bg-[#0F766E]',
    icon: CheckCircle2,
    iconColor: 'text-[#0F766E]',
  },
  error: {
    bar: 'bg-red-600',
    icon: XCircle,
    iconColor: 'text-red-600',
  },
  warning: {
    bar: 'bg-amber-600',
    icon: AlertTriangle,
    iconColor: 'text-amber-600',
  },
  info: {
    bar: 'bg-[#18181B]',
    icon: Info,
    iconColor: 'text-[#18181B]',
  },
};

export default function ToastContainer() {
  const { toasts, dismiss } = useToast();

  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[100] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const cfg = STYLES[toast.type] || STYLES.info;
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className="animate-toast-in relative flex items-start gap-3 overflow-hidden rounded-lg border border-[#E4E4E7] bg-white p-3.5 pl-4 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.18)]"
          >
            <span className={`absolute inset-y-0 left-0 w-1 ${cfg.bar}`} aria-hidden="true" />
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cfg.iconColor}`} />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#111111]">{toast.title}</p>
              {toast.message && (
                <p className="mt-0.5 break-words text-xs leading-relaxed text-[#52525B]">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="rounded p-1 text-[#71717A] transition hover:bg-[#F4F4F5] hover:text-[#111111]"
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
