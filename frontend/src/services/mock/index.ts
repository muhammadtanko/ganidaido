/**
 * Mock backend. Behaves like the real server should: checks the session and
 * role on every call, validates input with the shared rules, applies system
 * rules (IDs, safeguarding, figure sync, versioning) and writes the audit log.
 * Anything enforced here must also be enforced by the real backend.
 */
import { suppressSection } from '../suppress';
import {
  LEGAL_PATHWAYS, EDITABLE_CASE_STATUSES, GBV_CATEGORIES, AGE_GROUPS, REPORTING_CHANNELS, URGENCIES,
  REFERRAL_CASE_STATUSES, SERVICE_PATHWAYS, REFERRAL_STATUSES, COURT_TRACK_STATUSES,
} from '../../types';
import type { Api, AuditQuery } from '../contract';
import { ApiError } from '../errors';
import { getToken, setToken, clearToken } from '../session';
import { db, persist, nextSeq, resetDb } from './db';
import { putBlob, getBlob, clearBlobs } from './evidenceStore';
import { MOCK_PASSWORD } from '../../data/mock';
import { ALLOWED_EVIDENCE_TYPES, ALLOWED_EVIDENCE_LABEL, MAX_EVIDENCE_MB, PUBLIC_PHOTO_TYPES, MAX_PUBLIC_PHOTOS, MAX_PUBLIC_PHOTO_MB } from '../../config/evidence';
import { computeLgaStats } from '../../utils/lgaStats';
import { roleCan, allowedTransitions, type Action } from '../../auth/permissions';
import {
  validateProject, validateUpdate, validateVerification, validateFeedback, validateCommitment,
  validateReferralCase, validateReferral, validateCourtMilestone, validateClosureReview, validatePublicMessage, hasOpenCourtMatter, latestMilestone, hasErrors, type ValidationResult,
} from '../../validation';
import type {
  AuditEntry, Commitment, EntityKind, EvidenceFile, Feedback, FieldChange, MonthlyUpdate, Project,
  PublicationStatus, PublicProject, ClosureReview, ClosureReviewInput, CourtMilestone, Referral, ReferralCase, Sector, User, Verification,
} from '../../types';

// ── Infrastructure ────────────────────────────────────────────────────────────

const LATENCY_MS = 180;
const delay = <T>(value: T): Promise<T> =>
  new Promise(resolve => setTimeout(() => resolve(value), LATENCY_MS + Math.random() * 120));

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const nowIso = () => new Date().toISOString();


function currentUser(): User {
  const token = getToken();
  const id = token?.startsWith('mock.') ? token.split('.')[1] : null;
  const user = id ? db().users.find(u => u.id === id) : undefined;
  if (!user) throw new ApiError(401, 'Your session has ended. Please sign in again.');
  if (!user.active) throw new ApiError(401, 'This account has been deactivated.');
  return user;
}

function requireAction(action: Action): User {
  const user = currentUser();
  if (!roleCan(user.role, action)) throw new ApiError(403, `Your role (${user.role}) is not allowed to do this.`);
  return user;
}

function check(result: ValidationResult) {
  if (hasErrors(result)) throw new ApiError(422, 'Please fix the highlighted fields.', result.errors);
}

function audit(user: User | { name: string; role: string }, action: string, entity: string, entityId: string, extra: { note?: string; changes?: FieldChange[] } = {}) {
  const entry: AuditEntry = {
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: nowIso(),
    user: user.name,
    role: user.role,
    action,
    entity,
    entityId,
    ...extra,
  };
  db().audit.push(entry);
}

const IGNORED_DIFF_FIELDS = new Set(['updatedAt', 'updatedBy', 'version', 'evidenceFiles']);

function diff(before: object, after: object): FieldChange[] {
  const b = before as Record<string, unknown>;
  const a = after as Record<string, unknown>;
  const changes: FieldChange[] = [];
  for (const k of new Set([...Object.keys(b), ...Object.keys(a)])) {
    if (IGNORED_DIFF_FIELDS.has(k)) continue;
    if (JSON.stringify(b[k]) !== JSON.stringify(a[k])) changes.push({ field: k, from: b[k] ?? null, to: a[k] ?? null });
  }
  const bf = (b.evidenceFiles as EvidenceFile[] | undefined)?.map(f => f.name).join(', ') ?? '';
  const af = (a.evidenceFiles as EvidenceFile[] | undefined)?.map(f => f.name).join(', ') ?? '';
  if (bf !== af) changes.push({ field: 'evidenceFiles', from: bf || null, to: af || null });
  return changes;
}

/** Strip fields the client is never allowed to set directly. */
function clientFields<T extends object>(input: T): T {
  const copy = { ...input } as Record<string, unknown>;
  for (const k of ['id', 'createdBy', 'createdAt', 'updatedBy', 'updatedAt', 'publicationStatus', 'isVerified', 'isSafeguarding', 'version', 'submittedAt', 'dateClosed']) delete copy[k];
  return copy as T;
}

/** Random so that an ID says nothing about order, date or place. */
function randomId(prefix: string) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return `${prefix}-${Array.from(crypto.getRandomValues(new Uint8Array(6)), n => alphabet[n % alphabet.length]).join('')}`;
}

