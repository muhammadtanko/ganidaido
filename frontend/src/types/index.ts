export type Sector = 'Education' | 'Health' | 'Environment' | 'Social Protection';
export type ProjectType = 'Capital Project' | 'Donor-Funded Project' | 'Counterpart-Funded Project' | 'Community-Supported Project';
export type ProjectStatus = 'Not Started' | 'Ongoing' | 'Delayed' | 'Completed' | 'Abandoned' | 'Stalled';
export type PublicationStatus = 'Draft' | 'Review' | 'Approved' | 'Published' | 'Rejected';
export type VerificationResult = 'Verified' | 'Partly Verified' | 'Not Verified' | 'Pending';
export type VerificationMethod = 'Site Visit' | 'Document Check' | 'Structured Call';
export type FeedbackCategory = 'Information Request' | 'Complaint' | 'Suggestion' | 'Safeguarding Concern' | 'Service Gap' | 'Positive Feedback';
export type FeedbackPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type CaseStatus = 'Open' | 'In Progress' | 'Closed' | 'Referred';
export type CommitmentStatus = 'Pending' | 'In Progress' | 'Completed' | 'Overdue' | 'Cancelled';
export type UserRole = 'Administrator' | 'Data Entry' | 'Verifier' | 'Approver' | 'Community Focal' | 'Advocacy Lead' | 'Public User';

/** Records that move through the publication workflow. */
export type EntityKind = 'project' | 'update' | 'verification' | 'feedback' | 'commitment';

export const SECTORS: Sector[] = ['Education', 'Health', 'Environment', 'Social Protection'];
export const PROJECT_TYPES: ProjectType[] = ['Capital Project', 'Donor-Funded Project', 'Counterpart-Funded Project', 'Community-Supported Project'];
export const PROJECT_STATUSES: ProjectStatus[] = ['Not Started', 'Ongoing', 'Delayed', 'Completed', 'Abandoned', 'Stalled'];
export const PUBLICATION_STATUSES: PublicationStatus[] = ['Draft', 'Review', 'Approved', 'Published', 'Rejected'];
export const VERIFICATION_RESULTS: VerificationResult[] = ['Pending', 'Verified', 'Partly Verified', 'Not Verified'];
export const VERIFICATION_METHODS: VerificationMethod[] = ['Site Visit', 'Document Check', 'Structured Call'];
export const FEEDBACK_CATEGORIES: FeedbackCategory[] = ['Information Request', 'Complaint', 'Suggestion', 'Safeguarding Concern', 'Service Gap', 'Positive Feedback'];
export const FEEDBACK_PRIORITIES: FeedbackPriority[] = ['Low', 'Medium', 'High', 'Critical'];
export const CASE_STATUSES: CaseStatus[] = ['Open', 'In Progress', 'Referred', 'Closed'];
export const COMMITMENT_STATUSES: CommitmentStatus[] = ['Pending', 'In Progress', 'Completed', 'Overdue', 'Cancelled'];
export const STAFF_ROLES: UserRole[] = ['Administrator', 'Data Entry', 'Verifier', 'Approver', 'Community Focal', 'Advocacy Lead'];

/** Metadata for an uploaded file. The file itself is fetched through the evidence service. */
export interface EvidenceFile {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedBy: string;
  uploadedAt: string;
  /** True when image metadata (EXIF/GPS) was removed before upload. */
  metadataStripped: boolean;
}

interface AuditStamp {
  createdBy?: string;
  createdAt?: string;
  updatedBy?: string;
  updatedAt?: string;
}

