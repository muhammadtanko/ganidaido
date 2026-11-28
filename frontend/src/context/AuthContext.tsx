import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from '../types';
import { api } from '../services';
import { getToken } from '../services/session';
import { roleCan, type Action } from '../auth/permissions';

export type { Action } from '../auth/permissions';

interface AuthCtx {
  user: User | null;
  /** True while an existing session token is being checked on page load. */
  restoring: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  can: (action: Action) => boolean;
  /** Called by the data layer when the server says the session is no longer valid. */
  sessionExpired: () => void;
}

const Ctx = createContext<AuthCtx>({
  user: null,
  restoring: false,
  login: async () => {},
  logout: async () => {},
  can: () => false,
  sessionExpired: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [restoring, setRestoring] = useState(() => !!getToken());

  useEffect(() => {
    if (!getToken()) return;
    let cancelled = false;
    api.auth.me()
      .then(u => { if (!cancelled) setUser(u); })
      .catch(() => { /* token invalid or expired — show sign-in */ })
      .finally(() => { if (!cancelled) setRestoring(false); });
    return () => { cancelled = true; };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await api.auth.login(email, password);
    setUser(session.user);
  }, []);

  const logout = useCallback(async () => {
    await api.auth.logout().catch(() => {});
    setUser(null);
  }, []);

  const sessionExpired = useCallback(() => setUser(null), []);

  const can = useCallback((action: Action) => roleCan(user?.role, action), [user]);

  const value = useMemo(() => ({ user, restoring, login, logout, can, sessionExpired }), [user, restoring, login, logout, can, sessionExpired]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() { return useContext(Ctx); }
