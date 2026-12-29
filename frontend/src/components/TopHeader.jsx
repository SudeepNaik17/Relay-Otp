import { LogOut, Menu } from 'lucide-react';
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
    toast.info('Signed out', 'Your session cookie was cleared.');
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-[#E5E5E5] bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded-md border border-[#E5E5E5] p-1.5 text-[#52525B] hover:bg-[#F4F4F5] lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <Link
          to="/devices"
          className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
            anyDeviceOnline
              ? 'border-teal-200 bg-teal-50 text-[#0F766E] hover:bg-teal-100/70'
              : 'border-[#E5E5E5] bg-[#FAFAFA] text-[#52525B] hover:bg-[#F4F4F5]'
          }`}
          title="View Android relay devices"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              anyDeviceOnline ? 'bg-[#0F766E]' : 'bg-[#A1A1AA]'
            }`}
          />
          <span className="tabular-nums">
            {anyDeviceOnline ? `Relay Online (${onlineDevicesCount})` : 'Relay Offline'}
          </span>
        </Link>

        {selectedProject && (
          <Link
            to={`/projects/${selectedProjectId}`}
            className="hidden items-center gap-2 rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1 text-xs text-[#52525B] transition hover:bg-[#FAFAFA] sm:inline-flex"
          >
            <span className="max-w-[160px] truncate font-medium text-[#111111]">
              {selectedProject.name}
            </span>
            <span className="font-mono text-[10px] uppercase text-[#0F766E]">
              {selectedProject.environment || 'live'}
            </span>
          </Link>
        )}
      </div>

      <div className="flex items-center gap-3">
        {user && (
          <div className="hidden items-center gap-2 sm:flex">
            {user.avatar ? (
              <img
                src={user.avatar}
                alt={user.name || 'Account'}
                className="h-6 w-6 rounded-full border border-[#E5E5E5] object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#18181B] text-[11px] font-semibold text-white">
                {(user.name || user.email || 'U').slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="max-w-[150px] truncate text-xs font-medium text-[#52525B]">
              {user.name || user.email}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          disabled={authBusy}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E5E5E5] bg-white px-2.5 text-xs font-medium text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#111111] disabled:opacity-60"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
