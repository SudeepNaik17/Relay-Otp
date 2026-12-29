import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const data = await authApi.me();
      if (data?.user) {
        setUser(data.user);
        return data.user;
      }
      setUser(null);
      return null;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await authApi.me();
        if (active && data?.user) {
          setUser(data.user);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const loginWithGoogle = useCallback(
    async (idToken) => {
      setAuthBusy(true);
      try {
        const data = await authApi.google(idToken);
        if (data?.user) {
          setUser(data.user);
        }
        // Confirm cookie round-trip cleanly without breaking login if /me has a lag
        try {
          const verified = await authApi.me();
          if (verified?.user) setUser(verified.user);
        } catch {
          // Keep user returned from POST /api/user/google
        }
        return data?.user;
      } finally {
        setAuthBusy(false);
      }
    },
    []
  );

  const logout = useCallback(async () => {
    setAuthBusy(true);
    try {
      await authApi.logout();
    } catch {
      // Always clear local auth state on sign-out
    } finally {
      setUser(null);
      setAuthBusy(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      checking,
      authBusy,
      loginWithGoogle,
      logout,
      refreshUser,
    }),
    [user, checking, authBusy, loginWithGoogle, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
