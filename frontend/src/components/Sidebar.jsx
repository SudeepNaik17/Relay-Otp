import { NavLink } from 'react-router-dom';
import {
  BookOpen,
  FlaskConical,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  Smartphone,
  X,
} from 'lucide-react';
import BrandMark from './BrandMark';
import { useDashboard } from '../context/DashboardContext';

const CONSOLE_LINKS = [
  { to: '/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/devices', label: 'Devices', icon: Smartphone },
  { to: '/api-keys', label: 'API Keys', icon: KeyRound },
  { to: '/otp-tester', label: 'OTP Tester', icon: FlaskConical },
];

export default function Sidebar({ open, onClose }) {
  const { onlineDevicesCount, projects } = useDashboard();

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[232px] flex-col border-r border-[#E5E5E5] bg-[#FAFAFA] transition-transform duration-150 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-[#E5E5E5] px-4">
          <NavLink to="/overview" onClick={onClose}>
            <BrandMark size="sm" />
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#111111] lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Console navigation">
          <p className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
            Console
          </p>
          <div className="space-y-0.5">
            {CONSOLE_LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition ${
                    isActive
                      ? 'bg-white text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-inset ring-[#E5E5E5]'
                      : 'text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#111111]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0 text-[#71717A]" />
                <span className="truncate">{label}</span>
                {to === '/devices' && onlineDevicesCount > 0 && (
                  <span className="ml-auto font-mono text-[11px] font-medium tabular-nums text-[#0F766E]">
                    {onlineDevicesCount}
                  </span>
                )}
                {to === '/projects' && projects.length > 0 && (
                  <span className="ml-auto font-mono text-[11px] tabular-nums text-[#A1A1AA]">
                    {projects.length}
                  </span>
                )}
              </NavLink>
            ))}
          </div>

          <div className="mt-6 border-t border-[#E5E5E5] pt-4">
            <p className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              Resources
            </p>
            <NavLink
              to="/docs"
              onClick={onClose}
              className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#111111]"
            >
              <BookOpen className="h-4 w-4 shrink-0 text-[#71717A]" />
              <span>Documentation</span>
            </NavLink>
          </div>
        </nav>

        <div className="border-t border-[#E5E5E5] px-4 py-3.5 text-[11px] text-[#71717A]">
          <div className="flex items-center gap-2 font-medium text-[#52525B]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                onlineDevicesCount > 0 ? 'bg-[#0F766E]' : 'bg-[#A1A1AA]'
              }`}
            />
            <span className="tabular-nums">
              {onlineDevicesCount > 0
                ? `${onlineDevicesCount} relay online`
                : 'No relay online'}
            </span>
          </div>
          <p className="mt-0.5 font-mono text-[10.5px] text-[#A1A1AA]">/ws/sms-device</p>
        </div>
      </aside>
    </>
  );
}
