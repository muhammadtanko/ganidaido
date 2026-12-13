/**
 * Field-level rules from the TOR Data Specification sheet and PRD §8.
 * Forms call these for instant feedback; the mock backend calls the same
 * functions so it rejects bad data exactly like a real server should.
 *
 * `errors` block saving. `warnings` are shown but do not block.
 */
import type {
  CommitmentInput, FeedbackInput, MonthlyUpdate, ProjectInput, UpdateInput, VerificationInput,
  EvidenceFile, CaseStatus,
} from '../types';
import {
  SECTORS, PROJECT_TYPES, PROJECT_STATUSES, VERIFICATION_METHODS, VERIFICATION_RESULTS,
  FEEDBACK_CATEGORIES, FEEDBACK_PRIORITIES, CASE_STATUSES, COMMITMENT_STATUSES,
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
