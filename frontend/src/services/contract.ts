/**
 * The API contract. Both the mock backend (services/mock) and the HTTP client
 * (services/http.ts) implement this interface, so the app never knows which
 * one it is talking to. docs/API_CONTRACT.md maps each method to a REST endpoint.
 */
import type {
  AuditEntry, Commitment, CommitmentInput, EntityKind, EvidenceFile, Feedback, FeedbackInput,
  MonthlyUpdate, Project, ProjectInput, PublicationStatus, PublicProject, PublicProjectDetail,
  Session, UpdateInput, User, UserRole, Verification, VerificationInput,
} from '../types';

export interface AuditQuery {
  entity?: string;
  entityId?: string;
  user?: string;
  limit?: number;
}

export interface Api {
  auth: {
    login(email: string, password: string): Promise<Session>;
    logout(): Promise<void>;
    /** Resolve the current session token to a user (used on page load). */
    me(): Promise<User>;
  };
  users: {
    list(): Promise<User[]>;
    create(input: { name: string; email: string; role: UserRole }): Promise<User>;
    update(id: string, patch: Partial<Pick<User, 'name' | 'role' | 'active'>>): Promise<User>;
  };
  reference: {
    lgas(): Promise<string[]>;
    saveLgas(lgas: string[]): Promise<string[]>;
  };
  projects: {
    list(): Promise<Project[]>;
    get(id: string): Promise<Project>;
    create(input: ProjectInput): Promise<Project>;
    update(id: string, patch: Partial<ProjectInput>): Promise<Project>;
    remove(id: string): Promise<void>;
  };
  updates: {
    list(params?: { projectId?: string }): Promise<MonthlyUpdate[]>;
    create(input: UpdateInput): Promise<MonthlyUpdate>;
    update(id: string, patch: Partial<UpdateInput>): Promise<MonthlyUpdate>;
  };
  verifications: {
    list(params?: { projectId?: string }): Promise<Verification[]>;
    create(input: VerificationInput): Promise<Verification>;
    update(id: string, patch: Partial<VerificationInput>): Promise<Verification>;
  };
  feedback: {
    /** Never includes safeguarding cases, for any role. */
    list(params?: { projectId?: string }): Promise<Feedback[]>;
    /** Restricted pathway — requires view:safeguarding-admin. */
    listSafeguarding(): Promise<Feedback[]>;
    create(input: FeedbackInput): Promise<Feedback>;
    update(id: string, patch: Partial<FeedbackInput>): Promise<Feedback>;
  };
  commitments: {
    list(params?: { projectId?: string }): Promise<Commitment[]>;
    create(input: CommitmentInput): Promise<Commitment>;
    update(id: string, patch: Partial<CommitmentInput>): Promise<Commitment>;
  };
  workflow: {
    setStatus(entity: EntityKind, id: string, status: PublicationStatus, note?: string): Promise<void>;
  };
  evidence: {
    upload(file: File, meta: { metadataStripped: boolean }): Promise<EvidenceFile>;
    /** A URL the browser can open or download. */
    url(id: string): Promise<string>;
  };
  audit: {
    list(query?: AuditQuery): Promise<AuditEntry[]>;
  };
  /** Unauthenticated, published-only, sanitised data for the public site. */
  public: {
    projects(): Promise<PublicProject[]>;
    project(id: string): Promise<PublicProjectDetail>;
  };
}
