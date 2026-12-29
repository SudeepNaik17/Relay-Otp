import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  FolderKanban,
  KeyRound,
  Smartphone,
} from 'lucide-react';
import { apiKeysApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getEntityId, useDashboard } from '../context/DashboardContext';

export default function Overview() {
  const { user } = useAuth();
  const {
    projects,
    devices,
    onlineDevicesCount,
    anyDeviceOnline,
    selectedProject,
    selectedProjectId,
  } = useDashboard();

  const [activeKeysCount, setActiveKeysCount] = useState(null);

  useEffect(() => {
    let active = true;
    if (!selectedProjectId) {
      setActiveKeysCount(0);
      return;
    }
    (async () => {
      try {
        const data = await apiKeysApi.list(selectedProjectId);
        const list = Array.isArray(data?.apiKeys) ? data.apiKeys : [];
        if (active) {
          setActiveKeysCount(list.filter((k) => k.isActive).length);
        }
      } catch {
        if (active) setActiveKeysCount(null);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedProjectId]);

  const checklist = [
    {
      done: projects.length > 0,
      title: 'Create your first project',
      desc: 'Organize live OTP API keys per app or service.',
      to: '/projects',
      cta: 'Go to Projects',
    },
    {
      done: anyDeviceOnline,
      title: 'Connect an Android Relay device',
      desc: 'Pair a phone and open its WebSocket connection.',
      to: '/devices',
      cta: 'Open Devices',
    },
    {
      done: (activeKeysCount || 0) > 0,
      title: 'Generate a live API key',
      desc: 'Create an rly_live_... key inside your project.',
      to: selectedProjectId ? `/projects/${selectedProjectId}` : '/projects',
      cta: selectedProjectId ? 'Open Project' : 'Go to Projects',
    },
    {
      done: false,
      title: 'Send & verify a test OTP',
      desc: 'Test custom SMS templates directly from the browser.',
      to: '/tester',
      cta: 'Open Tester',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-emerald-400">
            Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
            Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Monitor your SIM-based SMS relay gateway and active developer projects.
          </p>
        </div>

        <Link
          to="/tester"
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
        >
          <FlaskConical className="h-4 w-4" />
          <span>Test OTP Gateway</span>
        </Link>
      </div>

      {!anyDeviceOnline && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm text-amber-200">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <p className="font-semibold">No Android SMS relay device online</p>
              <p className="text-xs text-amber-200/80">
                API key creation and OTP dispatch require at least one connected relay socket.
              </p>
            </div>
          </div>
          <Link
            to="/devices"
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25"
          >
            <span>Connect Device</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Active Projects</span>
            <FolderKanban className="h-4 w-4 text-zinc-500" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-zinc-100">{projects.length}</p>
          <p className="mt-1 truncate text-xs text-zinc-500">
            {selectedProject ? `Selected: ${selectedProject.name}` : 'None selected'}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Paired Devices</span>
            <Smartphone className="h-4 w-4 text-zinc-500" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-zinc-100">{devices.length}</p>
          <p className="mt-1 text-xs text-zinc-500">Android SMS relay phones</p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Relays Online</span>
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                anyDeviceOnline ? 'bg-emerald-400 pulse-online' : 'bg-zinc-600'
              }`}
            />
          </div>
          <p
            className={`mt-3 font-mono text-2xl font-bold ${
              anyDeviceOnline ? 'text-emerald-400' : 'text-zinc-400'
            }`}
          >
            {onlineDevicesCount}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {anyDeviceOnline ? 'Ready to dispatch SMS' : 'Waiting for WebSocket'}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Active API Keys</span>
            <KeyRound className="h-4 w-4 text-zinc-500" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-zinc-100">
            {activeKeysCount === null ? '—' : activeKeysCount}
          </p>
          <p className="mt-1 truncate text-xs text-zinc-500">
            {selectedProject ? `In ${selectedProject.slug}` : 'Select a project'}
          </p>
        </div>
      </div>

      {/* Onboarding Checklist */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">Gateway Setup Checklist</h2>
            <p className="text-xs text-zinc-400">
              Complete these steps to go live with SIM-based OTP verification.
            </p>
          </div>
          <Link to="/docs" className="text-xs font-medium text-emerald-400 hover:text-emerald-300">
            Read Docs →
          </Link>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {checklist.map((item) => (
            <div
              key={item.title}
              className={`flex flex-col justify-between gap-3 rounded-xl border p-4 ${
                item.done
                  ? 'border-emerald-500/25 bg-emerald-500/5'
                  : 'border-zinc-800 bg-zinc-950/70'
              }`}
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    item.done ? 'text-emerald-400' : 'text-zinc-600'
                  }`}
                />
                <div>
                  <p className="text-sm font-medium text-zinc-100">{item.title}</p>
                  <p className="mt-0.5 text-xs text-zinc-400">{item.desc}</p>
                </div>
              </div>
              <Link
                to={item.to}
                className="ml-7 inline-flex w-fit items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
              >
                <span>{item.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Active Projects Quick View */}
      {projects.length > 0 && (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-zinc-100">Your Projects</h2>
            <Link to="/projects" className="text-xs font-medium text-zinc-400 hover:text-zinc-100">
              Manage all →
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {projects.slice(0, 6).map((project) => {
              const id = getEntityId(project);
              const isSelected = id === selectedProjectId;
              return (
                <Link
                  key={id}
                  to={`/projects/${id}`}
                  className={`rounded-xl border p-4 transition ${
                    isSelected
                      ? 'border-emerald-500/40 bg-emerald-500/5'
                      : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-zinc-100">
                      {project.name}
                    </span>
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
                      {project.environment || 'live'}
                    </span>
                  </div>
                  <p className="mt-1 truncate font-mono text-xs text-zinc-500">{project.slug}</p>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