export interface Project extends AuditStamp {
  id: string;
  name: string;
  shortDescription: string;
  sector: Sector;
  projectType: ProjectType;
  leadInstitution: string;
  funder: string;
  lga: string;
  ward: string;
  estimatedCost: number;
  amountReleased: number;
  amountSpent: number;
  startDate: string;
  expectedEndDate: string;
  currentStatus: ProjectStatus;
  progressPercent: number;
  primaryBeneficiaries: string;
  publicContact: string;
  sourceReference: string;
  /** Contractor details */
  contractorCompany?: string;
  contractorName?: string;
  contractorPhone?: string;
  contractorEmail?: string;
  /** Lead institution project contact person */
  leadContactName?: string;
  leadContactEmail?: string;
  leadContactPhone?: string;
  /** Bill of Quantities document(s) */
  boqFiles?: EvidenceFile[];
  publicationStatus: PublicationStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyUpdate extends AuditStamp {
  id: string;
  projectId: string;
  reportingMonth: string; // YYYY-MM
  officer: string;
  activitiesCompleted: string;
  mainResult: string;
  currentStatus: ProjectStatus;
  progressPercent: number;
  amountReleasedToDate: number;
  amountSpentToDate: number;
  peopleReached: number;
  womenGirlsReached: number;
  pwdReached: number;
  mainChallenge: string;
  nextAction: string;
  evidenceReference: string;
  evidenceFiles?: EvidenceFile[];
  publicationStatus: PublicationStatus;
  submittedAt: string;
  /** Set by the system once an approved field verification covers this month. */
  isVerified: boolean;
  /** Increments on every resubmission; earlier values are kept in the audit log. */
  version?: number;
}

export interface Verification extends AuditStamp {
  id: string;
  projectId: string;
  verificationDate: string;
  verifierName: string;
  method: VerificationMethod;
  expectedVsObserved: string;
  physicalProgressPercent: number;
  financialInfoSighted: boolean;
  qualityAcceptable: boolean;
  communityMembersConsulted: number;
  result: VerificationResult;
  keyGapConcern: string;
  correctiveActionRequired: string;
  evidenceReference: string;
  evidenceFiles?: EvidenceFile[];
  publicationStatus: PublicationStatus;
  createdAt: string;
}

export interface Feedback extends AuditStamp {
  id: string;
  dateReceived: string;
  projectId: string;
  lga: string;
  community: string;
  sourceGroup: string;
  category: FeedbackCategory;
  summary: string;
  priority: FeedbackPriority;
  consentToUseAnonymously: boolean;
  assignedTo: string;
  actionTaken: string;
  caseStatus: CaseStatus;
  dateClosed: string | null;
  publicResponse: string;
  /** Set by the system when category is Safeguarding Concern. Never cleared once set. */
  isSafeguarding: boolean;
  evidenceFiles?: EvidenceFile[];
  /** Governs whether the public response may appear on the public site. */
  publicationStatus?: PublicationStatus;
  createdAt: string;
}

export interface Commitment extends AuditStamp {
  id: string;
  dateMade: string;
  projectId: string;
  institution: string;
  stakeholder: string;
  commitmentMade: string;
  responsiblePerson: string;
  dueDate: string;
  evidenceOfCommitment: string;
  /** Media files (audio, video, images, docs) uploaded as evidence of the commitment. */
  commitmentEvidenceFiles?: EvidenceFile[];
  status: CommitmentStatus;
  progressNote: string;
  lastFollowUp: string;
  nextFollowUp: string;
  closureEvidence: string;
  publicUpdate: string;
  evidenceFiles?: EvidenceFile[];
  publicationStatus?: PublicationStatus;
  version?: number;
  createdAt: string;
}

// ── Inputs (what forms send to the service layer) ─────────────────────────────

type SystemFields = 'createdBy' | 'createdAt' | 'updatedBy' | 'updatedAt' | 'publicationStatus';

export type ProjectInput = Omit<Project, 'id' | SystemFields>;
export type UpdateInput = Omit<MonthlyUpdate, 'id' | 'submittedAt' | 'isVerified' | 'version' | SystemFields>;
export type VerificationInput = Omit<Verification, 'id' | SystemFields>;
export type FeedbackInput = Omit<Feedback, 'id' | 'isSafeguarding' | 'dateClosed' | SystemFields>;
export type CommitmentInput = Omit<Commitment, 'id' | 'version' | SystemFields>;

// ── Users, sessions, audit ────────────────────────────────────────────────────

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  lastLoginAt?: string;
}

export interface Session {
  token: string;
  user: User;
}

export interface FieldChange {
  field: string;
  from: unknown;
  to: unknown;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  action: string;
  entity: string;
  entityId: string;
  note?: string;
  changes?: FieldChange[];
}

// ── Public (sanitised) projections ────────────────────────────────────────────

export type PublicProject = Omit<Project, 'createdBy' | 'createdAt' | 'updatedBy' | 'publicationStatus'> & {
  latestVerification: VerificationResult | null;
};

export interface PublicUpdate {
  id: string;
  reportingMonth: string;
  currentStatus: ProjectStatus;
  progressPercent: number;
  amountReleasedToDate: number;
  amountSpentToDate: number;
  peopleReached: number;
  womenGirlsReached: number;
  pwdReached: number;
  mainResult: string;
  isVerified: boolean;
}

export interface PublicVerification {
  id: string;
  verificationDate: string;
  method: VerificationMethod;
  physicalProgressPercent: number;
  financialInfoSighted: boolean;
  qualityAcceptable: boolean;
  result: VerificationResult;
}

export interface PublicCommitment {
  id: string;
  dateMade: string;
  institution: string;
  commitmentMade: string;
  dueDate: string;
  status: CommitmentStatus;
  publicUpdate: string;
}

/** Community voice on the public site: no names, places below LGA, or sources. Summary only with consent. */
export interface PublicFeedbackResponse {
  id: string;
  dateReceived: string;
  category: FeedbackCategory;
  caseStatus: CaseStatus;
  summary: string | null;
  publicResponse: string;
}

export interface PublicProjectDetail {
  project: PublicProject;
  updates: PublicUpdate[];
  verifications: PublicVerification[];
  commitments: PublicCommitment[];
  feedback: PublicFeedbackResponse[];
}
