/**
 * Field-level rules from the TOR Data Specification sheet and PRD §8.
 * Forms call these for instant feedback; the mock backend calls the same
 * functions so it rejects bad data exactly like a real server should.
 *
 * `errors` block saving. `warnings` are shown but do not block.
 */
import type {
  CommitmentInput, FeedbackInput, MonthlyUpdate, ProjectInput, UpdateInput, VerificationInput,
  EvidenceFile, CaseStatus, ReferralCaseInput, ReferralInput, CourtMilestoneInput, ClosureReviewInput, ReferralCase, CourtMilestone, PublicMessageInput,
} from '../types';
import {
  SECTORS, PROJECT_TYPES, PROJECT_STATUSES, VERIFICATION_METHODS, VERIFICATION_RESULTS,
  FEEDBACK_CATEGORIES, FEEDBACK_PRIORITIES, CASE_STATUSES, COMMITMENT_STATUSES,
  REPORTING_CHANNELS, GBV_CATEGORIES, AGE_GROUPS, URGENCIES, CONSENT_STATUSES, IMMEDIATE_ACTIONS,
  REFERRAL_CASE_STATUSES, SERVICE_PATHWAYS, REFERRAL_STATUSES, JUSTICE_STAGES, COURT_TRACK_STATUSES,
  SAFETY_REVIEWED, SURVIVOR_VIEWS, REFERRAL_DISPOSITIONS, HANDOVERS, CLOSURE_REASONS, CLOSURE_DECISIONS, REENTRY_SHARED,
} from '../types';

export type FieldErrors = Record<string, string>;

export interface ValidationResult {
  errors: FieldErrors;
  warnings: FieldErrors;
}

const blank = (v: unknown) => v === undefined || v === null || String(v).trim() === '';
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function optionalEmail(e: FieldErrors, key: string, v: unknown) {
  if (!blank(v) && !emailRe.test(String(v).trim())) e[key] = 'Enter a valid email address';
}
function optionalPhone(e: FieldErrors, key: string, v: unknown) {
  if (!blank(v) && !/^[0-9+\s\-().]{7,20}$/.test(String(v).trim())) e[key] = 'Enter a valid phone number';
}
const today = () => new Date().toISOString().slice(0, 10);
const thisMonth = () => today().slice(0, 7);
const hasEvidence = (ref: string | undefined, files: EvidenceFile[] | undefined) =>
  !blank(ref) || (files?.length ?? 0) > 0;

function nonNegative(e: FieldErrors, input: object, keys: string[]) {
  for (const k of keys) {
    const v = (input as Record<string, unknown>)[k];
    if (v === undefined || v === null || (v as unknown) === '') continue;
    if (typeof v !== 'number' || Number.isNaN(v)) e[k] = 'Enter a number';
    else if (v < 0) e[k] = 'Cannot be negative';
  }
}

function percent(e: FieldErrors, key: string, v: unknown) {
  if (typeof v !== 'number' || Number.isNaN(v)) e[key] = 'Enter a number from 0 to 100';
  else if (v < 0 || v > 100) e[key] = 'Must be between 0 and 100';
}

function maxLen(e: FieldErrors, input: object, limits: Record<string, number>) {
  for (const [k, n] of Object.entries(limits)) {
    const v = (input as Record<string, unknown>)[k];
    if (typeof v === 'string' && v.length > n) e[k] = `Keep this under ${n} characters`;
  }
}

function oneOf<T>(e: FieldErrors, key: string, v: unknown, list: readonly T[], label: string) {
  if (blank(v)) e[key] = `${label} is required`;
  else if (!list.includes(v as T)) e[key] = `Choose a valid ${label.toLowerCase()}`;
}

// ── Project ───────────────────────────────────────────────────────────────────

