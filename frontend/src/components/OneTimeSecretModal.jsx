import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Copy, KeyRound, X } from 'lucide-react';

/**
 * Reusable one-time secret modal for newly generated:
 * - Android Relay device keys (`rly_dev_...`)
 * - Live Project API keys (`rly_live_...`)
 */
export default function OneTimeSecretModal({
  open,
  onClose,
  title,
  label,
  secret,
  warning,
  extraMeta = [],
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) setCopied(false);
  }, [open, secret]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !secret) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="secret-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-zinc-700/80 bg-zinc-900 p-6 shadow-2xl shadow-black/80">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 id="secret-modal-title" className="text-lg font-semibold text-zinc-100">
                {title || 'Save your secret key'}
              </h2>
              {label && <p className="text-xs text-zinc-400">{label}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            {warning ||
              'This secret key is only shown once and cannot be retrieved again. Copy and store it securely.'}
          </span>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-medium text-zinc-400">
            Raw Secret Key
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 p-2 pl-3.5">
            <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-emerald-300 select-all">
              {secret}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {extraMeta.length > 0 && (
          <div className="mt-4 space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
            {extraMeta.map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-3 text-xs">
                <span className="text-zinc-500">{row.key}</span>
                <span className="truncate font-mono text-zinc-300">{row.value}</span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:bg-zinc-700"
          >
            I have saved this key
          </button>
        </div>
      </div>
    </div>
  );
}