/** Cases the user may not see are reported as missing, not forbidden. */
function requireCase(user: User, id: string): ReferralCase {
  const c = db().referralCases.find(x => x.id === id);
  if (!c || (c.createdById !== user.id && !roleCan(user.role, 'view:all-referrals'))) notFound('Case', id);
  return c;
}

function requireOpenCase(c: ReferralCase) {
  if (c.caseStatus === 'Closed') throw new ApiError(409, 'This case is closed. Reopen it before making changes.');
}

/** Closed and Reopened come only from a closure review decision. */
function requireManualStatus(next: ReferralCase['caseStatus'], current?: ReferralCase['caseStatus']) {
  if (next !== current && !(EDITABLE_CASE_STATUSES as readonly string[]).includes(next))
    throw new ApiError(409, 'Cases are closed or reopened through a closure review.');
}

/** Checks a review against the case, then applies its decision to the case status. */
function applyClosureReview(user: User, c: ReferralCase, data: ClosureReviewInput) {
  if (data.decision === 'Approved to close') requireAction('approve:closures');
  check(validateClosureReview(data, {
    caseStatus: c.caseStatus,
    hasReferrals: db().referrals.some(r => r.caseId === c.id),
    openCourtMatter: hasOpenCourtMatter(db().courtMilestones.filter(x => x.caseId === c.id)),
  }));
  const next = data.decision === 'Approved to close' ? 'Closed'
    : data.decision === 'Reopened' ? 'Reopened'
    : data.decision === 'Pending' ? 'Closure review'
    : c.caseStatus === 'Closure review' ? 'In follow-up' : c.caseStatus;
  if (next !== c.caseStatus) Object.assign(c, { caseStatus: next, updatedAt: nowIso(), updatedBy: user.name });
}

function notFound(what: string, id: string): never {
  throw new ApiError(404, `${what} ${id} was not found.`);
}

/**
 * Editing an Approved or Published record sends it back to Review so changes to
 * public data are always re-approved. Returns the note to log, if any.
 */
function reopenIfLocked(record: { publicationStatus?: PublicationStatus }): string | undefined {
  if (record.publicationStatus === 'Approved' || record.publicationStatus === 'Published') {
    const was = record.publicationStatus;
    record.publicationStatus = 'Review';
    return `Edited while ${was} — returned to Review for re-approval`;
  }
  return undefined;
}

const SECTOR_CODE: Record<Sector, string> = { Education: 'EDU', Health: 'HLT', Environment: 'ENV', 'Social Protection': 'SP' };
const projectSuffix = (projectId: string) => projectId.replace(/^GDI-/, '');

function requireProject(id: string): Project {
  return db().projects.find(p => p.id === id) ?? notFound('Project', id);
}

// ── System rules triggered by the workflow ────────────────────────────────────

/** When an update is approved/published and is the latest one, copy its figures onto the project register. */
function syncProjectFromUpdate(update: MonthlyUpdate, user: User) {
  const d = db();
  const project = d.projects.find(p => p.id === update.projectId);
  if (!project) return;
  const latest = d.updates
    .filter(u => u.projectId === update.projectId && (u.publicationStatus === 'Approved' || u.publicationStatus === 'Published'))
    .sort((a, b) => b.reportingMonth.localeCompare(a.reportingMonth))[0];
  if (latest?.id !== update.id) return;
  const before = clone(project);
  project.progressPercent = update.progressPercent;
  project.currentStatus = update.currentStatus;
  project.amountReleased = update.amountReleasedToDate;
  project.amountSpent = update.amountSpentToDate;
  const changes = diff(before, project);
  if (!changes.length) return;
  project.updatedAt = nowIso();
  project.updatedBy = 'System';
  audit({ name: 'System', role: `on behalf of ${user.name}` }, `Synced figures from ${update.id}`, 'Project', project.id, { changes });
}

/** An approved "Verified" verification marks that project's updates up to its month as verified. */
function markUpdatesVerified(v: Verification, user: User) {
  if (v.result !== 'Verified') return;
  const month = v.verificationDate.slice(0, 7);
  const marked: string[] = [];
  for (const u of db().updates) {
    if (u.projectId === v.projectId && u.reportingMonth <= month && !u.isVerified) {
      u.isVerified = true;
      marked.push(u.id);
    }
  }
  if (marked.length) audit({ name: 'System', role: `on behalf of ${user.name}` }, `Marked verified by ${v.id}`, 'Update', marked.join(', '));
}

// ── Public projections ────────────────────────────────────────────────────────

function latestPublishedVerification(projectId: string) {
  return db().verifications
    .filter(v => v.projectId === projectId && v.publicationStatus === 'Published')
    .sort((a, b) => b.verificationDate.localeCompare(a.verificationDate))[0];
}

function toPublicProject(p: Project): PublicProject {
  return {
    id: p.id, name: p.name, shortDescription: p.shortDescription, sector: p.sector, projectType: p.projectType,
    leadInstitution: p.leadInstitution, funder: p.funder, lga: p.lga, ward: p.ward,
    estimatedCost: p.estimatedCost, amountReleased: p.amountReleased, amountSpent: p.amountSpent,
    startDate: p.startDate, expectedEndDate: p.expectedEndDate, currentStatus: p.currentStatus,
    primaryBeneficiaries: p.primaryBeneficiaries, publicContact: p.publicContact, sourceReference: p.sourceReference,
    updatedAt: p.updatedAt, progressPercent: p.progressPercent,
    latestVerification: latestPublishedVerification(p.id)?.result ?? null,
  };
}

