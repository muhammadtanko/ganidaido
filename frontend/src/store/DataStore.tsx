/**
 * Client-side cache of internal records. Every read and write goes through
 * the service layer (`api`); this store only holds the latest server state
 * so views can render and filter without refetching.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, isApiError } from '../services';
import { useAuth } from '../context/AuthContext';
import type {
  Commitment, CommitmentInput, EntityKind, Feedback, FeedbackInput, MonthlyUpdate, Project, ProjectInput,
  PublicationStatus, UpdateInput, Verification, VerificationInput,
} from '../types';

export interface State {
  projects: Project[];
  updates: MonthlyUpdate[];
  verifications: Verification[];
  feedback: Feedback[];
  commitments: Commitment[];
  lgas: string[];
}

const EMPTY: State = { projects: [], updates: [], verifications: [], feedback: [], commitments: [], lgas: [] };

export interface Actions {
  refresh: () => Promise<void>;
  createProject: (input: ProjectInput) => Promise<Project>;
  updateProject: (id: string, patch: Partial<ProjectInput>) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  createUpdate: (input: UpdateInput) => Promise<MonthlyUpdate>;
  updateUpdate: (id: string, patch: Partial<UpdateInput>) => Promise<MonthlyUpdate>;
  createVerification: (input: VerificationInput) => Promise<Verification>;
  updateVerification: (id: string, patch: Partial<VerificationInput>) => Promise<Verification>;
  createFeedback: (input: FeedbackInput) => Promise<Feedback>;
  updateFeedback: (id: string, patch: Partial<FeedbackInput>) => Promise<Feedback>;
  createCommitment: (input: CommitmentInput) => Promise<Commitment>;
  updateCommitment: (id: string, patch: Partial<CommitmentInput>) => Promise<Commitment>;
  setPublicationStatus: (entity: EntityKind, id: string, status: PublicationStatus, note?: string) => Promise<void>;
  saveLgas: (lgas: string[]) => Promise<void>;
}

interface DataStoreCtx {
  state: State;
  loading: boolean;
  error: string | null;
  actions: Actions;
}

const Ctx = createContext<DataStoreCtx | null>(null);

function upsert<T extends { id: string }>(rows: T[], row: T): T[] {
  const i = rows.findIndex(r => r.id === row.id);
  if (i === -1) return [...rows, row];
  const copy = rows.slice();
  copy[i] = row;
  return copy;
}

export function DataStoreProvider({ children }: { children: React.ReactNode }) {
  const { user, sessionExpired } = useAuth();
  const [state, setState] = useState<State>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loadId = useRef(0);

  /** Wrap a call so an expired session sends the user back to sign-in. */
  const guard = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    try {
      return await fn();
    } catch (e) {
      if (isApiError(e) && e.status === 401) sessionExpired();
      throw e;
    }
  }, [sessionExpired]);

  const refresh = useCallback(async () => {
    const id = ++loadId.current;
    setLoading(true);
    setError(null);
    try {
      const [projects, updates, verifications, feedback, commitments, lgas] = await guard(() => Promise.all([
        api.projects.list(), api.updates.list(), api.verifications.list(),
        api.feedback.list(), api.commitments.list(), api.reference.lgas(),
      ]));
      if (id === loadId.current) setState({ projects, updates, verifications, feedback, commitments, lgas });
    } catch (e) {
      if (id === loadId.current) setError(e instanceof Error ? e.message : 'Could not load data');
    } finally {
      if (id === loadId.current) setLoading(false);
    }
  }, [guard]);

  useEffect(() => {
    if (user) refresh();
    else { loadId.current++; setState(EMPTY); }
  }, [user, refresh]);

  const actions = useMemo<Actions>(() => {
    const put = <K extends keyof State>(key: K) => (row: State[K][number]) => {
      setState(s => ({ ...s, [key]: upsert(s[key] as { id: string }[], row as { id: string }) }));
      return row;
    };
    return {
      refresh,
      createProject: input => guard(() => api.projects.create(input)).then(put('projects')),
      updateProject: (id, patch) => guard(() => api.projects.update(id, patch)).then(put('projects')),
      deleteProject: async id => {
        await guard(() => api.projects.remove(id));
        setState(s => ({ ...s, projects: s.projects.filter(p => p.id !== id) }));
      },
      createUpdate: input => guard(() => api.updates.create(input)).then(put('updates')),
      updateUpdate: (id, patch) => guard(() => api.updates.update(id, patch)).then(put('updates')),
      createVerification: input => guard(() => api.verifications.create(input)).then(put('verifications')),
      updateVerification: (id, patch) => guard(() => api.verifications.update(id, patch)).then(put('verifications')),
      createFeedback: async input => {
        const f = await guard(() => api.feedback.create(input));
        // Safeguarding cases are not part of the general feedback list.
        if (!f.isSafeguarding) put('feedback')(f);
        return f;
      },
      updateFeedback: async (id, patch) => {
        const f = await guard(() => api.feedback.update(id, patch));
        setState(s => ({ ...s, feedback: f.isSafeguarding ? s.feedback.filter(x => x.id !== id) : upsert(s.feedback, f) }));
        return f;
      },
      createCommitment: input => guard(() => api.commitments.create(input)).then(put('commitments')),
      updateCommitment: (id, patch) => guard(() => api.commitments.update(id, patch)).then(put('commitments')),
      setPublicationStatus: async (entity, id, status, note) => {
        await guard(() => api.workflow.setStatus(entity, id, status, note));
        // The server may cascade (project figure sync, verified flags), so reload.
        await refresh();
      },
      saveLgas: async lgas => {
        const saved = await guard(() => api.reference.saveLgas(lgas));
        setState(s => ({ ...s, lgas: saved }));
      },
    };
  }, [guard, refresh]);

  const value = useMemo(() => ({ state, loading, error, actions }), [state, loading, error, actions]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDataStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useDataStore must be used inside DataStoreProvider');
  return ctx;
}
