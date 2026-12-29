import { useEffect, useMemo, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  KeyRound,
  QrCode,
  Smartphone,
  X,
} from 'lucide-react';
import { buildDeviceQrPayload, getWebSocketUrl } from '../api/client';

export default function DeviceQrPairingModal({
  open,
  onClose,
  deviceLabel,
  prefix,
  deviceKey,
}) {
  const [showManual, setShowManual] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);

  useEffect(() => {
    if (!open) {
      setShowManual(false);
      setCopiedKey(false);
      setCopiedPayload(false);
    }
  }, [open, deviceKey]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const wsUrl = getWebSocketUrl();
  const qrPayload = useMemo(
    () => (deviceKey ? buildDeviceQrPayload(deviceKey) : ''),
    [deviceKey]
  );

  if (!open || !deviceKey) return null;

  const copyText = async (value, setter) => {
    try {
      await navigator.clipboard.writeText(value);
      setter(true);
      setTimeout(() => setter(false), 2000);
    } catch {
      setter(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-pairing-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-zinc-700/80 bg-zinc-900 p-6 shadow-2xl shadow-black/80">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-400">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 id="qr-pairing-title" className="text-lg font-semibold text-zinc-100">
                Scan to Pair Device
              </h2>
              <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                <Smartphone className="h-3.5 w-3.5" />
                <span>{deviceLabel || 'Android Relay'}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
            aria-label="Close pairing modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="rounded-xl bg-white p-3.5 shadow-lg">
            <QRCodeCanvas
              value={qrPayload}
              size={208}
              level="M"
              includeMargin={false}
              bgColor="#ffffff"
              fgColor="#09090b"
            />
          </div>
          <p className="mt-4 text-center text-xs leading-relaxed text-zinc-300">
            Open the <strong className="text-emerald-300">Relay-Otp Android App</strong> and scan
            this QR code to connect automatically.
          </p>
          <p className="mt-1.5 max-w-full truncate font-mono text-[11px] text-sky-300">
            {wsUrl}
          </p>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            This pairing key is only shown once. After closing this dialog, you will need to pair a
            new device to generate another key.
          </span>
        </div>

        <div className="mt-4">
          <button
            type="button"
            onClick={() => setShowManual((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-zinc-100"
          >
            <span className="inline-flex items-center gap-2">
              <KeyRound className="h-3.5 w-3.5 text-zinc-400" />
              <span>{showManual ? 'Hide manual key' : 'Show manual key'}</span>
            </span>
            {showManual ? (
              <ChevronUp className="h-4 w-4 text-zinc-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-zinc-400" />
            )}
          </button>

          {showManual && (
            <div className="mt-3 space-y-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3.5">
              <div>
                <span className="mb-1 block text-[11px] font-medium text-zinc-500">
                  Raw Device Key ({prefix || 'rly_dev_...'})
                </span>
                <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 pl-3">
                  <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-emerald-300 select-all">
                    {deviceKey}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(deviceKey, setCopiedKey)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-500 px-2.5 py-1 text-[11px] font-semibold text-zinc-950 transition hover:bg-emerald-400"
                  >
                    {copiedKey ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-zinc-500">
                    QR JSON Payload (v1)
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(qrPayload, setCopiedPayload)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-300 hover:text-sky-200"
                  >
                    {copiedPayload ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedPayload ? 'Copied JSON' : 'Copy JSON'}</span>
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900 p-2.5 font-mono text-[10px] leading-relaxed text-zinc-300">
                  {qrPayload}
                </pre>
              </div>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-100 transition hover:bg-zinc-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