export function validateProject(p: Partial<ProjectInput>, ctx: { lgas?: string[] } = {}): ValidationResult {
  const e: FieldErrors = {};
  const w: FieldErrors = {};
  const name = p.name?.trim() ?? '';
  if (!name) e.name = 'Project name is required';
  else if (name.length < 5 || name.length > 150) e.name = 'Project name must be 5–150 characters';
  oneOf(e, 'sector', p.sector, SECTORS, 'Sector');
  oneOf(e, 'projectType', p.projectType, PROJECT_TYPES, 'Project type');
  oneOf(e, 'currentStatus', p.currentStatus, PROJECT_STATUSES, 'Status');
  if (blank(p.lga)) e.lga = 'LGA / level is required';
  else if (ctx.lgas && ctx.lgas.length && !ctx.lgas.includes(p.lga!)) e.lga = 'Choose an LGA from the approved list';
  if (blank(p.funder)) e.funder = 'Funding institution is required';
  if (blank(p.leadInstitution)) e.leadInstitution = 'Lead institution is required';
  if (blank(p.startDate)) e.startDate = 'Start date is required';
  if (blank(p.expectedEndDate)) e.expectedEndDate = 'Expected end date is required';
  if (p.startDate && p.expectedEndDate && p.expectedEndDate < p.startDate) e.expectedEndDate = 'End date cannot be before start date';
  nonNegative(e, p, ['estimatedCost', 'amountReleased', 'amountSpent']);
  percent(e, 'progressPercent', p.progressPercent ?? 0);
  maxLen(e, p, { shortDescription: 300, ward: 100, primaryBeneficiaries: 300, publicContact: 200, sourceReference: 300 });

  if (!e.amountReleased && (p.amountReleased ?? 0) > (p.estimatedCost ?? 0) && (p.estimatedCost ?? 0) > 0)
    w.amountReleased = 'Released is more than the estimated cost — check the figures';
  if (!e.amountSpent && (p.amountSpent ?? 0) > (p.amountReleased ?? 0))
    w.amountSpent = 'Spent is more than the amount released — check the figures';
  if (p.currentStatus === 'Completed' && (p.progressPercent ?? 0) < 100)
    w.progressPercent = 'Status is Completed but progress is under 100%';

  optionalEmail(e, 'contractorEmail', p.contractorEmail);
  optionalPhone(e, 'contractorPhone', p.contractorPhone);
  optionalEmail(e, 'leadContactEmail', p.leadContactEmail);
  optionalPhone(e, 'leadContactPhone', p.leadContactPhone);

  return { errors: e, warnings: w };
}

// ── Monthly update ────────────────────────────────────────────────────────────

export function validateUpdate(
  u: Partial<UpdateInput>,
  ctx: { existing?: MonthlyUpdate[]; editingId?: string } = {},
): ValidationResult {
  const e: FieldErrors = {};
  const w: FieldErrors = {};
  if (blank(u.projectId)) e.projectId = 'Project is required';
  if (blank(u.reportingMonth)) e.reportingMonth = 'Reporting month is required';
  else if (!/^\d{4}-\d{2}$/.test(u.reportingMonth!)) e.reportingMonth = 'Use the format YYYY-MM';
  else if (u.reportingMonth! > thisMonth()) e.reportingMonth = 'Reporting month cannot be in the future';
  if (blank(u.officer)) e.officer = 'Reporting officer is required';
  if (blank(u.activitiesCompleted)) e.activitiesCompleted = 'Describe the activities completed';
  oneOf(e, 'currentStatus', u.currentStatus, PROJECT_STATUSES, 'Status');
  percent(e, 'progressPercent', u.progressPercent ?? 0);
  nonNegative(e, u, ['amountReleasedToDate', 'amountSpentToDate', 'peopleReached', 'womenGirlsReached', 'pwdReached']);
  maxLen(e, u, { activitiesCompleted: 2000, mainResult: 1000, mainChallenge: 1000, nextAction: 500, evidenceReference: 300 });

  const people = u.peopleReached ?? 0;
  if (!e.womenGirlsReached && (u.womenGirlsReached ?? 0) > people) e.womenGirlsReached = 'Cannot be more than total people reached';
  if (!e.pwdReached && (u.pwdReached ?? 0) > people) e.pwdReached = 'Cannot be more than total people reached';

  // One update per project per month (PRD §8 rule 7). Resubmission = edit the existing record.
  if (u.projectId && u.reportingMonth && ctx.existing) {
    const dup = ctx.existing.find(x => x.projectId === u.projectId && x.reportingMonth === u.reportingMonth && x.id !== ctx.editingId);
    if (dup) e.reportingMonth = `An update for this project and month already exists (${dup.id}). Edit that record to resubmit.`;

    const prior = ctx.existing
      .filter(x => x.projectId === u.projectId && x.reportingMonth < u.reportingMonth! && x.id !== ctx.editingId)
      .sort((a, b) => b.reportingMonth.localeCompare(a.reportingMonth))[0];
    if (prior && (u.progressPercent ?? 0) < prior.progressPercent)
      w.progressPercent = `Progress is cumulative — last month was ${prior.progressPercent}%`;
    if (prior && (u.amountSpentToDate ?? 0) < prior.amountSpentToDate)
      w.amountSpentToDate = 'Spend to date is cumulative and is lower than last month';
  }
  if ((u.amountSpentToDate ?? 0) > (u.amountReleasedToDate ?? 0) && !e.amountSpentToDate)
    w.amountSpentToDate = w.amountSpentToDate ?? 'Spent is more than released — check the figures';
  return { errors: e, warnings: w };
}

