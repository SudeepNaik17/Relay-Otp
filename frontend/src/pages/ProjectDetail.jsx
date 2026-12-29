import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { apiKeysApi, projectsApi } from '../api/client';
import OneTimeSecretModal from '../components/OneTimeSecretModal';
import { getEntityId, useDashboard } from '../context/DashboardContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatDateTime } from '../utils/format';

export default function ProjectDetail() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const {
    projects,
    projectsLoading,
    refreshProjects,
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
  const [deletingKeyId, setDeletingKeyId] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [updatingProject, setUpdatingProject] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);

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
      toast.success('API key generated', 'Copy and store it securely — shown only once.');
    } catch (err) {
      toast.error(err, 'Could not generate API key');
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (keyDoc) => {
    const keyId = getEntityId(keyDoc);
    const confirmed = window.confirm(
      `Revoke API key "${keyDoc.name}" (${keyDoc.prefix})? Requests using it will immediately receive 401 Unauthorized.`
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

  const handleDeleteKey = async (keyDoc) => {
    const keyId = getEntityId(keyDoc);
    const confirmed = window.confirm(
      `Permanently delete API key "${keyDoc.name}" (${keyDoc.prefix})? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingKeyId(keyId);
    try {
      await apiKeysApi.remove(projectId, keyId);
      await loadKeys({ silent: true });
      toast.success('API key deleted', `${keyDoc.name} was permanently removed.`);
    } catch (err) {
      toast.error(err, 'Failed to delete API key');
    } finally {
      setDeletingKeyId('');
    }
  };

  const handleUpdateProject = async (e) => {
    e.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed) return;
    setUpdatingProject(true);
    try {
      const data = await projectsApi.update(projectId, trimmed);
      await refreshProjects({ silent: true });
      setEditOpen(false);
      toast.success('Project updated', data?.project?.name || trimmed);
    } catch (err) {
      toast.error(err, 'Failed to update project');
    } finally {
      setUpdatingProject(false);
    }
  };

  const handleDeleteProject = async () => {
    const confirmed = window.confirm(
      `Delete project "${project?.name}"? All API keys inside this project will be permanently deleted.`
    );
    if (!confirmed) return;
    setDeletingProject(true);
    try {
      await projectsApi.remove(projectId);
      setSelectedProjectId('');
      await refreshProjects({ silent: true });
      toast.success('Project deleted', `${project?.name} was removed.`);
      navigate('/projects', { replace: true });
    } catch (err) {
      toast.error(err, 'Failed to delete project');
    } finally {
      setDeletingProject(false);
    }
  };

  if (!projectsLoading && projects.length > 0 && !project) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#71717A] hover:text-[#111111]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Projects</span>
        </Link>
        <div className="rounded-lg border border-[#E5E5E5] bg-white p-12 text-center">
          <p className="text-sm font-semibold text-[#111111]">Project not found</p>
          <p className="mt-1 text-xs text-[#71717A]">
            This project may have been deleted or belongs to another account.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E5E5E5] pb-5">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#71717A] transition hover:text-[#111111]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to projects</span>
        </Link>

        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111111]">
                {project?.name || 'Loading...'}
              </h1>
              <span className="rounded border border-teal-200 bg-teal-50 px-2 py-0.5 font-mono text-[10.5px] font-medium uppercase text-[#0F766E]">
                {project?.environment || 'live'}
              </span>
            </div>
            <p className="mt-1 font-mono text-xs text-[#71717A]">
              {project?.slug || projectId}
              {project?.createdAt ? ` · Created ${formatDate(project.createdAt)}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditName(project?.name || '');
                setEditOpen(true);
              }}
              disabled={!project}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E5E5] bg-white px-3 text-xs font-medium text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#111111] disabled:opacity-50"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={handleDeleteProject}
              disabled={!project || deletingProject}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E5E5] bg-white px-3 text-xs font-medium text-red-700 transition hover:border-red-200 hover:bg-red-50 disabled:opacity-50"
            >
              {deletingProject ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              <span>Delete</span>
            </button>

            <button
              type="button"
              onClick={() => {
                refreshDevices({ silent: true });
                loadKeys({ silent: false });
              }}
              disabled={loading}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E5E5] bg-white px-3 text-xs font-medium text-[#52525B] transition hover:bg-[#F4F4F5] disabled:opacity-50"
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
                  ? 'Connect an Android relay device first'
                  : 'Generate a new API key'
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#18181B] px-3.5 text-xs font-medium text-white transition hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create API key</span>
            </button>
          </div>
        </div>
      </div>

      {!anyDeviceOnline && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-amber-500 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">
                Connect an Android relay device before generating an API key
              </p>
              <p className="mt-0.5 text-amber-800/90">
                Key creation is gated until at least one paired phone is online via WebSocket.
              </p>
            </div>
          </div>
          <Link
            to="/devices"
            className="font-semibold text-amber-900 underline underline-offset-2 hover:text-black"
          >
            Go to Devices →
          </Link>
        </div>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#111111]">API keys</h2>
          <span className="font-mono text-xs tabular-nums text-[#71717A]">
            {keys.filter((k) => k.isActive).length} active
          </span>
        </div>

        {error ? (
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
            <p className="text-sm font-semibold text-[#111111]">No API keys yet</p>
            <p className="mt-1 text-xs text-[#71717A]">
              Generate an <code>rly_live_</code> key here once an Android relay is online.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[#E5E5E5] bg-white">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead className="border-b border-[#E5E5E5] bg-[#FAFAFA] text-xs font-medium text-[#71717A]">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Prefix</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Last used</th>
                  <th className="px-5 py-3">Revoked</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E5]">
                {keys.map((keyDoc) => {
                  const keyId = getEntityId(keyDoc);
                  const active = Boolean(keyDoc.isActive);
                  return (
                    <tr key={keyId} className="transition hover:bg-[#FAFAFA]">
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
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {active && (
                            <button
                              type="button"
                              disabled={revokingId === keyId}
                              onClick={() => handleRevoke(keyDoc)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1 text-xs font-medium text-amber-800 transition hover:border-amber-200 hover:bg-amber-50 disabled:opacity-50"
                              title="Disable key without deleting its audit record"
                            >
                              {revokingId === keyId ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Ban className="h-3 w-3" />
                              )}
                              <span>Revoke</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={deletingKeyId === keyId}
                            onClick={() => handleDeleteKey(keyDoc)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1 text-xs font-medium text-red-700 transition hover:border-red-200 hover:bg-red-50 disabled:opacity-50"
                            title="Permanently delete API key"
                          >
                            {deletingKeyId === keyId ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Trash2 className="h-3 w-3" />
                            )}
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => !creating && setCreateOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#E5E5E5] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight text-[#111111]">
                Create API key
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-md p-1 text-[#71717A] hover:bg-[#F4F4F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#71717A]">
              Scoped to <strong className="text-[#111111]">{project?.name}</strong>. Shown only once
              after creation.
            </p>

            <form onSubmit={handleGenerate} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="detail-api-key-name"
                  className="mb-1.5 block text-xs font-medium text-[#111111]"
                >
                  Key name
                </label>
                <input
                  id="detail-api-key-name"
                  type="text"
                  autoFocus
                  required
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder="e.g. Production Backend"
                  className="h-10 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#111111] placeholder-[#A1A1AA] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  disabled={creating}
                  className="h-9 rounded-md border border-[#E5E5E5] bg-white px-4 text-xs font-medium text-[#52525B] hover:bg-[#F4F4F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#18181B] px-4 text-xs font-medium text-white hover:bg-[#27272A] disabled:opacity-60"
                >
                  {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Create key</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => !updatingProject && setEditOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#E5E5E5] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight text-[#111111]">
                Edit project
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-md p-1 text-[#71717A] hover:bg-[#F4F4F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#71717A]">
              Rename this project. Its slug updates automatically.
            </p>

            <form onSubmit={handleUpdateProject} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="edit-project-name"
                  className="mb-1.5 block text-xs font-medium text-[#111111]"
                >
                  Project name
                </label>
                <input
                  id="edit-project-name"
                  type="text"
                  autoFocus
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#111111] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  disabled={updatingProject}
                  className="h-9 rounded-md border border-[#E5E5E5] bg-white px-4 text-xs font-medium text-[#52525B] hover:bg-[#F4F4F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingProject || !editName.trim()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#18181B] px-4 text-xs font-medium text-white hover:bg-[#27272A] disabled:opacity-60"
                >
                  {updatingProject && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Save changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <OneTimeSecretModal
        open={Boolean(secretData?.secret)}
        onClose={() => setSecretData(null)}
        title="API key created"
        label={secretData?.project ? `Project: ${secretData.project}` : undefined}
        secret={secretData?.secret}
        warning="Store this key now. For security reasons it will never be shown again."
        extraMeta={[
          { key: 'Name', value: secretData?.name || '—' },
          { key: 'Prefix', value: secretData?.prefix || '—' },
          { key: 'Header', value: 'x-api-key' },
        ]}
      />
    </div>
  );
}
