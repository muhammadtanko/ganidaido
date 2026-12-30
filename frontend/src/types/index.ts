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

// ── GBV referral cases (restricted; never public, exported or aggregated) ─────
// Mirrors the Referral and GBV Case Tracker workbook. No names, contacts or narratives.

export const REPORTING_CHANNELS = ['Direct', 'Community focal', 'Service provider', 'Hotline', 'Other'] as const;
/** GBVIMS incident types; the workbook leaves the category list open. */
export const GBV_CATEGORIES = ['Rape', 'Sexual assault', 'Physical assault', 'Forced marriage', 'Denial of resources or services', 'Psychological or emotional abuse', 'Other or not stated'] as const;
export const AGE_GROUPS = ['Child', 'Adult', 'Unknown or withheld'] as const;
export const URGENCIES = ['Urgent', 'Routine', 'Pending assessment'] as const;
export const CONSENT_STATUSES = ['Recorded', 'Declined', 'Pending', 'Protocol exception'] as const;
export const IMMEDIATE_ACTIONS = ['Pending', 'Action initiated', 'Handed over', 'No immediate action identified'] as const;
/** Closed and Reopened are only ever set by a closure review decision. */
export const REFERRAL_CASE_STATUSES = ['Open', 'In follow-up', 'Closure review', 'Closed', 'Reopened'] as const;
export const EDITABLE_CASE_STATUSES = ['Open', 'In follow-up', 'Closure review'] as const;
export const SERVICE_PATHWAYS = ['Health or SARC', 'Psychosocial', 'Protection or social welfare', 'Legal aid', 'Police', 'Education', 'Other'] as const;
export const REFERRAL_STATUSES = ['Planned', 'Sent', 'Received', 'Service accessed', 'Declined', 'Unavailable', 'Redirected', 'Closed'] as const;

export const JUSTICE_STAGES = ['Legal advice', 'Complaint lodged', 'Investigation', 'Filed', 'Hearing', 'Decision', 'Appeal', 'Other'] as const;
export const COURT_TRACK_STATUSES = ['Pending', 'Active', 'Adjourned', 'Concluded', 'Discontinued'] as const;
/** A case is on a legal pathway once it has a referral to one of these. */
export const LEGAL_PATHWAYS: readonly string[] = ['Legal aid', 'Police'];

/** One court or justice event. No court reference numbers or documents. */
export interface CourtMilestone extends AuditStamp {
  id: string;
  caseId: string;
  eventDate: string;
  stage: (typeof JUSTICE_STAGES)[number];
  outcome: string;
  nextAction: string;
  nextDate: string;
  followUpOwnerCode: string;
  trackStatus: (typeof COURT_TRACK_STATUSES)[number];
}
export type CourtMilestoneInput = Omit<CourtMilestone, 'id' | 'createdBy' | 'createdAt' | 'updatedBy' | 'updatedAt'>;

export const SAFETY_REVIEWED = ['Yes', 'Pending'] as const;
export const SURVIVOR_VIEWS = ['Yes', 'Pending', 'Unsafe or not possible'] as const;
export const REFERRAL_DISPOSITIONS = ['Yes', 'Pending', 'No referrals'] as const;
export const HANDOVERS = ['Agreed', 'Pending', 'None'] as const;
export const CLOSURE_REASONS = ['Goals met', 'Survivor requests closure', 'Agreed transfer', 'Unable to contact per protocol', 'Other per protocol'] as const;
export const CLOSURE_DECISIONS = ['Pending', 'Keep open', 'Approved to close', 'Reopened'] as const;
export const REENTRY_SHARED = ['Yes', 'Pending', 'Unsafe or not possible'] as const;

/** One closure or reopening decision. Only a Pending review can be changed. */
export interface ClosureReview extends AuditStamp {
  id: string;
  caseId: string;
  reviewDate: string;
  safetyReviewed: (typeof SAFETY_REVIEWED)[number];
  survivorViews: (typeof SURVIVOR_VIEWS)[number];
  referralDisposition: (typeof REFERRAL_DISPOSITIONS)[number];
  handover: (typeof HANDOVERS)[number];
  closureReason: (typeof CLOSURE_REASONS)[number] | '';
  decision: (typeof CLOSURE_DECISIONS)[number];
  supervisorCode: string;
  decisionDate: string;
  reentryShared: (typeof REENTRY_SHARED)[number];
}
export type ClosureReviewInput = Omit<ClosureReview, 'id' | 'createdBy' | 'createdAt' | 'updatedBy' | 'updatedAt'>;

export interface ReferralCase extends AuditStamp {
  id: string;
  reportDate: string;
  channel: (typeof REPORTING_CHANNELS)[number];
  /** Blank when recording it would not be safe. */
  lga: string;
  category: (typeof GBV_CATEGORIES)[number];
  ageGroup: (typeof AGE_GROUPS)[number];
  /** Age in whole years; blank when unknown or withheld. Never used in aggregate reports. */
  age: string;
  urgency: (typeof URGENCIES)[number];
  consent: (typeof CONSENT_STATUSES)[number];
  officerCode: string;
  immediateAction: (typeof IMMEDIATE_ACTIONS)[number];
  caseStatus: (typeof REFERRAL_CASE_STATUSES)[number];
  nextReviewDate: string;
  createdById: string;
}

export interface Referral extends AuditStamp {
  id: string;
  caseId: string;
  referralDate: string;
  /** One or more services this referral is for. */
  pathways: (typeof SERVICE_PATHWAYS)[number][];
  servicePointCode: string;
  permission: (typeof CONSENT_STATUSES)[number];
  status: (typeof REFERRAL_STATUSES)[number];
  receiptConfirmedDate: string;
  serviceOutcomeDate: string;
  nextFollowUpDate: string;
  followUpOwnerCode: string;
  nextAction: string;
}

export type ReferralCaseInput = Omit<ReferralCase, 'id' | 'createdById' | 'createdBy' | 'createdAt' | 'updatedBy' | 'updatedAt'>;
export type ReferralInput = Omit<Referral, 'id' | 'createdBy' | 'createdAt' | 'updatedBy' | 'updatedAt'>;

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

// ── Messages from the public ──────────────────────────────────────────────────

/** Sent from the public site. Holds contact details, so it is never published. */
export interface PublicMessage {
  id: string;
  name: string;
  phone: string;
  email: string;
  lga: string;
  message: string;
  /** A published project the visitor picked… */
  projectId?: string;
  projectName?: string;
  /** …or, in their words, one that is not listed. */
  otherProject?: string;
  photos?: PublicPhoto[];
  status: 'New' | 'Handled';
  createdAt: string;
  handledBy?: string;
  handledAt?: string;
}

export interface PublicPhoto { id: string; name: string; size: number }

/** `projectId` is a published project's ID, or 'other' with `otherProject` filled in. */
export type PublicMessageInput = Pick<PublicMessage, 'name' | 'phone' | 'email' | 'lga' | 'message'>
  & { projectId: string; otherProject: string };
