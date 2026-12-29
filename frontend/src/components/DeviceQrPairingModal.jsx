import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Loader2,
  X,
} from 'lucide-react';
import { buildDeviceQrPayload, getWebSocketUrl } from '../api/client';

export default function DeviceQrPairingModal({
  open,
  onClose,
  deviceId,
  deviceLabel,
  prefix,
  deviceKey,
  isConnected = false,
}) {
  const navigate = useNavigate();
  const qrWrapRef = useRef(null);
  const [wsUrlInput, setWsUrlInput] = useState(getWebSocketUrl);
  const [showManual, setShowManual] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedPayload, setCopiedPayload] = useState(false);

  useEffect(() => {
    if (open) {
      setWsUrlInput(getWebSocketUrl());
    } else {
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

  const trimmedWsUrl = wsUrlInput.trim() || getWebSocketUrl();
  const isLocalhost = /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(trimmedWsUrl);

  const qrPayload = useMemo(
    () => (deviceKey ? buildDeviceQrPayload(deviceKey, trimmedWsUrl) : ''),
    [deviceKey, trimmedWsUrl]
  );

  if (!open || (!deviceKey && !isConnected)) return null;

  const copyText = async (value, setter) => {
    try {
      await navigator.clipboard.writeText(value);
      setter(true);
      setTimeout(() => setter(false), 1800);
    } catch {
      setter(false);
    }
  };

  const handleDownloadPng = () => {
    const canvas = qrWrapRef.current?.querySelector('canvas');
    if (!canvas) return;

    const padded = document.createElement('canvas');
    const pad = 28;
    padded.width = canvas.width + pad * 2;
    padded.height = canvas.height + pad * 2;
    const ctx = padded.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, padded.width, padded.height);
    ctx.drawImage(canvas, pad, pad);

    const slug = (deviceLabel || 'relay-device')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const link = document.createElement('a');
    link.download = `relay-otp-${slug || 'device'}-qr.png`;
    link.href = padded.toDataURL('image/png');
    link.click();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-pairing-title"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-xl border border-[#E4E4E7] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="qr-pairing-title"
              className="text-lg font-semibold tracking-tight text-[#111111]"
            >
              {isConnected ? 'Device connected' : 'Pair Android device'}
            </h2>
            <p className="mt-0.5 text-xs text-[#71717A]">
              {isConnected ? (
                <>
                  <span className="font-medium text-[#111111]">
                    {deviceLabel || 'Android Relay'}
                  </span>{' '}
                  is online and ready to send SMS.
                </>
              ) : (
                <>
                  Scan with the Relay-Otp app for{' '}
                  <span className="font-medium text-[#111111]">
                    {deviceLabel || 'Android Relay'}
                  </span>
                  .
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#71717A] transition hover:bg-[#F4F4F5] hover:text-[#111111]"
            aria-label="Close pairing dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isConnected ? (
          <div className="mt-6 space-y-5">
            <div className="flex flex-col items-center rounded-lg border border-teal-200 bg-teal-50/60 px-5 py-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0F766E] text-white">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="mt-4 text-base font-semibold text-[#111111]">Connected</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#52525B]">
                WebSocket session authenticated for{' '}
                <span className="font-medium text-[#111111]">{deviceLabel}</span>
                {deviceId ? (
                  <>
                    {' '}
                    (<code className="font-mono text-[11px]">{String(deviceId).slice(-6)}</code>)
                  </>
                ) : null}
                . QR pairing closed automatically.
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/projects');
                }}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-[#E4E4E7] bg-white px-4 text-xs font-medium text-[#111111] transition hover:bg-[#F4F4F5]"
              >
                <span>Go to Projects</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/otp-tester');
                }}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[#18181B] px-4 text-xs font-medium text-white transition hover:bg-[#27272A]"
              >
                <span>Open OTP Tester</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <>
            {isLocalhost && (
              <div className="mt-4 flex items-start gap-2.5 border-l-2 border-amber-500 bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  A physical phone cannot reach <code>localhost</code>. Enter your LAN IP or{' '}
                  <code>wss://</code> server URL below to update the QR live.
                </span>
              </div>
            )}

            <div className="mt-4">
              <label
                htmlFor="qr-ws-url"
                className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#71717A]"
              >
                Relay WebSocket URL
              </label>
              <input
                id="qr-ws-url"
                type="text"
                value={wsUrlInput}
                onChange={(e) => setWsUrlInput(e.target.value)}
                placeholder="wss://relay-otp.onrender.com/ws/sms-device"
                className="h-9 w-full rounded-md border border-[#E4E4E7] bg-white px-3 font-mono text-xs text-[#111111] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>

            <div className="mt-4 flex flex-col items-center rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-5">
              <div ref={qrWrapRef} className="rounded-lg border border-[#E4E4E7] bg-white p-3">
                <QRCodeCanvas
                  value={qrPayload}
                  size={196}
                  level="M"
                  includeMargin={false}
                  bgColor="#FFFFFF"
                  fgColor="#111111"
                />
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-[11.5px] text-[#71717A]">
                <Loader2 className="h-3 w-3 animate-spin text-[#0F766E]" />
                <span>Waiting for phone to connect...</span>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#111111] transition hover:bg-[#F4F4F5]"
                >
                  <Download className="h-3.5 w-3.5 text-[#52525B]" />
                  <span>Download QR PNG</span>
                </button>
                <a
                  href="/downloads/relay-otp.apk"
                  download="relay-otp.apk"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-medium text-[#0F766E] transition hover:bg-[#F4F4F5]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download APK</span>
                </a>
              </div>
            </div>

            <div className="mt-4 border-t border-[#E4E4E7] pt-3">
              <button
                type="button"
                onClick={() => setShowManual((prev) => !prev)}
                className="flex w-full items-center justify-between py-1 text-xs font-medium text-[#52525B] transition hover:text-[#111111]"
              >
                <span>Advanced / manual key</span>
                {showManual ? (
                  <ChevronUp className="h-4 w-4 text-[#71717A]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#71717A]" />
                )}
              </button>

              {showManual && (
                <div className="mt-3 space-y-3">
                  <div>
                    <span className="mb-1 block text-[11px] font-medium text-[#71717A]">
                      Device key ({prefix || 'rly_dev_...'}) — shown only once
                    </span>
                    <div className="flex items-center gap-2 rounded-lg border border-[#1E232A] bg-[#0B0D10] p-1.5 pl-3">
                      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-teal-300 select-all">
                        {deviceKey}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyText(deviceKey, setCopiedKey)}
                        className="inline-flex shrink-0 items-center gap-1 rounded bg-white px-2 py-1 text-[11px] font-medium text-[#111111] hover:bg-zinc-200"
                      >
                        {copiedKey ? (
                          <Check className="h-3 w-3 text-[#0F766E]" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-[#71717A]">
                        Payload JSON (v1)
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText(qrPayload, setCopiedPayload)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F766E] hover:underline"
                      >
                        {copiedPayload ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>{copiedPayload ? 'Copied' : 'Copy JSON'}</span>
                      </button>
                    </div>
                    <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-[#1E232A] bg-[#0B0D10] p-2.5 font-mono text-[10.5px] leading-relaxed text-zinc-300">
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
                className="rounded-md bg-[#18181B] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#27272A]"
              >
                Done
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
