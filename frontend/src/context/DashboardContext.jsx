import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { devicesApi, projectsApi } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const DashboardContext = createContext(null);

const STORAGE_KEY = 'relay_otp_selected_project';

export function getEntityId(item) {
  return item?._id || item?.id || '';
}

export function DashboardProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();

  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState('');

  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(false);
  const [devicesError, setDevicesError] = useState('');

  const [selectedProjectId, setSelectedProjectIdState] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const setSelectedProjectId = useCallback((id) => {
    setSelectedProjectIdState(id || '');
    try {
      if (id) localStorage.setItem(STORAGE_KEY, id);
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const refreshProjects = useCallback(
    async ({ silent = false } = {}) => {
      if (!user) return [];
      if (!silent) setProjectsLoading(true);
      setProjectsError('');
      try {
        const data = await projectsApi.list();
        const list = Array.isArray(data?.projects) ? data.projects : [];
        setProjects(list);
        setSelectedProjectIdState((prev) => {
          const valid = list.some((p) => getEntityId(p) === prev);
          const next = valid ? prev : getEntityId(list[0]);
          try {
            if (next) localStorage.setItem(STORAGE_KEY, next);
            else localStorage.removeItem(STORAGE_KEY);
          } catch {
            // Ignore
          }
          return next;
        });
        return list;
      } catch (err) {
        setProjectsError(err.message);
        if (!silent) toast.error(err, 'Failed to load projects');
        return [];
      } finally {
        if (!silent) setProjectsLoading(false);
      }
    },
    [user, toast]
  );

  const refreshDevices = useCallback(
    async ({ silent = false } = {}) => {
      if (!user) return [];
      if (!silent) setDevicesLoading(true);
      setDevicesError('');
      try {
        const data = await devicesApi.list();
        const list = Array.isArray(data?.devices) ? data.devices : [];
        setDevices(list);
        return list;
      } catch (err) {
        setDevicesError(err.message);
        if (!silent) toast.error(err, 'Failed to load devices');
        return [];
      } finally {
        if (!silent) setDevicesLoading(false);
      }
    },
    [user, toast]
  );

  useEffect(() => {
    if (!user) {
      setProjects([]);
      setDevices([]);
      setProjectsError('');
      setDevicesError('');
      return;
    }
    refreshProjects({ silent: false });
    refreshDevices({ silent: false });
  }, [user, refreshProjects, refreshDevices]);

  // Light background heartbeat so the top header live online pill stays accurate across all pages
  useEffect(() => {
    if (!user) return;
    const timer = setInterval(() => {
      refreshDevices({ silent: true });
    }, 15_000);
    return () => clearInterval(timer);
  }, [user, refreshDevices]);

  const selectedProject = useMemo(
    () => projects.find((p) => getEntityId(p) === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const onlineDevicesCount = useMemo(
    () => devices.filter((d) => Boolean(d.isOnline)).length,
    [devices]
  );

  const anyDeviceOnline = onlineDevicesCount > 0;

  const value = useMemo(
    () => ({
      projects,
      projectsLoading,
      projectsError,
      refreshProjects,
      selectedProjectId,
      selectedProject,
      setSelectedProjectId,
      devices,
      devicesLoading,
      devicesError,
      refreshDevices,
      onlineDevicesCount,
      anyDeviceOnline,
    }),
    [
      projects,
      projectsLoading,
      projectsError,
      refreshProjects,
      selectedProjectId,
      selectedProject,
      setSelectedProjectId,
      devices,
      devicesLoading,
      devicesError,
      refreshDevices,
      onlineDevicesCount,
      anyDeviceOnline,
    ]
  );

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used within DashboardProvider');
  return ctx;
}
