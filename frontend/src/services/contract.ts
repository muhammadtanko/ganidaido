import type { LgaStats } from '../utils/lgaStats';
/**
 * The API contract. Both the mock backend (services/mock) and the HTTP client
 * (services/http.ts) implement this interface, so the app never knows which
 * one it is talking to. docs/API_CONTRACT.md maps each method to a REST endpoint.
 */
import type { CountSection } from './suppress';
import type {
  AuditEntry, Commitment, CommitmentInput, EntityKind, EvidenceFile, Feedback, FeedbackInput,
  MonthlyUpdate, Project, ProjectInput, PublicationStatus, PublicProject, PublicProjectDetail,
  ClosureReview, ClosureReviewInput, PublicMessage, PublicMessageInput, CourtMilestone, CourtMilestoneInput, Referral, ReferralCase, ReferralCaseInput, ReferralInput, Session, UpdateInput, User, UserRole, Verification, VerificationInput,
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
  /** Restricted GBV referrals — requires manage:referrals. Without view:all-referrals, only your own cases. */
  referrals: {
    listCases(): Promise<ReferralCase[]>;
    createCase(input: ReferralCaseInput): Promise<ReferralCase>;
    updateCase(id: string, patch: Partial<ReferralCaseInput>): Promise<ReferralCase>;
    list(caseId: string): Promise<Referral[]>;
    create(input: ReferralInput): Promise<Referral>;
    update(id: string, patch: Partial<ReferralInput>): Promise<Referral>;
    listMilestones(caseId: string): Promise<CourtMilestone[]>;
    /** 409 unless the case has a Legal aid or Police referral. */
    createMilestone(input: CourtMilestoneInput): Promise<CourtMilestone>;
    updateMilestone(id: string, patch: Partial<CourtMilestoneInput>): Promise<CourtMilestone>;
    /** Totals only, already suppressed. period: 'all', 'YYYY' or 'YYYY-Qn' of the report date. Requires view:referral-reports. */
    report(period: string): Promise<ReferralReport>;
    listClosureReviews(caseId: string): Promise<ClosureReview[]>;
    /** The decision sets the case status. "Approved to close" requires approve:closures. */
    createClosureReview(input: ClosureReviewInput): Promise<ClosureReview>;
    /** 409 once a decision other than Pending is recorded. */
    updateClosureReview(id: string, patch: Partial<ClosureReviewInput>): Promise<ClosureReview>;
  };
  commitments: {
    list(params?: { projectId?: string }): Promise<Commitment[]>;
    create(input: CommitmentInput): Promise<Commitment>;
    update(id: string, patch: Partial<CommitmentInput>): Promise<Commitment>;
  };
  /** Messages sent from the public site. Needs `edit:feedback`. */
  messages: {
    list(): Promise<PublicMessage[]>;
    markHandled(id: string): Promise<PublicMessage>;
    /** A link to a photo attached to a message. */
    photoUrl(photoId: string): Promise<string>;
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
    /** Figures for all 23 LGAs, computed from published records only. */
    lgaSummary(): Promise<LgaStats[]>;
    /** Accepts a message from a visitor. Returns nothing about other messages. */
    sendFeedback(input: PublicMessageInput, photos: File[]): Promise<void>;
  };
}

export interface ReferralReport {
  period: string;
  sections: CountSection[];
}
