import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Loader2,
  Plus,
  RefreshCw,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { devicesApi, getWebSocketEndpoint } from '../api/client';
import DeviceQrPairingModal from '../components/DeviceQrPairingModal';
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
  const [removingId, setRemovingId] = useState('');
  const [pairingResult, setPairingResult] = useState(null);
  const [wsCopied, setWsCopied] = useState(false);

  const wsUrl = getWebSocketEndpoint();
  const isLocalhostWs = /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(wsUrl);

  useEffect(() => {
    refreshDevices({ silent: false });
    const pollMs = pairingResult?.id ? 2_000 : 5_000;
    const interval = setInterval(() => {
      refreshDevices({ silent: true });
    }, pollMs);
    return () => clearInterval(interval);
  }, [refreshDevices, pairingResult?.id]);

  const pairedDeviceDoc = pairingResult?.id
    ? devices.find((d) => getEntityId(d) === pairingResult.id)
    : null;
  const isPairedConnected = Boolean(pairedDeviceDoc?.isOnline);

  const handlePair = async (e) => {
    e.preventDefault();
    const deviceLabel = label.trim() || 'Android Relay';
    setPairing(true);
    try {
      const data = await devicesApi.pair(deviceLabel);
      setPairOpen(false);
      setLabel('');
      setPairingResult({
        id: data?.device?.id || data?.device?._id || '',
        label: data?.device?.label || deviceLabel,
        prefix: data?.device?.prefix,
        deviceKey: data?.deviceKey,
      });
      await refreshDevices({ silent: true });
      toast.success('Device paired', 'Scan the QR code in the Relay-Otp app.');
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

  const handleRemoveDevice = async (device) => {
    const id = getEntityId(device);
    const ok = window.confirm(
      `Remove device "${device.label}" (${device.prefix})? Its WebSocket connection will be closed immediately.`
    );
    if (!ok) return;

    setRemovingId(id);
    try {
      await devicesApi.remove(id);
      await refreshDevices({ silent: true });
      toast.success('Device removed', `${device.label} was deleted.`);
    } catch (err) {
      toast.error(err, 'Failed to remove device');
    } finally {
      setRemovingId('');
    }
  };

  const handleCopyWs = async () => {
    try {
      await navigator.clipboard.writeText(wsUrl);
      setWsCopied(true);
      setTimeout(() => setWsCopied(false), 1600);
    } catch {
      setWsCopied(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E7] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111111]">Devices</h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Pair Android SIM relay phones over WebSockets. Status polls every 5 seconds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/downloads/relay-otp.apk"
            download="relay-otp.apk"
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-white px-3 text-xs font-medium text-[#111111] transition hover:bg-[#F4F4F5]"
          >
            <Download className="h-3.5 w-3.5 text-[#52525B]" />
            <span>Download APK</span>
          </a>

          <button
            type="button"
            onClick={() => refreshDevices({ silent: false })}
            disabled={devicesLoading}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-white px-3 text-xs font-medium text-[#52525B] transition hover:bg-[#F4F4F5] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${devicesLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setPairOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#18181B] px-3.5 text-xs font-medium text-white transition hover:bg-[#27272A]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Pair device</span>
          </button>
        </div>
      </div>

      {isLocalhostWs && (
        <div className="flex items-start gap-2.5 border-l-2 border-amber-500 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <strong>Why mobile scan won&apos;t connect yet:</strong> your default WebSocket URL uses{' '}
            <code>localhost</code>, which points to the phone itself instead of your PC. Set{' '}
            <code>VITE_WS_BASE_URL=ws://10.73.25.196:3000</code> in <code>frontend/.env</code> (or
            enter your LAN IP / tunnel URL inside the QR modal), and make sure Windows Firewall
            allows port <code>3000</code>.
          </div>
        </div>
      )}

      {/* Compact WebSocket Endpoint Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E4E4E7] bg-white px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
            WebSocket endpoint
          </p>
          <code className="mt-0.5 block overflow-x-auto whitespace-nowrap font-mono text-xs text-[#111111]">
            {wsUrl}
          </code>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href="/downloads/relay-otp.apk"
            download="relay-otp.apk"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F766E] transition hover:bg-[#F4F4F5]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>relay-otp.apk</span>
          </a>
          <button
            type="button"
            onClick={handleCopyWs}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-1.5 text-xs font-medium text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#111111]"
          >
            {wsCopied ? <Check className="h-3.5 w-3.5 text-[#0F766E]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{wsCopied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {devicesError && (
        <div className="border-l-2 border-red-600 bg-red-50 px-4 py-3 text-xs text-red-900">
          {devicesError}
        </div>
      )}

      {devicesLoading && devices.length === 0 ? (
        <div className="flex items-center justify-center rounded-lg border border-[#E4E4E7] bg-white py-16 text-xs text-[#71717A]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#0F766E]" />
          <span>Loading devices...</span>
        </div>
      ) : devices.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D4D4D8] bg-white px-6 py-16 text-center">
          <Smartphone className="mx-auto h-6 w-6 text-[#A1A1AA]" />
          <h3 className="mt-3 text-sm font-semibold text-[#111111]">No devices paired</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-[#71717A]">
            Pair an Android phone to generate a scannable QR code and connect over WebSockets.
          </p>
          <button
            type="button"
            onClick={() => setPairOpen(true)}
            className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-md bg-[#18181B] px-4 text-xs font-medium text-white hover:bg-[#27272A]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Pair device</span>
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E4E4E7] bg-white">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs font-medium text-[#71717A]">
              <tr>
                <th className="px-5 py-3">Label</th>
                <th className="px-5 py-3">Prefix</th>
                <th className="px-5 py-3">Connection</th>
                <th className="px-5 py-3">Last seen</th>
                <th className="px-5 py-3">Enabled</th>
                <th className="px-5 py-3 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E7]">
              {devices.map((device) => {
                const id = getEntityId(device);
                const busy = togglingId === id;
                const removing = removingId === id;
                return (
                  <tr key={id} className="transition hover:bg-[#FAFAFA]">
                    <td className="px-5 py-3.5 font-medium text-[#111111]">{device.label}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#52525B]">
                      {device.prefix || 'rly_dev_...'}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          device.isOnline ? 'text-[#0F766E]' : 'text-[#71717A]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            device.isOnline ? 'bg-[#0F766E]' : 'bg-[#D4D4D8]'
                          }`}
                        />
                        {device.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </td>
                    <td
                      className="px-5 py-3.5 text-xs tabular-nums text-[#71717A]"
                      title={formatDateTime(device.lastSeenAt)}
                    >
                      {formatRelativeTime(device.lastSeenAt)}
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(device.isActive)}
                        disabled={busy}
                        onClick={() => handleToggleActive(device)}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${
                          device.isActive ? 'bg-[#0F766E]' : 'bg-[#D4D4D8]'
                        } ${busy ? 'opacity-50' : ''}`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition ${
                            device.isActive ? 'translate-x-[18px]' : 'translate-x-[3px]'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        disabled={removing}
                        onClick={() => handleRemoveDevice(device)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-medium text-red-700 transition hover:border-red-200 hover:bg-red-50 disabled:opacity-50"
                        title="Remove device"
                      >
                        {removing ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                        <span>Remove</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pairOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => !pairing && setPairOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#E4E4E7] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight text-[#111111]">
                Pair Android device
              </h2>
              <button
                type="button"
                onClick={() => setPairOpen(false)}
                className="rounded-md p-1 text-[#71717A] hover:bg-[#F4F4F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#71717A]">
              Creates a standalone relay device and generates a scannable QR code.
            </p>

            <form onSubmit={handlePair} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="device-label"
                  className="mb-1.5 block text-xs font-medium text-[#111111]"
                >
                  Device label
                </label>
                <input
                  id="device-label"
                  type="text"
                  autoFocus
                  required
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. redmik50i"
                  className="h-10 w-full rounded-md border border-[#E4E4E7] bg-white px-3 text-sm text-[#111111] placeholder-[#A1A1AA] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPairOpen(false)}
                  disabled={pairing}
                  className="h-9 rounded-md border border-[#E4E4E7] bg-white px-4 text-xs font-medium text-[#52525B] hover:bg-[#F4F4F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={pairing}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#18181B] px-4 text-xs font-medium text-white hover:bg-[#27272A] disabled:opacity-60"
                >
                  {pairing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Generate QR</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <DeviceQrPairingModal
        open={Boolean(pairingResult?.deviceKey)}
        onClose={() => setPairingResult(null)}
        deviceId={pairingResult?.id}
        deviceLabel={pairingResult?.label}
        prefix={pairingResult?.prefix}
        deviceKey={pairingResult?.deviceKey}
        isConnected={isPairedConnected}
      />
    </div>
  );
}
