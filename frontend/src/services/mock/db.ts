/**
 * The mock backend's "database": seeded from src/data/mock and saved to
 * localStorage so changes survive a page reload. Evidence file bytes are
 * kept separately in IndexedDB (see evidenceStore.ts).
 */
import type {
  AuditEntry, Commitment, EvidenceFile, Feedback, MonthlyUpdate, Project, ClosureReview, CourtMilestone, PublicMessage, Referral, ReferralCase, User, Verification,
} from '../../types';
import {
  mockProjects, mockUpdates, mockVerifications, mockFeedback, mockCommitments, mockUsers, mockLgas, mockPublicMessages,
} from '../../data/mock';

export interface MockDb {
  version: number;
  projects: Project[];
  updates: MonthlyUpdate[];
  verifications: Verification[];
  feedback: Feedback[];
  commitments: Commitment[];
  users: User[];
  lgas: string[];
  evidence: EvidenceFile[];
  audit: AuditEntry[];
  referralCases: ReferralCase[];
  referrals: Referral[];
  courtMilestones: CourtMilestone[];
  closureReviews: ClosureReview[];
  publicMessages: PublicMessage[];
  counters: Record<string, number>;
}

const KEY = 'gdi-mock-db';
const SCHEMA_VERSION = 2;

function seed(): MockDb {
  const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
  return {
    version: SCHEMA_VERSION,
    projects: clone(mockProjects),
    updates: clone(mockUpdates).map(u => ({ ...u, version: 1, evidenceFiles: [] })),
    verifications: clone(mockVerifications).map(v => ({ ...v, evidenceFiles: [] })),
    feedback: clone(mockFeedback).map(f => ({
      ...f,
      evidenceFiles: [],
      // Seed records with an agreed public response are already cleared for publication.
      publicationStatus: f.isSafeguarding ? 'Draft' : f.publicResponse ? 'Published' : 'Draft',
    })),
    commitments: clone(mockCommitments).map(c => ({ ...c, version: 1, evidenceFiles: [], publicationStatus: 'Published' })),
    users: clone(mockUsers),
    lgas: [...mockLgas],
    evidence: [],
    audit: [],
    referralCases: [],
    referrals: [],
    courtMilestones: [],
    closureReviews: [],
    publicMessages: clone(mockPublicMessages),
    counters: {},
  };
}

let cache: MockDb | null = null;

/** Referrals used to hold a single `pathway`. */
function toCurrentReferral(r: Referral & { pathway?: Referral['pathways'][number] }): Referral {
  const { pathway, ...rest } = r;
  return { ...rest, pathways: rest.pathways ?? (pathway ? [pathway] : []) };
}

/** Adds seed records that saved demo data does not have yet, keeping everything already there. */
function withSeeds<T extends { id: string }>(saved: T[], seeded: T[]): T[] {
  return [...saved, ...seeded.filter(s => !saved.some(x => x.id === s.id))];
}

export function db(): MockDb {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockDb;
      if (parsed.version === SCHEMA_VERSION) {
        // Added after v2; default them so existing demo data is not wiped.
        const fresh = seed();
        cache = { ...parsed, feedback: withSeeds(parsed.feedback, fresh.feedback), referralCases: parsed.referralCases ?? [], referrals: (parsed.referrals ?? []).map(toCurrentReferral), courtMilestones: parsed.courtMilestones ?? [], closureReviews: parsed.closureReviews ?? [], publicMessages: withSeeds(parsed.publicMessages ?? [], fresh.publicMessages) };
        return cache;
      }
    }
  } catch { /* corrupt or unavailable — reseed */ }
  cache = seed();
  persist();
  return cache;
}

export function persist() {
  if (!cache) return;
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* quota or private mode — keep in memory */ }
}

/** Wipe all demo changes and start again from the seed data. */
export function resetDb() {
  cache = seed();
  persist();
}

/** Next number in a named sequence, e.g. nextSeq('FB-2024') → 7. Seeds from existing IDs. */
export function nextSeq(prefix: string, existingIds: string[]): number {
  const d = db();
  const fromIds = existingIds
    .filter(id => id.startsWith(prefix + '-'))
    .map(id => parseInt(id.slice(prefix.length + 1).split('-')[0], 10))
    .filter(n => !Number.isNaN(n));
  const n = Math.max(d.counters[prefix] ?? 0, ...fromIds, 0) + 1;
  d.counters[prefix] = n;
  return n;
}
