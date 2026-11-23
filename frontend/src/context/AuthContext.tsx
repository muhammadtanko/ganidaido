import { createContext, useContext, useState, useEffect } from 'react';
import type { UserRole } from '../types';

interface AuthUser {
  name: string;
  role: UserRole;
  email: string;
}

interface AuthCtx {
  user: AuthUser | null;
  login: (user: AuthUser) => void;
  logout: () => void;
  can: (action: Action) => boolean;
}

export type Action =
  | 'create:project' | 'edit:project' | 'delete:project'
  | 'create:update' | 'edit:update'
  | 'create:verification' | 'edit:verification'
  | 'create:feedback' | 'edit:feedback'
  | 'create:commitment' | 'edit:commitment'
  | 'workflow:approve' | 'workflow:reject' | 'workflow:publish' | 'workflow:submit-review'
  | 'view:internal' | 'view:safeguarding-admin'
  | 'export:data';

const PERMISSIONS: Record<UserRole, Action[]> = {
  Administrator: [
    'create:project', 'edit:project', 'delete:project',
    'create:update', 'edit:update',
    'create:verification', 'edit:verification',
    'create:feedback', 'edit:feedback',
    'create:commitment', 'edit:commitment',
    'workflow:approve', 'workflow:reject', 'workflow:publish', 'workflow:submit-review',
    'view:internal', 'view:safeguarding-admin',
    'export:data',
  ],
  'Data Entry': [
    'create:project', 'edit:project',
    'create:update', 'edit:update',
    'create:feedback', 'edit:feedback',
    'create:commitment', 'edit:commitment',
    'workflow:submit-review',
    'view:internal',
    'export:data',
  ],
  Verifier: [
    'create:verification', 'edit:verification',
    'workflow:submit-review',
    'view:internal',
  ],
  Approver: [
    'workflow:approve', 'workflow:reject', 'workflow:publish', 'workflow:submit-review',
    'view:internal',
    'export:data',
  ],
  'Community Focal': [
    'create:feedback', 'edit:feedback',
    'view:internal',
  ],
  'Advocacy Lead': [
    'create:commitment', 'edit:commitment',
    'workflow:submit-review',
    'view:internal',
    'export:data',
  ],
  'Public User': [],
};

const Ctx = createContext<AuthCtx>({
  user: null,
  login: () => {},
  logout: () => {},
  can: () => false,
});

const KEY = 'gdi-auth-user';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; }
  });

  const login = (u: AuthUser) => {
    setUser(u);
    localStorage.setItem(KEY, JSON.stringify(u));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(KEY);
  };

  const can = (action: Action) => {
    if (!user) return false;
    return PERMISSIONS[user.role]?.includes(action) ?? false;
  };

  return <Ctx.Provider value={{ user, login, logout, can }}>{children}</Ctx.Provider>;
}

export function useAuth() { return useContext(Ctx); }
