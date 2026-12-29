import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Loader2, Pencil, Plus, RefreshCw, Trash2, X } from 'lucide-react';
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
  const [editingProject, setEditingProject] = useState(null);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');

  const openCreateModal = () => {
    setEditingProject(null);
    setName('');
    setModalOpen(true);
  };

  const openEditModal = (e, project) => {
    e.stopPropagation();
    setEditingProject(project);
    setName(project.name || '');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    setSaving(true);
    try {
      if (editingProject) {
        const id = getEntityId(editingProject);
        const data = await projectsApi.update(id, trimmed);
        await refreshProjects({ silent: true });
        setModalOpen(false);
        setEditingProject(null);
        setName('');
        toast.success('Project updated', data?.project?.name || trimmed);
      } else {
        const data = await projectsApi.create(trimmed);
        const created = data?.project;
        setModalOpen(false);
        setName('');
        await refreshProjects({ silent: true });
        if (created) {
          setSelectedProjectId(getEntityId(created));
          toast.success('Project created', `Slug: ${created.slug}`);
        } else {
          toast.success('Project created');
        }
      }
    } catch (err) {
      toast.error(err, editingProject ? 'Could not update project' : 'Could not create project');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (e, project) => {
    e.stopPropagation();
    const id = getEntityId(project);
    const ok = window.confirm(
      `Delete project "${project.name}"? All API keys scoped to this project will also be permanently deleted.`
    );
    if (!ok) return;

    setDeletingId(id);
    try {
      await projectsApi.remove(id);
      if (selectedProjectId === id) {
        setSelectedProjectId('');
      }
      await refreshProjects({ silent: true });
      toast.success('Project deleted', `${project.name} and its keys were removed.`);
    } catch (err) {
      toast.error(err, 'Failed to delete project');
    } finally {
      setDeletingId('');
    }
  };

  const openProject = (project) => {
    const id = getEntityId(project);
    setSelectedProjectId(id);
    navigate(`/projects/${id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E7] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111111]">Projects</h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Create, rename, or delete projects. Open a project to manage its API keys.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refreshProjects({ silent: false })}
            disabled={projectsLoading}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-white px-3 text-xs font-medium text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#111111] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${projectsLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#18181B] px-3.5 text-xs font-medium text-white transition hover:bg-[#27272A]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New project</span>
          </button>
        </div>
      </div>

      {projectsError && (
        <div className="border-l-2 border-red-600 bg-red-50 px-4 py-3 text-xs text-red-900">
          {projectsError}
        </div>
      )}

      {projectsLoading && projects.length === 0 ? (
        <div className="flex items-center justify-center rounded-lg border border-[#E4E4E7] bg-white py-16 text-xs text-[#71717A]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#0F766E]" />
          <span>Loading projects...</span>
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D4D4D8] bg-white px-6 py-16 text-center">
          <h3 className="text-sm font-semibold text-[#111111]">No projects yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-xs text-[#71717A]">
            Create a project to organize your app. API keys are created inside each project page.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-md bg-[#18181B] px-4 text-xs font-medium text-white transition hover:bg-[#27272A]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create project</span>
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#E4E4E7] bg-white">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs font-medium text-[#71717A]">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Slug</th>
                <th className="px-5 py-3">Environment</th>
                <th className="px-5 py-3">Created</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E4E7]">
              {projects.map((project) => {
                const id = getEntityId(project);
                const busy = deletingId === id;
                return (
                  <tr
                    key={id}
                    onClick={() => openProject(project)}
                    className="cursor-pointer transition hover:bg-[#FAFAFA]"
                  >
                    <td className="px-5 py-3.5 font-medium text-[#111111]">{project.name}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#52525B]">{project.slug}</td>
                    <td className="px-5 py-3.5">
                      <span className="rounded border border-teal-200 bg-teal-50 px-2 py-0.5 font-mono text-[10.5px] font-medium uppercase text-[#0F766E]">
                        {project.environment || 'live'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs tabular-nums text-[#71717A]">
                      {formatDate(project.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => openEditModal(e, project)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-medium text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#111111]"
                          title="Rename project"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={(e) => handleDelete(e, project)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E4E4E7] bg-white px-2.5 py-1 text-xs font-medium text-red-700 transition hover:border-red-200 hover:bg-red-50 disabled:opacity-50"
                          title="Delete project"
                        >
                          {busy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Trash2 className="h-3 w-3" />
                          )}
                          <span>Delete</span>
                        </button>
                        <span className="ml-1 inline-flex items-center gap-1 text-xs font-medium text-[#0F766E]">
                          <span>Open</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          onClick={() => !saving && setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#E4E4E7] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight text-[#111111]">
                {editingProject ? 'Edit project' : 'Create project'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#71717A]">
              {editingProject
                ? 'Rename the project. Its slug will be updated automatically.'
                : 'Only creates the project with an auto-generated slug. API keys are managed inside the project view.'}
            </p>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="project-name"
                  className="mb-1.5 block text-xs font-medium text-[#111111]"
                >
                  Project name
                </label>
                <input
                  id="project-name"
                  type="text"
                  autoFocus
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Acme Auth Production"
                  className="h-10 w-full rounded-md border border-[#E4E4E7] bg-white px-3 text-sm text-[#111111] placeholder-[#A1A1AA] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="h-9 rounded-md border border-[#E4E4E7] bg-white px-4 text-xs font-medium text-[#52525B] hover:bg-[#F4F4F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !name.trim()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#18181B] px-4 text-xs font-medium text-white hover:bg-[#27272A] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingProject ? 'Save changes' : 'Create project'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
