import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Check } from 'lucide-react';
import { apiKeysApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getEntityId, useDashboard } from '../context/DashboardContext';
import { formatDate } from '../utils/format';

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
        if (active) setActiveKeysCount(list.filter((k) => k.isActive).length);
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
      title: 'Create a project',
      desc: 'Create an isolated workspace for your application.',
      to: '/projects',
      cta: 'Projects',
    },
    {
      done: anyDeviceOnline,
      title: 'Pair and connect an Android relay',
      desc: 'Scan the QR code from the Relay-Otp app to open a WebSocket.',
      to: '/devices',
      cta: 'Devices',
    },
    {
      done: (activeKeysCount || 0) > 0,
      title: 'Generate a project API key',
      desc: 'Unlocks inside the project page once a relay device is online.',
      to: selectedProjectId ? `/projects/${selectedProjectId}` : '/projects',
      cta: selectedProjectId ? 'Open project' : 'Projects',
    },
    {
      done: false,
      title: 'Verify an OTP request end-to-end',
      desc: 'Dispatch and verify a test SMS using your rly_live_ key.',
      to: '/otp-tester',
      cta: 'OTP Tester',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E4E7] pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#111111]">Overview</h1>
          <p className="mt-1 text-sm text-[#71717A]">
            {user?.name ? `Signed in as ${user.name}` : 'Live status of your SMS relay gateway.'}
          </p>
        </div>
        <Link
          to="/otp-tester"
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#18181B] px-4 text-xs font-medium text-white transition hover:bg-[#27272A]"
        >
          <span>Open OTP Tester</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {!anyDeviceOnline && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-amber-500 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">No Android relay device online</p>
              <p className="mt-0.5 text-amber-800/90">
                Connect a paired phone over WebSocket before generating API keys or sending OTPs.
              </p>
            </div>
          </div>
          <Link
            to="/devices"
            className="font-semibold text-amber-900 underline underline-offset-2 hover:text-black"
          >
            Pair a device →
          </Link>
        </div>
      )}

      {/* Hairline KPI Strip */}
      <div className="grid divide-y divide-[#E4E4E7] overflow-hidden rounded-lg border border-[#E4E4E7] bg-white sm:grid-cols-2 sm:divide-x lg:grid-cols-4 lg:divide-y-0">
        <div className="p-5">
          <p className="text-xs font-medium text-[#71717A]">Projects</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#111111]">
            {projects.length}
          </p>
          <p className="mt-1 truncate text-xs text-[#A1A1AA]">
            {selectedProject ? selectedProject.name : 'None selected'}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#71717A]">Paired devices</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#111111]">
            {devices.length}
          </p>
          <p className="mt-1 text-xs text-[#A1A1AA]">Android SIM relays</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#71717A]">Relays online</p>
          <p
            className={`mt-2 text-2xl font-semibold tabular-nums ${
              anyDeviceOnline ? 'text-[#0F766E]' : 'text-[#71717A]'
            }`}
          >
            {onlineDevicesCount}
          </p>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            {anyDeviceOnline ? 'Ready to dispatch' : 'Waiting for socket'}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#71717A]">Active API keys</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#111111]">
            {activeKeysCount === null ? '—' : activeKeysCount}
          </p>
          <p className="mt-1 truncate font-mono text-[11px] text-[#A1A1AA]">
            {selectedProject ? selectedProject.slug : '—'}
          </p>
        </div>
      </div>

      {/* Checklist Table */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#111111]">Setup checklist</h2>
          <Link to="/docs" className="text-xs font-medium text-[#0F766E] hover:underline">
            Documentation →
          </Link>
        </div>
        <div className="divide-y divide-[#E4E4E7] rounded-lg border border-[#E4E4E7] bg-white">
          {checklist.map((item) => (
            <div
              key={item.title}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
            >
              <div className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    item.done
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-[#D4D4D8] bg-white'
                  }`}
                >
                  {item.done && <Check className="h-3 w-3" />}
                </span>
                <div>
                  <p className="text-[13.5px] font-medium text-[#111111]">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#71717A]">{item.desc}</p>
                </div>
              </div>
              <Link
                to={item.to}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
              >
                <span>{item.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Projects Table */}
      {projects.length > 0 && (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#111111]">Recent projects</h2>
            <Link to="/projects" className="text-xs font-medium text-[#71717A] hover:text-[#111111]">
              View all →
            </Link>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[#E4E4E7] bg-white">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs font-medium text-[#71717A]">
                <tr>
                  <th className="px-5 py-2.5">Name</th>
                  <th className="px-5 py-2.5">Slug</th>
                  <th className="px-5 py-2.5">Environment</th>
                  <th className="px-5 py-2.5 text-right">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E4E7]">
                {projects.slice(0, 5).map((p) => {
                  const id = getEntityId(p);
                  return (
                    <tr key={id} className="transition hover:bg-[#FAFAFA]">
                      <td className="px-5 py-3 font-medium text-[#111111]">
                        <Link to={`/projects/${id}`} className="hover:text-[#0F766E] hover:underline">
                          {p.name}
                        </Link>
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-[#52525B]">{p.slug}</td>
                      <td className="px-5 py-3 font-mono text-[11px] uppercase text-[#0F766E]">
                        {p.environment || 'live'}
                      </td>
                      <td className="px-5 py-3 text-right text-xs tabular-nums text-[#71717A]">
                        {formatDate(p.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