// ── Verification ──────────────────────────────────────────────────────────────

export function validateVerification(v: Partial<VerificationInput>): ValidationResult {
  const e: FieldErrors = {};
  const w: FieldErrors = {};
  if (blank(v.projectId)) e.projectId = 'Project is required';
  if (blank(v.verificationDate)) e.verificationDate = 'Verification date is required';
  else if (v.verificationDate! > today()) e.verificationDate = 'Date cannot be in the future';
  if (blank(v.verifierName)) e.verifierName = 'Verifier name is required';
  oneOf(e, 'method', v.method, VERIFICATION_METHODS, 'Method');
  oneOf(e, 'result', v.result, VERIFICATION_RESULTS, 'Result');
  percent(e, 'physicalProgressPercent', v.physicalProgressPercent ?? 0);
  nonNegative(e, v, ['communityMembersConsulted']);
  maxLen(e, v, { expectedVsObserved: 2000, keyGapConcern: 1000, correctiveActionRequired: 1000, evidenceReference: 300 });
  // Hard rule (PRD §8 rule 3)
  if (v.result === 'Verified' && !hasEvidence(v.evidenceReference, v.evidenceFiles))
    e.result = 'A result of "Verified" needs an evidence reference or an uploaded file';
  if (v.result === 'Verified' && v.method !== 'Site Visit' && !v.financialInfoSighted)
    w.result = 'Verified without a site visit or sighted financial information — confirm this is intended';
  return { errors: e, warnings: w };
}

// ── Feedback ──────────────────────────────────────────────────────────────────

export function validateFeedback(f: Partial<FeedbackInput>): ValidationResult {
  const e: FieldErrors = {};
  const w: FieldErrors = {};
  if (blank(f.projectId)) e.projectId = 'Project is required';
  if (blank(f.dateReceived)) e.dateReceived = 'Date received is required';
  else if (f.dateReceived! > today()) e.dateReceived = 'Date cannot be in the future';
  if (blank(f.lga)) e.lga = 'LGA is required';
  if (blank(f.community)) e.community = 'Community is required';
  oneOf(e, 'category', f.category, FEEDBACK_CATEGORIES, 'Category');
  oneOf(e, 'priority', f.priority, FEEDBACK_PRIORITIES, 'Priority');
  oneOf(e, 'caseStatus', f.caseStatus, CASE_STATUSES, 'Case status');
  if (blank(f.summary)) e.summary = 'Summary is required';
  maxLen(e, f, { summary: 2000, actionTaken: 1000, publicResponse: 500, community: 120, sourceGroup: 120 });
  const status = f.caseStatus as CaseStatus | undefined;
  if (status === 'Referred' && blank(f.assignedTo)) e.assignedTo = 'Say who the case was referred to';
  if (status === 'Closed' && blank(f.actionTaken)) e.actionTaken = 'Record the action taken before closing';
  if (f.category === 'Safeguarding Concern' && f.priority !== 'Critical' && f.priority !== 'High')
    w.priority = 'Safeguarding concerns are usually High or Critical priority';
  return { errors: e, warnings: w };
}

