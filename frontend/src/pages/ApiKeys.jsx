import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Loader2, RefreshCw } from 'lucide-react';
import { apiKeysApi } from '../api/client';
import { getEntityId, useDashboard } from '../context/DashboardContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/format';

export default function ApiKeys() {
  const { projects, selectedProjectId, setSelectedProjectId, selectedProject } = useDashboard();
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
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E5E5] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111111]">API keys</h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Read-only overview across projects. Create or revoke keys inside each project.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            aria-label="Filter by project"
            className="h-9 rounded-md border border-[#E5E5E5] bg-white px-3 text-xs font-medium text-[#111111] outline-none focus:border-[#0F766E]"
          >
            {projects.length === 0 ? (
              <option value="">No projects</option>
            ) : (
              projects.map((p) => (
                <option key={getEntityId(p)} value={getEntityId(p)}>
                  {p.name}
                </option>
              ))
            )}
          </select>

          <button
            type="button"
            onClick={() => loadKeys({ silent: false })}
            disabled={loading || !selectedProjectId}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E5E5] bg-white px-3 text-xs font-medium text-[#52525B] transition hover:bg-[#F4F4F5] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {selectedProjectId && (
            <Link
              to={`/projects/${selectedProjectId}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#18181B] px-3.5 text-xs font-medium text-white transition hover:bg-[#27272A]"
            >
              <span>Manage in project</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      {!selectedProjectId ? (
        <div className="rounded-lg border border-dashed border-[#D4D4D8] bg-white px-6 py-16 text-center">
          <p className="text-sm font-semibold text-[#111111]">No project selected</p>
          <p className="mt-1 text-xs text-[#71717A]">
            Create a project first, then open it to generate API keys.
          </p>
          <Link
            to="/projects"
            className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-md bg-[#18181B] px-4 text-xs font-medium text-white hover:bg-[#27272A]"
          >
            <span>Open projects</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : error ? (
        <div className="border-l-2 border-red-600 bg-red-50 px-4 py-3 text-xs text-red-900">
          {error}
        </div>
      ) : loading && keys.length === 0 ? (
        <div className="flex items-center justify-center rounded-lg border border-[#E5E5E5] bg-white py-16 text-xs text-[#71717A]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#0F766E]" />
          <span>Loading keys...</span>
        </div>
      ) : keys.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D4D4D8] bg-white px-6 py-14 text-center">
          <p className="text-sm font-semibold text-[#111111]">
            No keys in {selectedProject?.name || 'this project'}
          </p>
          <p className="mt-1 text-xs text-[#71717A]">
            Open the project page to create and revoke API keys.
          </p>
          <Link
            to={`/projects/${selectedProjectId}`}
            className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
          >
            <span>Manage in project</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E5E5E5] bg-white">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-xs font-medium text-[#71717A]">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Prefix</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Last used</th>
                <th className="px-5 py-3">Revoked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {keys.map((keyDoc) => {
                const active = Boolean(keyDoc.isActive);
                return (
                  <tr key={getEntityId(keyDoc)} className="transition hover:bg-[#FAFAFA]">
                    <td className="px-5 py-3.5 font-medium text-[#111111]">{keyDoc.name}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#52525B]">
                      {keyDoc.prefix}...
                    </td>
                    <td className="px-5 py-3.5">
                      {active ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#71717A]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#D4D4D8]" />
                          Revoked
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs tabular-nums text-[#71717A]">
                      {formatDateTime(keyDoc.lastUsedAt)}
                    </td>
                    <td className="px-5 py-3.5 text-xs tabular-nums text-[#71717A]">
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
