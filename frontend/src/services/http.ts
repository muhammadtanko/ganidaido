import type { LgaStats } from '../utils/lgaStats';
/**
 * Real backend client. Used when VITE_USE_MOCK=false.
 * Endpoints and payloads are documented in docs/API_CONTRACT.md.
 *
 * Conventions expected from the backend:
 *  - JSON in, JSON out; auth via `Authorization: Bearer <token>`
 *  - Errors: `{ "message": string, "fieldErrors"?: { [field]: string } }`
 *    with 401 (not signed in), 403 (role not allowed), 404, 409 (conflict), 422 (validation)
 */
import type { ReferralReport } from './contract';
import type { Api, AuditQuery } from './contract';
import { ApiError } from './errors';
import { getToken, setToken, clearToken } from './session';
import type {
  AuditEntry, Commitment, EvidenceFile, Feedback, MonthlyUpdate, Project, PublicProject,
  PublicProjectDetail, PublicMessage, ClosureReview, CourtMilestone, Referral, ReferralCase, Session, User, Verification,
} from '../types';

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

async function request<T>(method: string, path: string, body?: unknown, opts: { auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = getToken();
  if (opts.auth !== false && token) headers.Authorization = `Bearer ${token}`;
  let payload: BodyInit | undefined;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) clearToken();
    throw new ApiError(res.status, data?.message ?? `Request failed (${res.status})`, data?.fieldErrors);
  }
  return data as T;
}

const get = <T>(p: string, auth = true) => request<T>('GET', p, undefined, { auth });
const post = <T>(p: string, b?: unknown) => request<T>('POST', p, b);
const patch = <T>(p: string, b: unknown) => request<T>('PATCH', p, b);
const put = <T>(p: string, b: unknown) => request<T>('PUT', p, b);
const del = (p: string) => request<void>('DELETE', p);

const qs = (params?: Record<string, string | number | undefined>) => {
  if (!params) return '';
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') s.set(k, String(v));
  const str = s.toString();
  return str ? `?${str}` : '';
};

export const httpApi: Api = {
  auth: {
    async login(email, password) {
      const session = await request<Session>('POST', '/api/auth/login', { email, password }, { auth: false });
      setToken(session.token);
      return session;
    },
    async logout() {
      try { await post('/api/auth/logout'); } finally { clearToken(); }
    },
    me: () => get<User>('/api/auth/me'),
  },
  users: {
    list: () => get<User[]>('/api/users'),
    create: (input) => post<User>('/api/users', input),
    update: (id, p) => patch<User>(`/api/users/${encodeURIComponent(id)}`, p),
  },
  reference: {
    lgas: () => get<string[]>('/api/reference/lgas', false),
    saveLgas: (lgas) => put<string[]>('/api/reference/lgas', lgas),
  },
  projects: {
    list: () => get<Project[]>('/api/projects'),
    get: (id) => get<Project>(`/api/projects/${encodeURIComponent(id)}`),
    create: (input) => post<Project>('/api/projects', input),
    update: (id, p) => patch<Project>(`/api/projects/${encodeURIComponent(id)}`, p),
    remove: (id) => del(`/api/projects/${encodeURIComponent(id)}`),
  },
  updates: {
    list: (params) => get<MonthlyUpdate[]>(`/api/updates${qs(params)}`),
    create: (input) => post<MonthlyUpdate>('/api/updates', input),
    update: (id, p) => patch<MonthlyUpdate>(`/api/updates/${encodeURIComponent(id)}`, p),
  },
  verifications: {
    list: (params) => get<Verification[]>(`/api/verifications${qs(params)}`),
    create: (input) => post<Verification>('/api/verifications', input),
    update: (id, p) => patch<Verification>(`/api/verifications/${encodeURIComponent(id)}`, p),
  },
  feedback: {
    list: (params) => get<Feedback[]>(`/api/feedback${qs(params)}`),
    listSafeguarding: () => get<Feedback[]>('/api/safeguarding'),
    create: (input) => post<Feedback>('/api/feedback', input),
    update: (id, p) => patch<Feedback>(`/api/feedback/${encodeURIComponent(id)}`, p),
  },
  referrals: {
    listCases: () => get<ReferralCase[]>('/api/referral-cases'),
    createCase: (input) => post<ReferralCase>('/api/referral-cases', input),
    updateCase: (id, p) => patch<ReferralCase>(`/api/referral-cases/${encodeURIComponent(id)}`, p),
    list: (caseId) => get<Referral[]>(`/api/referrals${qs({ caseId })}`),
    create: (input) => post<Referral>('/api/referrals', input),
    update: (id, p) => patch<Referral>(`/api/referrals/${encodeURIComponent(id)}`, p),
    listMilestones: (caseId) => get<CourtMilestone[]>(`/api/court-milestones${qs({ caseId })}`),
    createMilestone: (input) => post<CourtMilestone>('/api/court-milestones', input),
    updateMilestone: (id, p) => patch<CourtMilestone>(`/api/court-milestones/${encodeURIComponent(id)}`, p),
    report: (period) => get<ReferralReport>(`/api/referral-report${qs({ period })}`),
    listClosureReviews: (caseId) => get<ClosureReview[]>(`/api/closure-reviews${qs({ caseId })}`),
    createClosureReview: (input) => post<ClosureReview>('/api/closure-reviews', input),
    updateClosureReview: (id, p) => patch<ClosureReview>(`/api/closure-reviews/${encodeURIComponent(id)}`, p),
  },
  commitments: {
    list: (params) => get<Commitment[]>(`/api/commitments${qs(params)}`),
    create: (input) => post<Commitment>('/api/commitments', input),
    update: (id, p) => patch<Commitment>(`/api/commitments/${encodeURIComponent(id)}`, p),
  },
  workflow: {
    setStatus: (entity, id, status, note) =>
      post<void>(`/api/workflow/${entity}/${encodeURIComponent(id)}`, { status, note }),
  },
  evidence: {
    upload(file, meta) {
      const form = new FormData();
      form.append('file', file);
      form.append('metadataStripped', String(meta.metadataStripped));
      return post<EvidenceFile>('/api/evidence', form);
    },
    async url(id) {
      const { url } = await get<{ url: string }>(`/api/evidence/${encodeURIComponent(id)}/url`);
      return url;
    },
  },
  audit: {
    list: (query?: AuditQuery) => get<AuditEntry[]>(`/api/audit${qs(query as Record<string, string | number | undefined>)}`),
  },
  messages: {
    list: () => get<PublicMessage[]>('/api/messages'),
    markHandled: (id) => post<PublicMessage>(`/api/messages/${encodeURIComponent(id)}/handled`),
    async photoUrl(photoId) {
      const { url } = await get<{ url: string }>(`/api/messages/photos/${encodeURIComponent(photoId)}/url`);
      return url;
    },
  },
  public: {
    sendFeedback(input, photos) {
      const form = new FormData();
      Object.entries(input).forEach(([k, v]) => form.append(k, v));
      photos.forEach(p => form.append('photos', p));
      return request<void>('POST', '/api/public/feedback', form, { auth: false });
    },
    lgaSummary: () => get<LgaStats[]>('/api/public/lga-summary', false),
    projects: () => get<PublicProject[]>('/api/public/projects', false),
    project: (id) => get<PublicProjectDetail>(`/api/public/projects/${encodeURIComponent(id)}`, false),
  },
};