// ── Commitment ────────────────────────────────────────────────────────────────

export function validateCommitment(c: Partial<CommitmentInput>): ValidationResult {
  const e: FieldErrors = {};
  const w: FieldErrors = {};
  if (blank(c.projectId)) e.projectId = 'Project is required';
  if (blank(c.dateMade)) e.dateMade = 'Date made is required';
  if (blank(c.institution)) e.institution = 'Name the responsible institution';
  if (blank(c.commitmentMade)) e.commitmentMade = 'Describe the commitment';
  if (blank(c.dueDate)) e.dueDate = 'Due date is required';
  else if (c.dateMade && c.dueDate! < c.dateMade) e.dueDate = 'Due date cannot be before the date it was made';
  if (c.lastFollowUp && c.nextFollowUp && c.nextFollowUp < c.lastFollowUp)
    e.nextFollowUp = 'Next follow-up cannot be before the last one';
  oneOf(e, 'status', c.status, COMMITMENT_STATUSES, 'Status');
  maxLen(e, c, { commitmentMade: 1000, progressNote: 1000, publicUpdate: 500, closureEvidence: 300, evidenceOfCommitment: 300 });
  // Hard rule (PRD §8 rule 4)
  if (c.status === 'Completed' && !hasEvidence(c.closureEvidence, c.evidenceFiles))
    e.status = 'A commitment cannot be Completed without closure evidence (a reference or an uploaded file)';
  if (c.status !== 'Completed' && c.status !== 'Cancelled' && c.dueDate && c.dueDate < today() && c.status !== 'Overdue')
    w.status = 'The due date has passed — consider marking this Overdue';
  return { errors: e, warnings: w };
}

export const hasErrors = (r: ValidationResult) => Object.keys(r.errors).length > 0;

// ── GBV referrals ─────────────────────────────────────────────────────────────

/** Codes may not contain spaces, so a person's full name cannot be typed into one. */
function code(e: FieldErrors, key: string, value: unknown, label: string) {
  if (blank(value)) e[key] = `${label} is required`;
  else if (!/^[A-Za-z0-9-]{2,20}$/.test(String(value))) e[key] = 'Use a code: 2–20 letters, numbers or hyphens. No names.';
}

export function validateReferralCase(c: Partial<ReferralCaseInput>, ctx: { lgas?: string[] } = {}): ValidationResult {
  const e: FieldErrors = {};
  if (blank(c.reportDate)) e.reportDate = 'Report date is required';
  else if (c.reportDate! > today()) e.reportDate = 'Report date cannot be in the future';
  oneOf(e, 'channel', c.channel, REPORTING_CHANNELS, 'Reporting channel');
  oneOf(e, 'category', c.category, GBV_CATEGORIES, 'Category');
  oneOf(e, 'ageGroup', c.ageGroup, AGE_GROUPS, 'Age group');
  if (!blank(c.age)) {
    if (!/^\d{1,3}$/.test(c.age!) || Number(c.age) > 120) e.age = 'Enter the age in whole years, 0 to 120';
    else if (c.ageGroup !== (Number(c.age) < 18 ? 'Child' : 'Adult'))
      e.age = `Age ${Number(c.age)} needs the age group “${Number(c.age) < 18 ? 'Child' : 'Adult'}”`;
  }
  oneOf(e, 'urgency', c.urgency, URGENCIES, 'Urgency');
  oneOf(e, 'consent', c.consent, CONSENT_STATUSES, 'Consent status');
  oneOf(e, 'immediateAction', c.immediateAction, IMMEDIATE_ACTIONS, 'Immediate action');
  oneOf(e, 'caseStatus', c.caseStatus, REFERRAL_CASE_STATUSES, 'Case status');
  code(e, 'officerCode', c.officerCode, 'Officer code');
  if (!blank(c.lga) && ctx.lgas?.length && !ctx.lgas.includes(c.lga!)) e.lga = 'Choose an LGA from the approved list';
  if (!blank(c.nextReviewDate) && !blank(c.reportDate) && c.nextReviewDate! < c.reportDate!) e.nextReviewDate = 'Cannot be before the report date';
  return { errors: e, warnings: {} };
}

