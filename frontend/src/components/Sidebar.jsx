import { NavLink } from 'react-router-dom';
import {
  BookOpen,
  FlaskConical,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  Radio,
  Smartphone,
  X,
} from 'lucide-react';
import { useDashboard } from '../context/DashboardContext';

const NAV_LINKS = [
  { to: '/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/devices', label: 'Devices (Android Relay)', icon: Smartphone },
  { to: '/api-keys', label: 'API Keys', icon: KeyRound },
  { to: '/tester', label: 'OTP Tester', icon: FlaskConical },
  { to: '/docs', label: 'Docs', icon: BookOpen },
];

export default function Sidebar({ open, onClose }) {
  const { onlineDevicesCount, projects } = useDashboard();

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-zinc-800 bg-zinc-950 transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-zinc-800/80 px-5">
          <NavLink to="/overview" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
              <Radio className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <span className="text-base font-bold tracking-tight text-zinc-100">
                Relay<span className="text-emerald-400">-Otp</span>
              </span>
              <span className="block font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                SMS Gateway
              </span>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Dashboard navigation">
          {NAV_LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-emerald-500/12 text-emerald-300 ring-1 ring-inset ring-emerald-500/25'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
              {to === '/devices' && onlineDevicesCount > 0 && (
                <span className="ml-auto rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-300">
                  {onlineDevicesCount}
                </span>
              )}
              {to === '/projects' && projects.length > 0 && (
                <span className="ml-auto rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
                  {projects.length}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-zinc-800/80 p-4">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3">
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-300">
              <span
                className={`h-2 w-2 rounded-full ${
                  onlineDevicesCount > 0 ? 'bg-emerald-400 pulse-online' : 'bg-zinc-500'
                }`}
              />
              <span>
                {onlineDevicesCount > 0
                  ? `${onlineDevicesCount} Relay Online`
                  : 'No Relay Connected'}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-zinc-500">
              SIM-based SMS delivery over WebSocket <code>/ws/sms-device</code>.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
