import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Inbox } from 'lucide-react';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import { allowedTransitions } from '../../auth/permissions';
import { WorkflowActions } from '../../components/ui/WorkflowActions';
import { UpdateDetail, VerificationDetail, FeedbackDetail, CommitmentDetail } from '../../components/records/RecordDetails';
import { formatDate, formatMonth } from '../../utils/format';
import type { EntityKind, PublicationStatus } from '../../types';

interface QueueItem {
  kind: EntityKind;
  id: string;
  title: string;
  sub: string;
  status: PublicationStatus;
  projectId: string;
  changedAt?: string;
}

const KIND_LABEL: Record<EntityKind, string> = {
  project: 'Project', update: 'Monthly update', verification: 'Verification', feedback: 'Feedback', commitment: 'Commitment',
};

const STAGES: { status: PublicationStatus; label: string; help: string }[] = [
  { status: 'Review', label: 'Awaiting review', help: 'Check each record, then approve or reject with a reason.' },
  { status: 'Approved', label: 'Ready to publish', help: 'Approved records go on the public site when published. A project must be published before its records.' },
  { status: 'Draft', label: 'Drafts', help: 'Not yet submitted for review.' },
  { status: 'Rejected', label: 'Rejected', help: 'Sent back with a reason — return to draft, fix and resubmit.' },
];

/** One place to work the publication workflow across every module. */
export function ReviewQueue() {
  const { state } = useDataStore();
  const { user } = useAuth();
  const canApprove = allowedTransitions(user?.role, 'Review').length > 0;
  const [stage, setStage] = useState<PublicationStatus>(canApprove ? 'Review' : 'Draft');
  const [open, setOpen] = useState<{ kind: EntityKind; id: string } | null>(null);

  const name = (pid: string) => state.projects.find(p => p.id === pid)?.name ?? pid;
  const items: QueueItem[] = [
    ...state.projects.map(p => ({ kind: 'project' as const, id: p.id, title: p.name, sub: `${p.sector} · ${p.lga}`, status: p.publicationStatus, projectId: p.id, changedAt: p.updatedAt })),
    ...state.updates.map(u => ({ kind: 'update' as const, id: u.id, title: `${formatMonth(u.reportingMonth)} — ${name(u.projectId)}`, sub: `${u.officer} · ${u.progressPercent}%`, status: u.publicationStatus, projectId: u.projectId, changedAt: u.updatedAt ?? u.submittedAt })),
    ...state.verifications.map(v => ({ kind: 'verification' as const, id: v.id, title: `${v.result} — ${name(v.projectId)}`, sub: `${v.verifierName} · ${formatDate(v.verificationDate)}`, status: v.publicationStatus, projectId: v.projectId, changedAt: v.updatedAt ?? v.createdAt })),
    ...state.feedback.map(f => ({ kind: 'feedback' as const, id: f.id, title: `${f.category} — ${name(f.projectId)}`, sub: f.publicResponse ? `Public response: ${f.publicResponse}` : 'No public response yet', status: f.publicationStatus ?? 'Draft', projectId: f.projectId, changedAt: f.updatedAt ?? f.createdAt })),
    ...state.commitments.map(c => ({ kind: 'commitment' as const, id: c.id, title: `${c.institution} — ${name(c.projectId)}`, sub: c.commitmentMade, status: c.publicationStatus ?? 'Draft', projectId: c.projectId, changedAt: c.updatedAt ?? c.createdAt })),
  ];

  const counts = Object.fromEntries(STAGES.map(s => [s.status, items.filter(i => i.status === s.status).length])) as Record<PublicationStatus, number>;
  const shown = items.filter(i => i.status === stage).sort((a, b) => (b.changedAt ?? '').localeCompare(a.changedAt ?? ''));
  const current = STAGES.find(s => s.status === stage)!;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Review Queue</h1>
        <p className="page-subtitle">Publication workflow across all modules · only Published records appear on the public site</p>
      </div>

      <div className="tabs" role="tablist">
        {STAGES.map(s => (
          <button key={s.status} role="tab" aria-selected={stage === s.status} className={`tab-btn${stage === s.status ? ' active' : ''}`} onClick={() => setStage(s.status)}>
            {s.label} ({counts[s.status] ?? 0})
          </button>
        ))}
      </div>
      <p className="form-helper" style={{ marginBottom: 16 }}>{current.help}</p>

      {shown.length === 0 ? (
        <div className="empty-state">
          <Inbox size={28} style={{ color: 'var(--text-muted)', marginBottom: 8 }} />
          <div className="empty-state-desc">Nothing in “{current.label}”.</div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Type</th><th>Record</th><th>Last change</th><th style={{ minWidth: 280 }}>Workflow</th></tr></thead>
            <tbody>
              {shown.map(i => (
                <tr key={`${i.kind}-${i.id}`}>
                  <td><span className="badge badge-gray">{KIND_LABEL[i.kind]}</span></td>
                  <td>
                    {i.kind === 'project'
                      ? <Link to={`/projects/${i.id}`} style={{ fontWeight: 500 }}>{i.title}</Link>
                      : <button className="link-btn" style={{ fontWeight: 500, textAlign: 'left' }} onClick={() => setOpen({ kind: i.kind, id: i.id })}>{i.title}</button>}
                    <div className="td-sub"><span className="td-mono">{i.id}</span> · <span className="clamp-1">{i.sub}</span></div>
                  </td>
                  <td className="td-mono">{i.changedAt ? formatDate(i.changedAt) : '—'}</td>
                  <td><WorkflowActions entity={i.kind} id={i.id} current={i.status} compact /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {open?.kind === 'update' && <UpdateDetail id={open.id} onClose={() => setOpen(null)} />}
      {open?.kind === 'verification' && <VerificationDetail id={open.id} onClose={() => setOpen(null)} />}
      {open?.kind === 'feedback' && <FeedbackDetail id={open.id} onClose={() => setOpen(null)} />}
      {open?.kind === 'commitment' && <CommitmentDetail id={open.id} onClose={() => setOpen(null)} />}
    </div>
  );
}
