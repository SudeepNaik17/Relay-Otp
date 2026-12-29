import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  Loader2,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import { projectsApi } from '../api/client';
import { getEntityId, useDashboard } from '../context/DashboardContext';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/format';

export default function Projects() {
  const {
    projects,
    projectsLoading,
    projectsError,
    refreshProjects,
    selectedProjectId,
    setSelectedProjectId,
  } = useDashboard();
  const toast = useToast();
  const navigate = useNavigate();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [creating, setCreating] = useState(false);
  const [lastCreatedSlug, setLastCreatedSlug] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setCreating(true);
    try {
      const data = await projectsApi.create(trimmed);
      const created = data?.project;
      const slug = created?.slug || '';
      setLastCreatedSlug(slug);
      setName('');
      setModalOpen(false);
      await refreshProjects({ silent: true });
      if (created) {
        setSelectedProjectId(getEntityId(created));
      }
      toast.success('Project created', slug ? `Slug: ${slug}` : 'Project created successfully.');
    } catch (err) {
      toast.error(err, 'Could not create project');
    } finally {
      setCreating(false);
    }
  };

  const handleOpenProject = (project) => {
    const id = getEntityId(project);
    setSelectedProjectId(id);
    navigate(`/projects/${id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">Projects</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100">Projects</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Create projects to organize your applications. Open a project to manage its API keys.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refreshProjects({ silent: false })}
            disabled={projectsLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${projectsLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            <span>Create Project</span>
          </button>
        </div>
      </div>

      {lastCreatedSlug && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            <span>
              Project created with auto-generated slug:{' '}
              <code className="rounded bg-zinc-950 px-1.5 py-0.5 font-mono text-emerald-300">
                {lastCreatedSlug}
              </code>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLastCreatedSlug('')}
            className="text-emerald-300/80 hover:text-emerald-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {projectsError && (
        <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-200">
          {projectsError}
        </div>
      )}

      {projectsLoading && projects.length === 0 ? (
        <div className="flex items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/40 py-16 text-sm text-zinc-400">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-400" />
          <span>Loading projects...</span>
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-zinc-500">
            <FolderKanban className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-sm font-semibold text-zinc-200">No active projects yet</h3>
          <p className="mt-1 max-w-sm text-xs text-zinc-500">
            Create your first project. API keys are managed separately inside each project&apos;s
            detail view.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            <span>Create Project</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const id = getEntityId(project);
            const isSelected = id === selectedProjectId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleOpenProject(project)}
                className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition ${
                  isSelected
                    ? 'border-emerald-500/45 bg-emerald-500/[0.06] ring-1 ring-emerald-500/20'
                    : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-emerald-400">
                      <FolderKanban className="h-4 w-4" />
                    </div>
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-300">
                      {project.environment || 'live'}
                    </span>
                  </div>

                  <h3 className="mt-4 truncate text-base font-semibold text-zinc-100">
                    {project.name}
                  </h3>
                  <p className="mt-1 truncate font-mono text-xs text-zinc-400">{project.slug}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-zinc-800/80 pt-3 text-xs">
                  <span className="text-zinc-500">Created {formatDate(project.createdAt)}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-400 transition group-hover:translate-x-0.5">
                    <span>Open</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Create Project Modal (Strictly Project-Only — No Device or API Key) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => !creating && setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-zinc-700/80 bg-zinc-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-zinc-100">Create Project</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Creates a standalone live project with an auto-generated slug. You can generate API
              keys inside the project afterwards.
            </p>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="project-name"
                  className="mb-1.5 block text-xs font-medium text-zinc-300"
                >
                  Project Name
                </label>
                <input
                  id="project-name"
                  type="text"
                  autoFocus
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Acme Auth Production"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder-zinc-500 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/40"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={creating}
                  className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || !name.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
                >
                  {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Create Project</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