export function validateReferral(r: Partial<ReferralInput>): ValidationResult {
  const e: FieldErrors = {};
  if (blank(r.referralDate)) e.referralDate = 'Referral date is required';
  else if (r.referralDate! > today()) e.referralDate = 'Referral date cannot be in the future';
  if (!r.pathways?.length) e.pathways = 'Choose at least one service pathway';
  else if (r.pathways.some(p => !SERVICE_PATHWAYS.includes(p))) e.pathways = 'Choose service pathways from the list';
  oneOf(e, 'permission', r.permission, CONSENT_STATUSES, 'Permission to share');
  oneOf(e, 'status', r.status, REFERRAL_STATUSES, 'Referral status');
  code(e, 'servicePointCode', r.servicePointCode, 'Service point code');
  code(e, 'followUpOwnerCode', r.followUpOwnerCode, 'Follow-up owner code');
  const shared = ['Sent', 'Received', 'Service accessed', 'Redirected'].includes(r.status ?? '');
  if (shared && r.permission !== 'Recorded' && r.permission !== 'Protocol exception')
    e.status = 'Permission to share must be recorded before a referral is sent';
  if (['Received', 'Service accessed'].includes(r.status ?? '') && blank(r.receiptConfirmedDate))
    e.receiptConfirmedDate = 'Enter the date receipt was confirmed';
  if (r.status === 'Service accessed' && blank(r.serviceOutcomeDate))
    e.serviceOutcomeDate = 'Enter the service outcome date';
  for (const k of ['receiptConfirmedDate', 'serviceOutcomeDate', 'nextFollowUpDate'] as const)
    if (!blank(r[k]) && !blank(r.referralDate) && r[k]! < r.referralDate!) e[k] = 'Cannot be before the referral date';
  maxLen(e, r, { nextAction: 120 });
  return { errors: e, warnings: {} };
}

export function validateCourtMilestone(m: Partial<CourtMilestoneInput>): ValidationResult {
  const e: FieldErrors = {};
  if (blank(m.eventDate)) e.eventDate = 'Event date is required';
  else if (m.eventDate! > today()) e.eventDate = 'Event date cannot be in the future';
  oneOf(e, 'stage', m.stage, JUSTICE_STAGES, 'Justice stage');
  oneOf(e, 'trackStatus', m.trackStatus, COURT_TRACK_STATUSES, 'Court track status');
  code(e, 'followUpOwnerCode', m.followUpOwnerCode, 'Follow-up owner code');
  if (!blank(m.nextDate) && !blank(m.eventDate) && m.nextDate! < m.eventDate!) e.nextDate = 'Cannot be before the event date';
  maxLen(e, m, { outcome: 120, nextAction: 120 });
  return { errors: e, warnings: {} };
}

export function latestMilestone(milestones: CourtMilestone[]): CourtMilestone | undefined {
  return [...milestones].sort((a, b) => `${a.eventDate}${a.createdAt}`.localeCompare(`${b.eventDate}${b.createdAt}`)).pop();
}

/** A court matter is open while the latest milestone is neither concluded nor discontinued. */
export function hasOpenCourtMatter(milestones: CourtMilestone[]): boolean {
  const latest = latestMilestone(milestones);
  return !!latest && !['Concluded', 'Discontinued'].includes(latest.trackStatus);
}

