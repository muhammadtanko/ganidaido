import { createContext, useContext, useReducer, useCallback } from 'react';
import type { Project, MonthlyUpdate, Verification, Feedback, Commitment, PublicationStatus } from '../types';
import { mockProjects } from '../data/mock/projects';
import { mockUpdates } from '../data/mock/updates';
import { mockVerifications } from '../data/mock/verifications';
import { mockFeedback } from '../data/mock/feedback';
import { mockCommitments } from '../data/mock/commitments';

interface AuditFields {
  createdBy: string;
  createdAt: string;
  updatedBy?: string;
  updatedAt?: string;
}

type EvidenceFile = { name: string; size: number; type: string; dataUrl: string };

interface State {
  projects: Project[];
  updates: MonthlyUpdate[];
  verifications: Verification[];
  feedback: Feedback[];
  commitments: Commitment[];
  evidence: Record<string, EvidenceFile[]>;
  auditTrail: AuditEntry[];
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  entity: string;
  entityId: string;
}

type Action =
  | { type: 'CREATE_PROJECT'; payload: Project; audit: AuditFields }
  | { type: 'UPDATE_PROJECT'; id: string; patch: Partial<Project>; audit: AuditFields }
  | { type: 'DELETE_PROJECT'; id: string; audit: AuditFields }
  | { type: 'CREATE_UPDATE'; payload: MonthlyUpdate; audit: AuditFields }
  | { type: 'UPDATE_UPDATE'; id: string; patch: Partial<MonthlyUpdate>; audit: AuditFields }
  | { type: 'CREATE_VERIFICATION'; payload: Verification; audit: AuditFields }
  | { type: 'UPDATE_VERIFICATION'; id: string; patch: Partial<Verification>; audit: AuditFields }
  | { type: 'CREATE_FEEDBACK'; payload: Feedback; audit: AuditFields }
  | { type: 'CREATE_COMMITMENT'; payload: Commitment; audit: AuditFields }
  | { type: 'UPDATE_COMMITMENT'; id: string; patch: Partial<Commitment>; audit: AuditFields }
  | { type: 'SET_PUBLICATION_STATUS'; entity: 'project' | 'update' | 'verification'; id: string; status: PublicationStatus; audit: AuditFields }
  | { type: 'ADD_EVIDENCE'; refId: string; file: EvidenceFile; audit: AuditFields };

const initial: State = {
  projects: mockProjects,
  updates: mockUpdates,
  verifications: mockVerifications,
  feedback: mockFeedback,
  commitments: mockCommitments,
  evidence: {},
  auditTrail: [],
};

function mkAuditEntry(audit: AuditFields, action: string, entity: string, entityId: string, role = ''): AuditEntry {
  return {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    user: audit.createdBy,
    role,
    action,
    entity,
    entityId,
  };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'CREATE_PROJECT':
      return {
        ...state,
        projects: [...state.projects, { ...action.payload, createdAt: action.audit.createdAt, createdBy: action.audit.createdBy }],
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, 'Created project', 'Project', action.payload.id)],
      };
    case 'UPDATE_PROJECT':
      return {
        ...state,
        projects: state.projects.map(p => p.id === action.id ? { ...p, ...action.patch, updatedAt: action.audit.updatedAt } : p),
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, 'Updated project', 'Project', action.id)],
      };
    case 'DELETE_PROJECT':
      return {
        ...state,
        projects: state.projects.filter(p => p.id !== action.id),
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, 'Deleted project', 'Project', action.id)],
      };
    case 'CREATE_UPDATE':
      return {
        ...state,
        updates: [...state.updates, { ...action.payload, createdAt: action.audit.createdAt, createdBy: action.audit.createdBy }],
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, 'Created monthly update', 'Update', action.payload.id)],
      };
    case 'UPDATE_UPDATE':
      return {
        ...state,
        updates: state.updates.map(u => u.id === action.id ? { ...u, ...action.patch } : u),
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, 'Updated monthly update', 'Update', action.id)],
      };
    case 'CREATE_VERIFICATION':
      return {
        ...state,
        verifications: [...state.verifications, { ...action.payload, createdAt: action.audit.createdAt, createdBy: action.audit.createdBy }],
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, 'Created verification', 'Verification', action.payload.id)],
      };
    case 'UPDATE_VERIFICATION':
      return {
        ...state,
        verifications: state.verifications.map(v => v.id === action.id ? { ...v, ...action.patch } : v),
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, 'Updated verification', 'Verification', action.id)],
      };
    case 'CREATE_FEEDBACK':
      return {
        ...state,
        feedback: [...state.feedback, { ...action.payload, createdAt: action.audit.createdAt, createdBy: action.audit.createdBy }],
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, 'Created feedback record', 'Feedback', action.payload.id)],
      };
    case 'CREATE_COMMITMENT':
      return {
        ...state,
        commitments: [...state.commitments, { ...action.payload, createdAt: action.audit.createdAt, createdBy: action.audit.createdBy }],
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, 'Created commitment', 'Commitment', action.payload.id)],
      };
    case 'UPDATE_COMMITMENT':
      return {
        ...state,
        commitments: state.commitments.map(c => c.id === action.id ? { ...c, ...action.patch } : c),
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, 'Updated commitment', 'Commitment', action.id)],
      };
    case 'SET_PUBLICATION_STATUS': {
      const auditAction = `Status → ${action.status}`;
      if (action.entity === 'project') return {
        ...state,
        projects: state.projects.map(p => p.id === action.id ? { ...p, publicationStatus: action.status } : p),
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, auditAction, 'Project', action.id)],
      };
      if (action.entity === 'update') return {
        ...state,
        updates: state.updates.map(u => u.id === action.id ? { ...u, publicationStatus: action.status } : u),
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, auditAction, 'Update', action.id)],
      };
      if (action.entity === 'verification') return {
        ...state,
        verifications: state.verifications.map(v => v.id === action.id ? { ...v, publicationStatus: action.status } : v),
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, auditAction, 'Verification', action.id)],
      };
      return state;
    }
    case 'ADD_EVIDENCE': {
      const existing = state.evidence[action.refId] ?? [];
      return {
        ...state,
        evidence: { ...state.evidence, [action.refId]: [...existing, action.file] },
        auditTrail: [...state.auditTrail, mkAuditEntry(action.audit, 'Uploaded evidence', 'Evidence', action.refId)],
      };
    }
    default:
      return state;
  }
}

interface DataStoreCtx {
  state: State;
  dispatch: React.Dispatch<Action>;
  getEvidence: (refId: string) => EvidenceFile[];
}

const Ctx = createContext<DataStoreCtx>({
  state: initial,
  dispatch: () => {},
  getEvidence: () => [],
});

export function DataStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const getEvidence = useCallback((refId: string) => state.evidence[refId] ?? [], [state.evidence]);
  return <Ctx.Provider value={{ state, dispatch, getEvidence }}>{children}</Ctx.Provider>;
}

export function useDataStore() { return useContext(Ctx); }
