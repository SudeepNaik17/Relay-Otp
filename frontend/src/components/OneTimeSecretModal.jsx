import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Copy, X } from 'lucide-react';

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
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="secret-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#E5E5E5] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="secret-modal-title" className="text-lg font-semibold tracking-tight text-[#111111]">
              {title || 'Save your API key'}
            </h2>
            {label && <p className="mt-0.5 text-xs text-[#71717A]">{label}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#71717A] transition hover:bg-[#F4F4F5] hover:text-[#111111]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2.5 border-l-2 border-amber-500 bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>
            {warning ||
              'This secret is displayed only once and cannot be recovered later. Store it securely in your server environment.'}
          </span>
        </div>

        <div className="mt-4">
          <label className="mb-1.5 block text-xs font-medium text-[#52525B]">
            Secret value
          </label>
          <div className="flex items-center gap-2 rounded-lg border border-[#1E232A] bg-[#0B0D10] p-2 pl-3">
            <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-teal-300 select-all">
              {secret}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-xs font-medium text-[#111111] transition hover:bg-zinc-200"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[#0F766E]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {extraMeta.length > 0 && (
          <dl className="mt-4 divide-y divide-[#E5E5E5] rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] px-3.5">
            {extraMeta.map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-3 py-2 text-xs">
                <dt className="text-[#71717A]">{row.key}</dt>
                <dd className="truncate font-mono text-[#111111]">{row.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#18181B] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#27272A]"
          >
            Done, I&apos;ve saved it
          </button>
        </div>
      </div>
    </div>
  );
}
