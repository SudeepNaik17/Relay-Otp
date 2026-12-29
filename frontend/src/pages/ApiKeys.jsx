import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ExternalLink,
  KeyRound,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { apiKeysApi } from '../api/client';
import { getEntityId, useDashboard } from '../context/DashboardContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/format';

/**
 * Read-only API Keys switcher hub.
 * Key creation and revocation live exclusively inside `/projects/:projectId`.
 */
export default function ApiKeys() {
  const {
    projects,
    selectedProjectId,
    setSelectedProjectId,
    selectedProject,
  } = useDashboard();
  const toast = useToast();

  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadKeys = useCallback(
    async ({ silent = false } = {}) => {
      if (!selectedProjectId) {
        setKeys([]);
        return;
      }
      if (!silent) setLoading(true);
      setError('');
      try {
        const data = await apiKeysApi.list(selectedProjectId);
        setKeys(Array.isArray(data?.apiKeys) ? data.apiKeys : []);
      } catch (err) {
        setError(err.message);
        if (!silent) toast.error(err, 'Failed to load API keys');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [selectedProjectId, toast]
  );

  useEffect(() => {
    loadKeys({ silent: false });
  }, [loadKeys]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
            Read-Only Overview
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100">API Keys</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Browse keys across projects. Creating and revoking keys happens inside each project.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            aria-label="Select project"
            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-100 outline-none focus:border-emerald-500"
          >
            {projects.length === 0 ? (
              <option value="">No projects available</option>
            ) : (
              projects.map((p) => (
                <option key={getEntityId(p)} value={getEntityId(p)}>
                  {p.name} ({p.slug})
                </option>
              ))
            )}
          </select>

          <button
            type="button"
            onClick={() => loadKeys({ silent: false })}
            disabled={loading || !selectedProjectId}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {selectedProjectId && (
            <Link
              to={`/projects/${selectedProjectId}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              <span>Manage in Project</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {!selectedProjectId ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-14 text-center">
          <p className="text-sm font-medium text-zinc-300">No project selected</p>
          <p className="mt-1 text-xs text-zinc-500">
            Create a project first, then open it to generate API keys.
          </p>
          <Link
            to="/projects"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
          >
            <span>Open Projects</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : error ? (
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
            No API keys in {selectedProject?.name || 'this project'}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-zinc-500">
            Open the project page to generate your first live API key.
          </p>
          <Link
            to={`/projects/${selectedProjectId}`}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
          >
            <span>Manage in Project</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/50">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-800 bg-zinc-950/70 text-xs uppercase tracking-wider text-zinc-500">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Prefix</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Last Used</th>
                <th className="px-5 py-3 font-medium">Revoked At</th>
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
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
