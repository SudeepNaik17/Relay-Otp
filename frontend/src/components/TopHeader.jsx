import { LogOut, Menu, FolderKanban } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useDashboard } from '../context/DashboardContext';
import { useToast } from '../context/ToastContext';

export default function TopHeader({ onOpenMenu }) {
  const { user, logout, authBusy } = useAuth();
  const { anyDeviceOnline, onlineDevicesCount, selectedProject, selectedProjectId } = useDashboard();
  const toast = useToast();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.info('Signed out', 'Your session cookie has been cleared.');
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950/85 px-4 backdrop-blur-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 transition hover:bg-zinc-800 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        {/* Live Android Relay Online Status Pill */}
        <Link
          to="/devices"
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
            anyDeviceOnline
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15'
              : 'border-zinc-700/80 bg-zinc-900 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
          }`}
          title="View Android Relay devices"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              anyDeviceOnline ? 'bg-emerald-400 pulse-online' : 'bg-zinc-500'
            }`}
          />
          <span className="hidden sm:inline">
            {anyDeviceOnline
              ? `Relay Online (${onlineDevicesCount})`
              : 'Relay Offline'}
          </span>
          <span className="sm:hidden">
            {anyDeviceOnline ? `Online (${onlineDevicesCount})` : 'Offline'}
          </span>
        </Link>

        {selectedProject && (
          <Link
            to={`/projects/${selectedProjectId}`}
            className="hidden items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-zinc-700 md:inline-flex"
            title="Open active project"
          >
            <FolderKanban className="h-3.5 w-3.5 text-zinc-400" />
            <span className="max-w-[140px] truncate font-medium">{selectedProject.name}</span>
            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-emerald-300">
              {selectedProject.environment || 'live'}
            </span>
          </Link>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        {user && (
          <div className="hidden items-center gap-2.5 rounded-full border border-zinc-800 bg-zinc-900/80 py-1 pl-1.5 pr-3 sm:flex">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name || 'User'}
                className="h-6 w-6 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-300">
                {(user.name || user.email || 'U').slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="max-w-[140px] truncate text-xs font-medium text-zinc-200">
              {user.name || user.email}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          disabled={authBusy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200 disabled:opacity-60"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