export function validateClosureReview(r: Partial<ClosureReviewInput>, ctx: {
  caseStatus: ReferralCase['caseStatus']; hasReferrals: boolean; openCourtMatter: boolean;
}): ValidationResult {
  const e: FieldErrors = {};
  if (blank(r.reviewDate)) e.reviewDate = 'Review date is required';
  else if (r.reviewDate! > today()) e.reviewDate = 'Review date cannot be in the future';
  oneOf(e, 'safetyReviewed', r.safetyReviewed, SAFETY_REVIEWED, 'Safety and support');
  oneOf(e, 'survivorViews', r.survivorViews, SURVIVOR_VIEWS, 'Survivor views');
  oneOf(e, 'referralDisposition', r.referralDisposition, REFERRAL_DISPOSITIONS, 'Referral disposition');
  oneOf(e, 'handover', r.handover, HANDOVERS, 'Handover');
  oneOf(e, 'decision', r.decision, CLOSURE_DECISIONS, 'Decision');
  oneOf(e, 'reentryShared', r.reentryShared, REENTRY_SHARED, 'Re-entry route');
  if (!blank(r.closureReason)) oneOf(e, 'closureReason', r.closureReason, CLOSURE_REASONS, 'Closure reason');
  if (!blank(r.supervisorCode)) code(e, 'supervisorCode', r.supervisorCode, 'Supervisor code');

  if (r.referralDisposition === 'No referrals' && ctx.hasReferrals) e.referralDisposition = 'This case has referrals';
  if (ctx.caseStatus === 'Closed' && r.decision !== 'Reopened') e.decision = 'A closed case can only be reopened';
  if (ctx.caseStatus !== 'Closed' && r.decision === 'Reopened') e.decision = 'Only a closed case can be reopened';

  if (r.decision && r.decision !== 'Pending') {
    if (blank(r.decisionDate)) e.decisionDate = 'Decision date is required';
    else if (r.decisionDate! > today()) e.decisionDate = 'Decision date cannot be in the future';
    else if (!blank(r.reviewDate) && r.decisionDate! < r.reviewDate!) e.decisionDate = 'Cannot be before the review date';
  }
  if (r.decision === 'Approved to close') {
    if (r.safetyReviewed !== 'Yes') e.safetyReviewed = 'Review safety and support before closing';
    if (r.survivorViews === 'Pending') e.survivorViews = 'Consider the survivor’s views, or record that it is unsafe or not possible';
    if (r.referralDisposition === 'Pending') e.referralDisposition = 'Agree what happens to each referral';
    if (r.handover === 'Pending') e.handover = 'Agree the handover, or record none';
    if (ctx.openCourtMatter && r.handover !== 'Agreed') e.handover = 'A court matter is still open, so a handover must be agreed';
    if (blank(r.closureReason)) e.closureReason = 'Closure reason is required';
    if (blank(r.supervisorCode)) e.supervisorCode = 'Supervisor code is required';
    if (r.reentryShared === 'Pending') e.reentryShared = 'Share how to return, or record that it is unsafe or not possible';
  }
  return { errors: e, warnings: {} };
}

// ── Messages from the public ──────────────────────────────────────────────────

export function validatePublicMessage(m: Partial<PublicMessageInput>, ctx: { lgas?: string[] } = {}): ValidationResult {
  const e: FieldErrors = {};
  if (blank(m.name)) e.name = 'Enter your name';
  if (blank(m.phone) && blank(m.email)) e.phone = 'Give a phone number or an email so we can reach you';
  optionalPhone(e, 'phone', m.phone);
  optionalEmail(e, 'email', m.email);
  if (blank(m.lga)) e.lga = 'Choose your LGA';
  else if (ctx.lgas && !ctx.lgas.includes(m.lga!)) e.lga = 'Choose an LGA from the list';
  if (blank(m.projectId)) e.projectId = 'Choose a project, or “not in this list”';
  else if (m.projectId === 'other' && blank(m.otherProject)) e.otherProject = 'Name the project';
  if (blank(m.message)) e.message = 'Write your feedback';
  maxLen(e, m, { name: 120, email: 160, otherProject: 160, message: 2000 });
  return { errors: e, warnings: {} };
}
