import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Loader2,
  Plus,
  RefreshCw,
  Smartphone,
  Wifi,
  X,
} from 'lucide-react';
import { devicesApi, getWebSocketEndpoint } from '../api/client';
import OneTimeSecretModal from '../components/OneTimeSecretModal';
import { getEntityId, useDashboard } from '../context/DashboardContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatRelativeTime } from '../utils/format';

export default function Devices() {
  const { devices, devicesLoading, devicesError, refreshDevices } = useDashboard();
  const toast = useToast();

  const [pairOpen, setPairOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [pairing, setPairing] = useState(false);
  const [togglingId, setTogglingId] = useState('');
  const [secretData, setSecretData] = useState(null);
  const [wsCopied, setWsCopied] = useState(false);

  const wsUrl = getWebSocketEndpoint();

  // Auto-poll GET /api/devices every 5 seconds while on this page
  useEffect(() => {
    refreshDevices({ silent: false });
    const interval = setInterval(() => {
      refreshDevices({ silent: true });
    }, 5_000);
    return () => clearInterval(interval);
  }, [refreshDevices]);

  const handlePair = async (e) => {
    e.preventDefault();
    const deviceLabel = label.trim() || 'Android Relay';
    setPairing(true);
    try {
      const data = await devicesApi.pair(deviceLabel);
      setPairOpen(false);
      setLabel('');
      setSecretData({
        label: data?.device?.label || deviceLabel,
        prefix: data?.device?.prefix,
        secret: data?.deviceKey,
      });
      await refreshDevices({ silent: true });
      toast.success('Device paired', 'Copy your one-time device key now.');
    } catch (err) {
      toast.error(err, 'Failed to pair device');
    } finally {
      setPairing(false);
    }
  };

  const handleToggleActive = async (device) => {
    const id = getEntityId(device);
    const nextState = !device.isActive;
    setTogglingId(id);
    try {
      await devicesApi.setActive(id, nextState);
      await refreshDevices({ silent: true });
      toast.success(
        nextState ? 'Device enabled' : 'Device disabled',
        `${device.label} is now ${nextState ? 'active' : 'disabled'}.`
      );
    } catch (err) {
      toast.error(err, 'Failed to update device');
    } finally {
      setTogglingId('');
    }
  };

  const handleCopyWs = async () => {
    try {
      await navigator.clipboard.writeText(wsUrl);
      setWsCopied(true);
      setTimeout(() => setWsCopied(false), 1800);
    } catch {
      setWsCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
            Android Relay
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100">
            Devices (Android Relay)
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Pair Android phones and monitor live WebSocket connectivity (auto-refreshes every 5s).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refreshDevices({ silent: false })}
            disabled={devicesLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${devicesLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setPairOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            <span>Pair New Device</span>
          </button>
        </div>
      </div>

      {/* APK Download & Connection Gate Card */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
              <Wifi className="h-3.5 w-3.5" />
              <span>Connection Gate &amp; Pairing</span>
            </div>
            <h2 className="text-base font-semibold text-zinc-100">
              Connect your Android Relay APK
            </h2>
            <ol className="space-y-1.5 text-xs leading-relaxed text-zinc-400">
              <li>1. Click <strong className="text-zinc-200">Pair New Device</strong> to generate a one-time <code className="text-zinc-200">rly_dev_...</code> key.</li>
              <li>2. Install the Relay-Otp Android APK on a phone with an active SIM card.</li>
              <li>3. Paste the device key into the app and connect to the WebSocket endpoint below.</li>
              <li>4. Once the phone connects, its status turns <span className="text-emerald-400">Online</span> within 5 seconds and unlocks API key generation.</li>
            </ol>
          </div>

          <a
            href="#relay-apk-download"
            onClick={(e) => {
              e.preventDefault();
              toast.info(
                'APK download placeholder',
                'Host your signed Relay-Otp Android APK and link this button to its URL.'
              );
            }}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
          >
            <Download className="h-4 w-4" />
            <span>Download Android Relay APK</span>
          </a>
        </div>

        <div className="mt-4">
          <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
            WebSocket Relay Endpoint
          </span>
          <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950 p-2 pl-3.5">
            <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-sky-300">
              {wsUrl}
            </code>
            <button
              type="button"
              onClick={handleCopyWs}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
            >
              {wsCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{wsCopied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      </section>

      {devicesError && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-200">
          {devicesError}
        </div>
      )}

      {/* Devices List */}
      {devicesLoading && devices.length === 0 ? (
        <div className="flex items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/40 py-16 text-sm text-zinc-400">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-400" />
          <span>Loading devices...</span>
        </div>
      ) : devices.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-zinc-500">
            <Smartphone className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-zinc-200">No devices paired yet</h3>
          <p className="mt-1 max-w-sm text-xs text-zinc-500">
            Pair your first Android phone to start relaying SMS OTP messages through your SIM.
          </p>
          <button
            type="button"
            onClick={() => setPairOpen(true)}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            <span>Pair New Device</span>
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/50">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/70 text-xs uppercase tracking-wider text-zinc-500">
                <th className="px-5 py-3 font-medium">Device Label</th>
                <th className="px-5 py-3 font-medium">Prefix</th>
                <th className="px-5 py-3 font-medium">Connection</th>
                <th className="px-5 py-3 font-medium">Last Seen</th>
                <th className="px-5 py-3 text-right font-medium">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80">
              {devices.map((device) => {
                const id = getEntityId(device);
                const busy = togglingId === id;
                return (
                  <tr key={id} className="hover:bg-zinc-900/60">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-300">
                          <Smartphone className="h-4 w-4" />
                        </div>
                        <span className="font-medium text-zinc-100">{device.label}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <code className="rounded bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-300">
                        {device.prefix || 'rly_dev_...'}
                      </code>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium ${
                          device.isOnline
                            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                            : 'border-zinc-700 bg-zinc-900 text-zinc-400'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            device.isOnline ? 'bg-emerald-400 pulse-online' : 'bg-zinc-500'
                          }`}
                        />
                        {device.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </td>
                    <td
                      className="px-5 py-4 text-xs text-zinc-400"
                      title={formatDateTime(device.lastSeenAt)}
                    >
                      {formatRelativeTime(device.lastSeenAt)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(device.isActive)}
                        disabled={busy}
                        onClick={() => handleToggleActive(device)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full border transition ${
                          device.isActive
                            ? 'border-emerald-500/60 bg-emerald-500'
                            : 'border-zinc-700 bg-zinc-800'
                        } ${busy ? 'opacity-60' : ''}`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-zinc-950 shadow transition ${
                            device.isActive ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pair New Device Modal */}
      {pairOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => !pairing && setPairOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-zinc-700/80 bg-zinc-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-zinc-100">Pair New Android Device</h2>
              <button
                type="button"
                onClick={() => setPairOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Give this relay phone a recognizable label. A one-time <code>rly_dev_...</code> key
              will be generated immediately.
            </p>

            <form onSubmit={handlePair} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="device-label"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Device Label
                </label>
                <input
                  id="device-label"
                  type="text"
                  autoFocus
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. Pixel 7 Office SIM"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/40"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPairOpen(false)}
                  disabled={pairing}
                  className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pairing}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
                >
                  {pairing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Pair Device</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* One-time Device Key Secret Modal */}
      <OneTimeSecretModal
        open={Boolean(secretData?.secret)}
        onClose={() => setSecretData(null)}
        title="Device Paired Successfully"
        label={secretData?.label ? `Device: ${secretData.label}` : undefined}
        secret={secretData?.secret}
        warning="This device key is only shown once. Paste it into your Android Relay app."
        extraMeta={[
          { key: 'Key Prefix', value: secretData?.prefix || '—' },
          { key: 'WebSocket URL', value: wsUrl },
        ]}
      />
    </div>
  );
}
