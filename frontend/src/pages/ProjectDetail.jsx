import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  FolderKanban,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { apiKeysApi } from '../api/client';
import OneTimeSecretModal from '../components/OneTimeSecretModal';
import { getEntityId, useDashboard } from '../context/DashboardContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatDateTime } from '../utils/format';

export default function ProjectDetail() {
  const { projectId } = useParams();
  const {
    projects,
    projectsLoading,
    setSelectedProjectId,
    anyDeviceOnline,
    refreshDevices,
  } = useDashboard();
  const toast = useToast();

  const project = projects.find((p) => getEntityId(p) === projectId) || null;

  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [creating, setCreating] = useState(false);

  const [secretData, setSecretData] = useState(null);
  const [revokingId, setRevokingId] = useState('');

  useEffect(() => {
    if (projectId && project) {
      setSelectedProjectId(projectId);
    }
  }, [projectId, project, setSelectedProjectId]);

  const loadKeys = useCallback(
    async ({ silent = false } = {}) => {
      if (!projectId) return;
      if (!silent) setLoading(true);
      setError('');
      try {
        const data = await apiKeysApi.list(projectId);
        setKeys(Array.isArray(data?.apiKeys) ? data.apiKeys : []);
      } catch (err) {
        setError(err.message);
        if (!silent) toast.error(err, 'Failed to load API keys');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [projectId, toast]
  );

  useEffect(() => {
    refreshDevices({ silent: true });
    loadKeys({ silent: false });
  }, [loadKeys, refreshDevices]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!projectId) return;

    setCreating(true);
    try {
      const name = keyName.trim() || 'default';
      const data = await apiKeysApi.create(projectId, name);
      setCreateOpen(false);
      setKeyName('');
      setSecretData({
        name: data?.name || name,
        prefix: data?.prefix,
        secret: data?.apiKey,
        project: project?.name,
      });
      await loadKeys({ silent: true });
      toast.success('API key generated', 'Copy and save your key immediately.');
    } catch (err) {
      toast.error(err, 'Could not generate API key');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (keyDoc) => {
    const keyId = getEntityId(keyDoc);
    const confirmed = window.confirm(
      `Revoke API key "${keyDoc.name}" (${keyDoc.prefix})? Any app using this key will immediately receive 401 Unauthorized.`
    );
    if (!confirmed) return;

    setRevokingId(keyId);
    try {
      await apiKeysApi.revoke(projectId, keyId);
      await loadKeys({ silent: true });
      toast.success('API key revoked', `${keyDoc.name} is now inactive.`);
    } catch (err) {
      toast.error(err, 'Failed to revoke API key');
    } finally {
      setRevokingId('');
    }
  };

  if (!projectsLoading && projects.length > 0 && !project) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Projects</span>
        </Link>
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center">
          <p className="text-base font-semibold text-zinc-200">Project not found</p>
          <p className="mt-1 text-xs text-zinc-500">
            This project may have been removed or belongs to another account.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Projects</span>
        </Link>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-400">
              <FolderKanban className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-zinc-100">
                  {project?.name || 'Loading project...'}
                </h1>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-300">
                  {project?.environment || 'live'}
                </span>
              </div>
              <p className="mt-1 font-mono text-xs text-zinc-400">
                {project?.slug || projectId}
                {project?.createdAt ? ` · Created ${formatDate(project.createdAt)}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                refreshDevices({ silent: true });
                loadKeys({ silent: false });
              }}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              disabled={!anyDeviceOnline}
              title={
                !anyDeviceOnline
                  ? 'Connect an Android SMS relay device first'
                  : 'Generate a new API key for this project'
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-4 w-4" />
              <span>Generate API Key</span>
            </button>
          </div>
        </div>
      </div>

      {/* Online Device Gate Warning */}
      {!anyDeviceOnline && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <p className="font-semibold">
                Connect an Android SMS relay device before generating an API key
              </p>
              <p className="text-xs text-amber-200/80">
                Key generation is locked until at least one paired relay phone is online via
                WebSocket.
              </p>
            </div>
          </div>
          <Link
            to="/devices"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
          >
            <span>Go to Devices</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Project API Keys Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">Project API Keys</h2>
            <p className="text-xs text-zinc-400">
              Create and revoke <code>rly_live_...</code> keys scoped exclusively to this project.
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-500">
            {keys.filter((k) => k.isActive).length} active
          </span>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        ) : loading && keys.length === 0 ? (
          <div className="flex items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/40 py-16 text-sm text-zinc-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-400" />
            <span>Loading API keys...</span>
          </div>
        ) : keys.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-zinc-500">
              <KeyRound className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-zinc-200">
              No API keys in {project?.name || 'this project'}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-zinc-500">
              Generate a live API key here once an Android relay device is online.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/50">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-950/70 text-xs uppercase tracking-wider text-zinc-500">
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Prefix</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Last Used</th>
                  <th className="px-5 py-3 font-medium">Revoked At</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {keys.map((keyDoc) => {
                  const keyId = getEntityId(keyDoc);
                  const active = Boolean(keyDoc.isActive);
                  return (
                    <tr key={keyId} className="hover:bg-zinc-900/60">
                      <td className="px-5 py-4 font-medium text-zinc-100">{keyDoc.name}</td>
                      <td className="px-5 py-4">
                        <code className="rounded bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-300">
                          {keyDoc.prefix}...
                        </code>
                      </td>
                      <td className="px-5 py-4">
                        {active ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-300">
                            Revoked
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs text-zinc-400">
                        {formatDateTime(keyDoc.lastUsedAt)}
                      </td>
                      <td className="px-5 py-4 text-xs text-zinc-400">
                        {keyDoc.revokedAt ? formatDateTime(keyDoc.revokedAt) : '—'}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {active ? (
                          <button
                            type="button"
                            disabled={revokingId === keyId}
                            onClick={() => handleRevoke(keyDoc)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-60"
                          >
                            {revokingId === keyId ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="h-3.5 w-3.5" />
                            )}
                            <span>Revoke</span>
                          </button>
                        ) : (
                          <span className="text-xs text-zinc-600">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Generate API Key Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => !creating && setCreateOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-zinc-700/80 bg-zinc-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-zinc-100">Generate API Key</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Scoped to <strong className="text-zinc-200">{project?.name}</strong>. The raw key
              will be shown only once.
            </p>

            <form onSubmit={handleGenerate} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="detail-api-key-name"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Key Name
                </label>
                <input
                  id="detail-api-key-name"
                  type="text"
                  autoFocus
                  required
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="e.g. Production Backend"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/40"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  disabled={creating}
                  className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
                >
                  {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Generate Key</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* One-time API Key Secret Modal */}
      <OneTimeSecretModal
        open={Boolean(secretData?.secret)}
        onClose={() => setSecretData(null)}
        title="API Key Generated"
        label={secretData?.project ? `Project: ${secretData.project}` : undefined}
        secret={secretData?.secret}
        warning="This API key will never be shown again. Store it securely in your server environment as x-api-key."
        extraMeta={[
          { key: 'Key Name', value: secretData?.name || '—' },
          { key: 'Prefix', value: secretData?.prefix || '—' },
          { key: 'Header', value: 'x-api-key' },
        ]}
      />
    </div>
  );
}
