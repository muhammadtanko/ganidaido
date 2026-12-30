/** Per-LGA performance figures, shared by the staff dashboard and the public one. */
import type { Commitment, Feedback, Project, Verification } from '../types';
import { isCommitmentOverdue } from './format';

export const ALL_LGAS = [
  'Birnin Gwari', 'Chikun', 'Giwa', 'Igabi', 'Ikara', 'Jaba', "Jema'a", 'Kachia',
  'Kaduna North', 'Kaduna South', 'Kagarko', 'Kajuru', 'Kaura', 'Kauru', 'Kubau',
  'Kudan', 'Lere', 'Makarfi', 'Sabon Gari', 'Sanga', 'Soba', 'Zangon Kataf', 'Zaria',
];

export type LgaProject = Pick<Project, 'id' | 'name' | 'lga' | 'estimatedCost' | 'amountReleased' | 'amountSpent' | 'progressPercent' | 'currentStatus'>;

export interface LgaRecords {
  projects: LgaProject[];
  verifications: Pick<Verification, 'projectId' | 'result'>[];
  /** Safeguarding cases must be left out by the caller. */
  feedback: Pick<Feedback, 'projectId' | 'caseStatus'>[];
  commitments: Pick<Commitment, 'projectId' | 'status' | 'dueDate'>[];
}

export interface LgaStats {
  lga: string;
  count: number;
  budget: number;
  released: number;
  spent: number;
  avgProgress: number;
  verifiedCount: number;
  openFeedback: number;
  overdueCount: number;
  troubled: number;
  /** Health score, 0–100. */
  score: number;
  projects: Pick<Project, 'id' | 'name' | 'progressPercent' | 'currentStatus'>[];
}

export function computeLgaStats({ projects, verifications, feedback, commitments }: LgaRecords): LgaStats[] {
  return ALL_LGAS.map(lga => {
    const ps = projects.filter(p => p.lga === lga);
    const pIds = new Set(ps.map(p => p.id));
    const vs = verifications.filter(v => pIds.has(v.projectId));
    const fb = feedback.filter(f => pIds.has(f.projectId));
    const cs = commitments.filter(c => pIds.has(c.projectId));

    const count = ps.length;
    const budget = ps.reduce((s, p) => s + p.estimatedCost, 0);
    const released = ps.reduce((s, p) => s + p.amountReleased, 0);
    const spent = ps.reduce((s, p) => s + p.amountSpent, 0);
    const avgProgress = count ? Math.round(ps.reduce((s, p) => s + p.progressPercent, 0) / count) : 0;
    const verifiedCount = new Set(vs.filter(v => v.result === 'Verified').map(v => v.projectId)).size;
    const openFeedback = fb.filter(f => f.caseStatus !== 'Closed').length;
    const overdueCount = cs.filter(isCommitmentOverdue).length;
    const troubled = ps.filter(p => ['Delayed', 'Stalled', 'Abandoned'].includes(p.currentStatus)).length;

    // health score: 0–100
    const verifiedRatio = count ? (verifiedCount / count) * 40 : 0;
    const progressScore = (avgProgress / 100) * 30;
    const penalise = (troubled * 10) + (overdueCount * 5) + (openFeedback * 3);
    const score = Math.max(0, Math.min(100, Math.round(verifiedRatio + progressScore + 30 - penalise)));

    return {
      lga, count, budget, released, spent, avgProgress, verifiedCount, openFeedback, overdueCount, troubled, score,
      projects: ps.map(p => ({ id: p.id, name: p.name, progressPercent: p.progressPercent, currentStatus: p.currentStatus })),
    };
  });
}