// ── The API ───────────────────────────────────────────────────────────────────

export const mockApi: Api = {
  auth: {
    async login(email, password) {
      const user = db().users.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
      if (!user || password !== MOCK_PASSWORD) {
        await delay(null);
        throw new ApiError(401, 'Email or password is incorrect.');
      }
      if (!user.active) throw new ApiError(401, 'This account has been deactivated. Contact an administrator.');
      user.lastLoginAt = nowIso();
      const token = `mock.${user.id}.${Math.random().toString(36).slice(2)}`;
      setToken(token);
      audit(user, 'Signed in', 'Session', user.id);
      persist();
      return delay({ token, user: clone(user) });
    },
    async logout() {
      try {
        const user = currentUser();
        audit(user, 'Signed out', 'Session', user.id);
        persist();
      } catch { /* already signed out */ }
      clearToken();
      return delay(undefined);
    },
    async me() {
      return delay(clone(currentUser()));
    },
  },

  users: {
    async list() {
      requireAction('manage:users');
      return delay(clone(db().users));
    },
    async create(input) {
      const actor = requireAction('manage:users');
      const d = db();
      const errors: Record<string, string> = {};
      if (!input.name?.trim()) errors.name = 'Name is required';
      if (!/^\S+@\S+\.\S+$/.test(input.email ?? '')) errors.email = 'Enter a valid email address';
      if (d.users.some(u => u.email.toLowerCase() === input.email.toLowerCase())) errors.email = 'A user with this email already exists';
      if (Object.keys(errors).length) throw new ApiError(422, 'Please fix the highlighted fields.', errors);
      const user: User = { id: `usr-${String(nextSeq('usr', d.users.map(u => u.id))).padStart(3, '0')}`, name: input.name.trim(), email: input.email.trim(), role: input.role, active: true };
      d.users.push(user);
      audit(actor, `Created user (${user.role})`, 'User', user.id);
      persist();
      return delay(clone(user));
    },
    async update(id, patch) {
      const actor = requireAction('manage:users');
      const d = db();
      const user = d.users.find(u => u.id === id) ?? notFound('User', id);
      const after = { ...user, ...patch };
      const activeAdmins = d.users.filter(u => u.role === 'Administrator' && u.active && u.id !== id).length;
      if (user.role === 'Administrator' && (after.role !== 'Administrator' || !after.active) && activeAdmins === 0)
        throw new ApiError(409, 'There must always be at least one active Administrator.');
      if (id === actor.id && patch.active === false) throw new ApiError(409, 'You cannot deactivate your own account.');
      const changes = diff(user, after);
      Object.assign(user, patch);
      audit(actor, 'Updated user', 'User', id, { changes });
      persist();
      return delay(clone(user));
    },
  },

  reference: {
    async lgas() {
      return delay([...db().lgas]);
    },
    async saveLgas(lgas) {
      const actor = requireAction('manage:reference');
      const cleaned = [...new Set(lgas.map(l => l.trim()).filter(Boolean))];
      if (!cleaned.length) throw new ApiError(422, 'The LGA list cannot be empty.');
      const inUse = new Set(db().projects.map(p => p.lga));
      const removedInUse = db().lgas.filter(l => !cleaned.includes(l) && inUse.has(l));
      if (removedInUse.length) throw new ApiError(409, `Cannot remove LGAs that projects still use: ${removedInUse.join(', ')}`);
      const changes = diff({ lgas: db().lgas }, { lgas: cleaned });
      db().lgas = cleaned;
      audit(actor, 'Updated LGA list', 'Reference', 'lgas', { changes });
      persist();
      return delay([...cleaned]);
    },
  },

  projects: {
    async list() {
      requireAction('view:internal');
      return delay(clone(db().projects));
    },
    async get(id) {
      requireAction('view:internal');
      return delay(clone(requireProject(id)));
    },
    async create(input) {
      const user = requireAction('create:project');
      const d = db();
      const data = clientFields(input);
      check(validateProject(data, { lgas: d.lgas }));
      const code = SECTOR_CODE[data.sector];
      const prefix = `GDI-${code}`;
      const id = `${prefix}-${String(nextSeq(prefix, d.projects.map(p => p.id))).padStart(3, '0')}`;
      if (d.projects.some(p => p.id === id)) throw new ApiError(409, `Project ID ${id} already exists.`);
      const ts = nowIso();
      const project: Project = { ...data, id, publicationStatus: 'Draft', createdBy: user.name, createdAt: ts, updatedAt: ts, updatedBy: user.name };
      d.projects.push(project);
      audit(user, 'Created project', 'Project', id);
      persist();
      return delay(clone(project));
    },
    async update(id, patch) {
      const user = requireAction('edit:project');
      const d = db();
      const project = requireProject(id);
      const data = clientFields(patch);
      const merged = { ...project, ...data };
      check(validateProject(merged, { lgas: d.lgas }));
      const before = clone(project);
      Object.assign(project, data);
      const note = reopenIfLocked(project);
      project.updatedAt = nowIso();
      project.updatedBy = user.name;
      audit(user, 'Updated project', 'Project', id, { changes: diff(before, project), note });
      persist();
      return delay(clone(project));
    },
    async remove(id) {
      const user = requireAction('delete:project');
      const d = db();
      const project = requireProject(id);
      if (project.publicationStatus !== 'Draft' && project.publicationStatus !== 'Rejected')
        throw new ApiError(409, 'Only Draft or Rejected projects can be deleted. Unpublish it first.');
      const linked = d.updates.some(u => u.projectId === id) || d.verifications.some(v => v.projectId === id)
        || d.feedback.some(f => f.projectId === id) || d.commitments.some(c => c.projectId === id);
      if (linked) throw new ApiError(409, 'This project has linked updates, verifications, feedback or commitments and cannot be deleted.');
      d.projects = d.projects.filter(p => p.id !== id);
      audit(user, 'Deleted project', 'Project', id, { note: project.name });
      persist();
      return delay(undefined);
    },
  },

  updates: {
    async list(params) {
      requireAction('view:internal');
      const rows = db().updates.filter(u => !params?.projectId || u.projectId === params.projectId);
      return delay(clone(rows));
    },
    async create(input) {
      const user = requireAction('create:update');
      const d = db();
      const data = clientFields(input);
      requireProject(data.projectId);
      check(validateUpdate(data, { existing: d.updates }));
      const id = `UPD-${projectSuffix(data.projectId)}-${data.reportingMonth}`;
      if (d.updates.some(u => u.id === id)) throw new ApiError(409, `Update ${id} already exists.`);
      const ts = nowIso();
      const update: MonthlyUpdate = {
        ...data, id, evidenceFiles: data.evidenceFiles ?? [], publicationStatus: 'Draft', isVerified: false, version: 1,
        submittedAt: ts, createdBy: user.name, createdAt: ts,
      };
      d.updates.push(update);
      audit(user, 'Submitted monthly update', 'Update', id);
      persist();
      return delay(clone(update));
    },
    async update(id, patch) {
      const user = requireAction('edit:update');
      const d = db();
      const update = d.updates.find(u => u.id === id) ?? notFound('Update', id);
      const data = clientFields(patch);
      // Project and month identify the record; they cannot change on resubmission.
      delete (data as Partial<MonthlyUpdate>).projectId;
      delete (data as Partial<MonthlyUpdate>).reportingMonth;
      check(validateUpdate({ ...update, ...data }, { existing: d.updates, editingId: id }));
      const before = clone(update);
      Object.assign(update, data);
      const note = reopenIfLocked(update);
      update.version = (update.version ?? 1) + 1;
      update.isVerified = false; // figures changed — needs verifying again
      update.updatedAt = nowIso();
      update.updatedBy = user.name;
      audit(user, `Resubmitted update (v${update.version})`, 'Update', id, { changes: diff(before, update), note });
      persist();
      return delay(clone(update));
    },
  },

  verifications: {
    async list(params) {
      requireAction('view:internal');
      return delay(clone(db().verifications.filter(v => !params?.projectId || v.projectId === params.projectId)));
    },
    async create(input) {
      const user = requireAction('create:verification');
      const d = db();
      const data = clientFields(input);
      requireProject(data.projectId);
      check(validateVerification(data));
      const prefix = `VER-${projectSuffix(data.projectId)}`;
      const id = `${prefix}-${String(nextSeq(prefix, d.verifications.map(v => v.id))).padStart(3, '0')}`;
      const ts = nowIso();
      const v: Verification = { ...data, id, evidenceFiles: data.evidenceFiles ?? [], publicationStatus: 'Draft', createdBy: user.name, createdAt: ts };
      d.verifications.push(v);
      audit(user, `Recorded verification (${v.result})`, 'Verification', id);
      persist();
      return delay(clone(v));
    },
    async update(id, patch) {
      const user = requireAction('edit:verification');
      const v = db().verifications.find(x => x.id === id) ?? notFound('Verification', id);
      const data = clientFields(patch);
      delete (data as Partial<Verification>).projectId;
      check(validateVerification({ ...v, ...data }));
      const before = clone(v);
      Object.assign(v, data);
      const note = reopenIfLocked(v);
      v.updatedAt = nowIso();
      v.updatedBy = user.name;
      audit(user, 'Updated verification', 'Verification', id, { changes: diff(before, v), note });
      persist();
      return delay(clone(v));
    },
  },

  feedback: {
    async list(params) {
      requireAction('view:internal');
      // Safeguarding cases are never returned here, for any role.
      return delay(clone(db().feedback.filter(f => !f.isSafeguarding && (!params?.projectId || f.projectId === params.projectId))));
    },
    async listSafeguarding() {
      const user = requireAction('view:safeguarding-admin');
      audit(user, 'Viewed safeguarding register', 'Safeguarding', '—');
      persist();
      return delay(clone(db().feedback.filter(f => f.isSafeguarding)));
    },
    async create(input) {
      const user = requireAction('create:feedback');
      const d = db();
      const data = clientFields(input);
      requireProject(data.projectId);
      check(validateFeedback(data));
      const year = data.dateReceived.slice(0, 4);
      const prefix = `FB-${year}`;
      const id = `${prefix}-${String(nextSeq(prefix, d.feedback.map(f => f.id))).padStart(3, '0')}`;
      const isSafeguarding = data.category === 'Safeguarding Concern';
      const ts = nowIso();
      const f: Feedback = {
        ...data, id, isSafeguarding,
        publicResponse: isSafeguarding ? '' : data.publicResponse ?? '',
        dateClosed: data.caseStatus === 'Closed' ? ts.slice(0, 10) : null,
        evidenceFiles: data.evidenceFiles ?? [], publicationStatus: 'Draft', createdBy: user.name, createdAt: ts,
      };
      d.feedback.push(f);
      audit(user, isSafeguarding ? 'Logged safeguarding referral' : 'Logged feedback', isSafeguarding ? 'Safeguarding' : 'Feedback', id);
      persist();
      return delay(clone(f));
    },
    async update(id, patch) {
      const d = db();
      const f = d.feedback.find(x => x.id === id) ?? notFound('Feedback', id);
      const user = requireAction(f.isSafeguarding ? 'view:safeguarding-admin' : 'edit:feedback');
      const data = clientFields(patch);
      if (f.isSafeguarding && data.category && data.category !== 'Safeguarding Concern')
        throw new ApiError(422, 'A safeguarding case cannot be re-categorised.', { category: 'Safeguarding cases stay in the restricted pathway' });
      check(validateFeedback({ ...f, ...data }));
      const before = clone(f);
      Object.assign(f, data);
      if (f.category === 'Safeguarding Concern') {
        f.isSafeguarding = true;
        f.publicResponse = '';
        f.publicationStatus = 'Draft';
      }
      if (f.caseStatus === 'Closed' && !f.dateClosed) f.dateClosed = nowIso().slice(0, 10);
      if (f.caseStatus !== 'Closed') f.dateClosed = null;
      const note = f.isSafeguarding ? undefined : reopenIfLocked(f);
      f.updatedAt = nowIso();
      f.updatedBy = user.name;
      const moved = !before.isSafeguarding && f.isSafeguarding;
      audit(user, moved ? 'Re-categorised as safeguarding — moved to restricted pathway' : 'Updated feedback case', f.isSafeguarding ? 'Safeguarding' : 'Feedback', id,
        { changes: f.isSafeguarding ? undefined : diff(before, f), note });
      persist();
      return delay(clone(f));
    },
  },

  referrals: {
    async listCases() {
      const user = requireAction('manage:referrals');
      const all = roleCan(user.role, 'view:all-referrals');
      return delay(clone(db().referralCases.filter(c => all || c.createdById === user.id)));
    },
    async createCase(input) {
      const user = requireAction('manage:referrals');
      const d = db();
      const data = clientFields(input);
      check(validateReferralCase(data, { lgas: d.lgas }));
      requireManualStatus(data.caseStatus);
      const c: ReferralCase = { ...data, id: randomId('GBV'), createdById: user.id, createdBy: user.name, createdAt: nowIso() };
      d.referralCases.push(c);
      audit(user, 'Recorded referral case', 'Referral', c.id);
      persist();
      return delay(clone(c));
    },
    async updateCase(id, patch) {
      const user = requireAction('manage:referrals');
      const c = requireCase(user, id);
      const data = clientFields(patch) as Partial<ReferralCase>;
      delete data.createdById;
      requireOpenCase(c);
      requireManualStatus(data.caseStatus ?? c.caseStatus, c.caseStatus);
      check(validateReferralCase({ ...c, ...data }, { lgas: db().lgas }));
      Object.assign(c, data, { updatedAt: nowIso(), updatedBy: user.name });
      // Field values are deliberately left out of the audit log.
      audit(user, 'Updated referral case', 'Referral', id);
      persist();
      return delay(clone(c));
    },
    async list(caseId) {
      const user = requireAction('manage:referrals');
      requireCase(user, caseId);
      return delay(clone(db().referrals.filter(r => r.caseId === caseId)));
    },
    async create(input) {
      const user = requireAction('manage:referrals');
      const data = clientFields(input);
      requireOpenCase(requireCase(user, data.caseId));
      check(validateReferral(data));
      const r: Referral = { ...data, id: randomId('REF'), createdBy: user.name, createdAt: nowIso() };
      db().referrals.push(r);
      audit(user, 'Added referral', 'Referral', r.id);
      persist();
      return delay(clone(r));
    },
    async update(id, patch) {
      const user = requireAction('manage:referrals');
      const r = db().referrals.find(x => x.id === id) ?? notFound('Referral', id);
      requireOpenCase(requireCase(user, r.caseId));
      const data = clientFields(patch);
      delete data.caseId;
      check(validateReferral({ ...r, ...data }));
      Object.assign(r, data, { updatedAt: nowIso(), updatedBy: user.name });
      audit(user, 'Updated referral', 'Referral', id);
      persist();
      return delay(clone(r));
    },
    async listMilestones(caseId) {
      const user = requireAction('manage:referrals');
      requireCase(user, caseId);
      return delay(clone(db().courtMilestones.filter(x => x.caseId === caseId)));
    },
    async createMilestone(input) {
      const user = requireAction('manage:referrals');
      const data = clientFields(input);
      requireCase(user, data.caseId);
      if (!db().referrals.some(r => r.caseId === data.caseId && r.pathways.some(p => LEGAL_PATHWAYS.includes(p))))
        throw new ApiError(409, 'Add a Legal aid or Police referral before recording court milestones.');
      check(validateCourtMilestone(data));
      const m: CourtMilestone = { ...data, id: randomId('CRT'), createdBy: user.name, createdAt: nowIso() };
      db().courtMilestones.push(m);
      audit(user, 'Added court milestone', 'Referral', m.id);
      persist();
      return delay(clone(m));
    },
    async updateMilestone(id, patch) {
      const user = requireAction('manage:referrals');
      const m = db().courtMilestones.find(x => x.id === id) ?? notFound('Court milestone', id);
      requireCase(user, m.caseId);
      const data = clientFields(patch);
      delete data.caseId;
      check(validateCourtMilestone({ ...m, ...data }));
      Object.assign(m, data, { updatedAt: nowIso(), updatedBy: user.name });
      audit(user, 'Updated court milestone', 'Referral', id);
      persist();
      return delay(clone(m));
    },
    async report(period) {
      const user = requireAction('view:referral-reports');
      const d = db();
      const inPeriod = (date: string) => period === 'all'
        || (period.includes('-Q') ? `${date.slice(0, 4)}-Q${Math.ceil(Number(date.slice(5, 7)) / 3)}` === period : date.startsWith(period));
      const cases = d.referralCases.filter(c => inPeriod(c.reportDate));
      const ids = new Set(cases.map(c => c.id));
      const referrals = d.referrals.filter(r => ids.has(r.caseId));
      const courtStatus = cases.flatMap(c => latestMilestone(d.courtMilestones.filter(x => x.caseId === c.id))?.trackStatus ?? []);
      const sections = [
        suppressSection('Cases by category', GBV_CATEGORIES, cases.map(c => c.category)),
        suppressSection('Cases by age group', AGE_GROUPS, cases.map(c => c.ageGroup)),
        suppressSection('Cases by reporting channel', REPORTING_CHANNELS, cases.map(c => c.channel)),
        suppressSection('Cases by urgency', URGENCIES, cases.map(c => c.urgency)),
        suppressSection('Cases by status', REFERRAL_CASE_STATUSES, cases.map(c => c.caseStatus)),
        suppressSection('Cases by LGA', [...d.lgas, 'Not recorded'], cases.map(c => c.lga || 'Not recorded')),
        // A referral can name several services; with very few referrals, show nothing.
        suppressSection('Services requested in referrals', SERVICE_PATHWAYS, referrals.length < 5 ? [] : referrals.flatMap(r => r.pathways)),
        suppressSection('Referrals by status', REFERRAL_STATUSES, referrals.map(r => r.status)),
        suppressSection('Court matters by track status', COURT_TRACK_STATUSES, courtStatus),
      ];
      audit(user, 'Viewed referral report', 'Referral', period);
      persist();
      return delay({ period, sections });
    },
    async listClosureReviews(caseId) {
      const user = requireAction('manage:referrals');
      requireCase(user, caseId);
      return delay(clone(db().closureReviews.filter(x => x.caseId === caseId)));
    },
    async createClosureReview(input) {
      const user = requireAction('manage:referrals');
      const data = clientFields(input) as ClosureReviewInput;
      const c = requireCase(user, data.caseId);
      if (db().closureReviews.some(x => x.caseId === c.id && x.decision === 'Pending'))
        throw new ApiError(409, 'This case already has a pending review. Update that one.');
      applyClosureReview(user, c, data);
      const review: ClosureReview = { ...data, id: randomId('CLS'), createdBy: user.name, createdAt: nowIso() };
      db().closureReviews.push(review);
      audit(user, 'Recorded closure review', 'Referral', review.id);
      persist();
      return delay(clone(review));
    },
    async updateClosureReview(id, patch) {
      const user = requireAction('manage:referrals');
      const review = db().closureReviews.find(x => x.id === id) ?? notFound('Closure review', id);
      const c = requireCase(user, review.caseId);
      if (review.decision !== 'Pending') throw new ApiError(409, 'A recorded decision cannot be changed.');
      const data = clientFields(patch) as Partial<ClosureReview>;
      delete data.caseId;
      applyClosureReview(user, c, { ...review, ...data });
      Object.assign(review, data, { updatedAt: nowIso(), updatedBy: user.name });
      audit(user, 'Updated closure review', 'Referral', id);
      persist();
      return delay(clone(review));
    },
  },

  commitments: {
    async list(params) {
      requireAction('view:internal');
      return delay(clone(db().commitments.filter(c => !params?.projectId || c.projectId === params.projectId)));
    },
    async create(input) {
      const user = requireAction('create:commitment');
      const d = db();
      const data = clientFields(input);
      requireProject(data.projectId);
      check(validateCommitment(data));
      const prefix = `CMT-${data.dateMade.slice(0, 4)}`;
      const id = `${prefix}-${String(nextSeq(prefix, d.commitments.map(c => c.id))).padStart(3, '0')}`;
      const ts = nowIso();
      const c: Commitment = { ...data, id, version: 1, evidenceFiles: data.evidenceFiles ?? [], publicationStatus: 'Draft', createdBy: user.name, createdAt: ts };
      d.commitments.push(c);
      audit(user, 'Recorded commitment', 'Commitment', id);
      persist();
      return delay(clone(c));
    },
    async update(id, patch) {
      const user = requireAction('edit:commitment');
      const c = db().commitments.find(x => x.id === id) ?? notFound('Commitment', id);
      const data = clientFields(patch);
      delete (data as Partial<Commitment>).projectId;
      check(validateCommitment({ ...c, ...data }));
      const before = clone(c);
      Object.assign(c, data);
      const note = reopenIfLocked(c);
      c.version = (c.version ?? 1) + 1;
      c.updatedAt = nowIso();
      c.updatedBy = user.name;
      const action = before.status !== c.status ? `Status ${before.status} → ${c.status} (v${c.version})` : `Follow-up recorded (v${c.version})`;
      audit(user, action, 'Commitment', id, { changes: diff(before, c), note });
      persist();
      return delay(clone(c));
    },
  },

  messages: {
    async list() {
      requireAction('edit:feedback');
      return delay(clone([...db().publicMessages].sort((a, b) => b.createdAt.localeCompare(a.createdAt))));
    },
    async markHandled(id) {
      const user = requireAction('edit:feedback');
      const m = db().publicMessages.find(x => x.id === id) ?? notFound('Message', id);
      Object.assign(m, { status: 'Handled', handledBy: user.name, handledAt: nowIso() });
      audit(user, 'Handled public message', 'Feedback', id);
      persist();
      return delay(clone(m));
    },
    async photoUrl(photoId) {
      requireAction('edit:feedback');
      const known = db().publicMessages.some(m => m.photos?.some(p => p.id === photoId));
      const blob = known ? await getBlob(photoId) : null;
      if (!blob) throw new ApiError(404, 'This photo is no longer available in demo storage.');
      return URL.createObjectURL(blob);
    },
  },

  workflow: {
    async setStatus(entity: EntityKind, id, status, note) {
      const user = currentUser();
      const d = db();
      const collections = { project: d.projects, update: d.updates, verification: d.verifications, feedback: d.feedback, commitment: d.commitments };
      const labels = { project: 'Project', update: 'Update', verification: 'Verification', feedback: 'Feedback', commitment: 'Commitment' };
      const record = (collections[entity] as { id: string; publicationStatus?: PublicationStatus }[]).find(r => r.id === id)
        ?? notFound(labels[entity], id);
      const current = record.publicationStatus ?? 'Draft';
      const transition = allowedTransitions(user.role, current).find(t => t.next === status);
      if (!transition) throw new ApiError(403, `Your role cannot move this record from ${current} to ${status}.`);
      if (status === 'Rejected' && !note?.trim()) throw new ApiError(422, 'Give a reason when rejecting a record.', { note: 'Reason is required' });

      if (entity === 'feedback') {
        const f = record as Feedback;
        if (f.isSafeguarding) throw new ApiError(403, 'Safeguarding cases can never be published.');
        if ((status === 'Approved' || status === 'Published') && !f.publicResponse?.trim())
          throw new ApiError(422, 'Add a public response before approving this feedback for publication.');
      }
      if (entity !== 'project' && (status === 'Approved' || status === 'Published')) {
        const projectId = (record as { projectId?: string }).projectId;
        const project = projectId ? d.projects.find(p => p.id === projectId) : undefined;
        if (status === 'Published' && project?.publicationStatus !== 'Published')
          throw new ApiError(409, `Publish project ${projectId} before publishing records that belong to it.`);
      }

      record.publicationStatus = status;
      audit(user, `${current} → ${status}`, labels[entity], id, { note: note?.trim() || undefined });

      if (entity === 'update' && (status === 'Approved' || status === 'Published')) syncProjectFromUpdate(record as MonthlyUpdate, user);
      if (entity === 'verification' && (status === 'Approved' || status === 'Published')) markUpdatesVerified(record as Verification, user);
      persist();
      return delay(undefined);
    },
  },

  evidence: {
    async upload(file, meta) {
      const user = requireAction('view:internal');
      if (!ALLOWED_EVIDENCE_TYPES.includes(file.type)) throw new ApiError(422, `${file.name}: file type not allowed. Use ${ALLOWED_EVIDENCE_LABEL}.`);
      if (file.size > MAX_EVIDENCE_MB * 1024 * 1024) throw new ApiError(422, `${file.name}: larger than ${MAX_EVIDENCE_MB} MB.`);
      const ev: EvidenceFile = {
        id: `EVD-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name, size: file.size, type: file.type,
        uploadedBy: user.name, uploadedAt: nowIso(), metadataStripped: meta.metadataStripped,
      };
      await putBlob(ev.id, file);
      db().evidence.push(ev);
      audit(user, 'Uploaded evidence', 'Evidence', ev.id, { note: file.name });
      persist();
      return delay(clone(ev));
    },
    async url(id) {
      requireAction('view:internal');
      const blob = await getBlob(id);
      if (!blob) throw new ApiError(404, 'This file is no longer available in demo storage.');
      return URL.createObjectURL(blob);
    },
  },

  audit: {
    async list(query?: AuditQuery) {
      requireAction('view:audit');
      let rows = [...db().audit].reverse();
      if (query?.entity) rows = rows.filter(r => r.entity === query.entity);
      if (query?.entityId) rows = rows.filter(r => r.entityId.split(', ').includes(query.entityId!));
      if (query?.user) rows = rows.filter(r => r.user === query.user);
      if (query?.limit) rows = rows.slice(0, query.limit);
      return delay(clone(rows));
    },
  },

  public: {
    async sendFeedback(input, photos) {
      const d = db();
      check(validatePublicMessage(input, { lgas: d.lgas }));
      const project = input.projectId === 'other' ? null
        : d.projects.find(p => p.id === input.projectId && p.lga === input.lga && p.publicationStatus === 'Published');
      if (project === undefined) throw new ApiError(422, 'Choose a project from the list for this LGA.');
      if (photos.length > MAX_PUBLIC_PHOTOS) throw new ApiError(422, `Attach no more than ${MAX_PUBLIC_PHOTOS} photos.`);
      if (photos.some(p => !PUBLIC_PHOTO_TYPES.includes(p.type) || p.size > MAX_PUBLIC_PHOTO_MB * 1024 * 1024))
        throw new ApiError(422, `Photos must be JPG, PNG or WebP, up to ${MAX_PUBLIC_PHOTO_MB} MB each.`);
      const id = randomId('MSG');
      const saved = await Promise.all(photos.map(async p => {
        const photo = { id: randomId('PHO'), name: p.name, size: p.size };
        await putBlob(photo.id, p);
        return photo;
      }));
      d.publicMessages.push({
        id, name: input.name.trim(), phone: input.phone.trim(), email: input.email.trim(), lga: input.lga,
        ...(project ? { projectId: project.id, projectName: project.name } : { otherProject: input.otherProject.trim() }),
        photos: saved, message: input.message.trim(), status: 'New', createdAt: nowIso(),
      });
      // Contact details and the message are deliberately left out of the audit log.
      audit({ name: 'Public visitor', role: 'Public User' }, 'Sent public message', 'Feedback', id);
      persist();
      return delay(undefined);
    },
    async lgaSummary() {
      const d = db();
      const published = <T extends { publicationStatus?: PublicationStatus }>(rows: T[]) => rows.filter(r => r.publicationStatus === 'Published');
      return delay(computeLgaStats({
        projects: published(d.projects),
        verifications: published(d.verifications),
        feedback: published(d.feedback).filter(f => !f.isSafeguarding && f.publicResponse),
        commitments: published(d.commitments),
      }));
    },
    async projects() {
      return delay(db().projects.filter(p => p.publicationStatus === 'Published').map(toPublicProject));
    },
    async project(id) {
      const d = db();
      const p = d.projects.find(x => x.id === id && x.publicationStatus === 'Published');
      if (!p) throw new ApiError(404, 'This project is not published.');
      const published = <T extends { projectId: string; publicationStatus?: PublicationStatus }>(rows: T[]) =>
        rows.filter(r => r.projectId === id && r.publicationStatus === 'Published');
      return delay({
        project: toPublicProject(p),
        updates: published(d.updates)
          .sort((a, b) => b.reportingMonth.localeCompare(a.reportingMonth))
          .map(u => ({
            id: u.id, reportingMonth: u.reportingMonth, currentStatus: u.currentStatus, progressPercent: u.progressPercent,
            amountReleasedToDate: u.amountReleasedToDate, amountSpentToDate: u.amountSpentToDate,
            peopleReached: u.peopleReached, womenGirlsReached: u.womenGirlsReached, pwdReached: u.pwdReached,
            mainResult: u.mainResult, isVerified: u.isVerified,
          })),
        verifications: published(d.verifications)
          .sort((a, b) => b.verificationDate.localeCompare(a.verificationDate))
          .map(v => ({
            id: v.id, verificationDate: v.verificationDate, method: v.method, physicalProgressPercent: v.physicalProgressPercent,
            financialInfoSighted: v.financialInfoSighted, qualityAcceptable: v.qualityAcceptable, result: v.result,
          })),
        commitments: published(d.commitments).map(c => ({
          id: c.id, dateMade: c.dateMade, institution: c.institution, commitmentMade: c.commitmentMade,
          dueDate: c.dueDate, status: c.status, publicUpdate: c.publicUpdate,
        })),
        feedback: published(d.feedback)
          .filter(f => !f.isSafeguarding && f.publicResponse)
          .map(f => ({
            id: f.id, dateReceived: f.dateReceived, category: f.category, caseStatus: f.caseStatus,
            // Consent covers anonymous use of the summary only — never identity or location below LGA.
            summary: f.consentToUseAnonymously ? f.summary : null,
            publicResponse: f.publicResponse,
          })),
      });
    },
  },
};

/** Demo-only helper (Admin → Settings): wipe local changes and reseed. */
export async function resetMockData() {
  requireAction('manage:reference');
  resetDb();
  await clearBlobs();
}
