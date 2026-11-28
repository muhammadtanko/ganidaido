import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, Plus, Globe } from 'lucide-react';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import {
  ProjectStatusBadge, VerificationBadge, PublicationBadge, PriorityBadge, CaseStatusBadge, CommitmentStatusBadge,
} from '../../components/ui/StatusBadge';
import { Currency } from '../../components/ui/Currency';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { WorkflowActions } from '../../components/ui/WorkflowActions';
import { ConfirmDialog } from '../../components/ui/Modal';
import { DetailField, RecordMeta } from '../../components/ui/Detail';
import { useToast } from '../../components/ui/Toast';
import { UpdateDetail, VerificationDetail, FeedbackDetail, CommitmentDetail } from '../../components/records/RecordDetails';
import { RecordHistory } from '../../components/records/RecordHistory';
import { ProjectForm } from './ProjectForm';
import { UpdateForm } from '../Updates/UpdateForm';
import { VerificationForm } from '../Verification/VerificationForm';
import { FeedbackForm } from '../Feedback/FeedbackForm';
import { CommitmentForm } from '../Commitments/CommitmentForm';
import { errorMessage } from '../../services';
import { formatDate, formatMonth, isCommitmentOverdue } from '../../utils/format';

type Tab = 'overview' | 'updates' | 'verification' | 'feedback' | 'commitments';
type Open = { kind: 'update' | 'verification' | 'feedback' | 'commitment'; id: string } | null;
type Create = 'update' | 'verification' | 'feedback' | 'commitment' | null;

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const { state, actions, loading } = useDataStore();
  const { can } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('overview');
  const [showEdit, setShowEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  const [creating, setCreating] = useState<Create>(null);

  const project = state.projects.find(p => p.id === id);
  if (!project) {
    return loading ? <div className="text-secondary">Loading…</div> : (
      <div className="empty-state">
        <div className="empty-state-title">Project {id} not found</div>
        <Link to="/projects" className="btn btn-secondary btn-sm" style={{ marginTop: 12 }}>Back to projects</Link>
      </div>
    );
  }

  const updates = state.updates.filter(u => u.projectId === id).sort((a, b) => b.reportingMonth.localeCompare(a.reportingMonth));
  const verifications = state.verifications.filter(v => v.projectId === id).sort((a, b) => b.verificationDate.localeCompare(a.verificationDate));
  const feedback = state.feedback.filter(f => f.projectId === id).sort((a, b) => b.dateReceived.localeCompare(a.dateReceived));
  const commitments = state.commitments.filter(c => c.projectId === id).sort((a, b) => b.dateMade.localeCompare(a.dateMade));
  const latestVerification = verifications[0];
  const releasedPct = project.estimatedCost > 0 ? Math.round((project.amountReleased / project.estimatedCost) * 100) : 0;
  const spentPct = project.amountReleased > 0 ? Math.round((project.amountSpent / project.amountReleased) * 100) : 0;
  const hasLinked = updates.length + verifications.length + feedback.length + commitments.length > 0;
  const canDelete = can('delete:project') && (project.publicationStatus === 'Draft' || project.publicationStatus === 'Rejected') && !hasLinked;

  const doDelete = async () => {
    setDeleting(true);
    try {
      await actions.deleteProject(project.id);
      toast(`Deleted ${project.id}`);
      navigate('/projects');
    } catch (e) {
      toast(errorMessage(e), 'error');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Details' },
    { key: 'updates', label: `Monthly updates (${updates.length})` },
    { key: 'verification', label: `Verification (${verifications.length})` },
    { key: 'feedback', label: `Feedback (${feedback.length})` },
    { key: 'commitments', label: `Commitments (${commitments.length})` },
  ];

  const addButton = (kind: Exclude<Create, null>, label: string, allowed: boolean) => allowed && (
    <button className="btn btn-primary btn-sm" onClick={() => setCreating(kind)}><Plus size={14} /> {label}</button>
  );

  return (
    <div>
      <Link to="/projects" className="btn btn-ghost btn-sm mb-16" style={{ display: 'inline-flex' }}>
        <ArrowLeft size={14} /> Project register
      </Link>

      <div className="page-header page-header-row">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
            <span className="td-mono text-secondary">{project.id}</span>
            <ProjectStatusBadge status={project.currentStatus} />
            {latestVerification && <VerificationBadge result={latestVerification.result} />}
          </div>
          <h1 className="page-title">{project.name}</h1>
          <p className="page-subtitle">{project.shortDescription}</p>
        </div>
        <div className="page-actions">
          {project.publicationStatus === 'Published' && (
            <Link to={`/public/projects/${project.id}`} className="btn btn-ghost btn-sm"><Globe size={13} /> View public page</Link>
          )}
          {can('edit:project') && <button className="btn btn-secondary btn-sm" onClick={() => setShowEdit(true)}><Pencil size={13} /> Edit</button>}
          {canDelete && <button className="btn btn-ghost btn-sm btn-danger-text" onClick={() => setConfirmDelete(true)}><Trash2 size={13} /> Delete</button>}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20, padding: '12px 16px' }}>
        <WorkflowActions entity="project" id={project.id} current={project.publicationStatus} />
      </div>

      <div className="stat-grid mb-24">
        <div className="stat-tile"><div className="stat-tile-label">Estimated cost</div><div className="stat-tile-value stat-sm"><Currency amount={project.estimatedCost} /></div></div>
        <div className="stat-tile"><div className="stat-tile-label">Released</div><div className="stat-tile-value stat-sm"><Currency amount={project.amountReleased} /></div><div className="stat-tile-sub">{releasedPct}% of cost</div></div>
        <div className="stat-tile"><div className="stat-tile-label">Spent</div><div className="stat-tile-value stat-sm"><Currency amount={project.amountSpent} /></div><div className="stat-tile-sub">{spentPct}% of released</div></div>
        <div className="stat-tile">
          <div className="stat-tile-label">Progress</div>
          <div className="stat-tile-value stat-sm">{project.progressPercent}%</div>
          <div className="mt-8"><ProgressBar value={project.progressPercent} showLabel={false} /></div>
          <div className="stat-tile-sub">{updates[0]?.isVerified ? 'Verified' : 'Self-reported'}</div>
        </div>
      </div>

      <div className="tabs" role="tablist">
        {tabs.map(t => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} className={`tab-btn${tab === t.key ? ' active' : ''}`} onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="card">
          <div className="detail-grid">
            <DetailField label="Sector" value={project.sector} />
            <DetailField label="Project type" value={project.projectType} />
            <DetailField label="Lead institution" value={project.leadInstitution} />
            <DetailField label="Funder" value={project.funder} />
            <DetailField label="LGA / level" value={project.lga} />
            <DetailField label="Ward" value={project.ward} />
            <DetailField label="Start date" value={formatDate(project.startDate, 'long')} />
            <DetailField label="Expected end date" value={formatDate(project.expectedEndDate, 'long')} />
            <DetailField label="Primary beneficiaries" value={project.primaryBeneficiaries} />
            <DetailField label="Public contact" value={project.publicContact} />
            <DetailField label="Source / reference" value={project.sourceReference} full />
          </div>
          <RecordMeta record={project} />
          <RecordHistory entityId={project.id} />
        </div>
      )}

      {tab === 'updates' && (
        <TabList action={addButton('update', 'Submit update', can('create:update'))} empty="No monthly updates yet.">
          {updates.map(u => (
            <RowCard key={u.id} onClick={() => setOpen({ kind: 'update', id: u.id })}
              title={formatMonth(u.reportingMonth)} sub={`${u.officer} · ${u.progressPercent}% · v${u.version ?? 1}`}
              badges={<>{u.isVerified ? <span className="badge badge-green">✓ Verified</span> : <span className="badge badge-gray">Self-reported</span>}<PublicationBadge status={u.publicationStatus} /></>}
              body={u.mainResult || u.activitiesCompleted} />
          ))}
        </TabList>
      )}

      {tab === 'verification' && (
        <TabList action={addButton('verification', 'Record verification', can('create:verification'))} empty="No field verifications yet.">
          {verifications.map(v => (
            <RowCard key={v.id} onClick={() => setOpen({ kind: 'verification', id: v.id })}
              title={formatDate(v.verificationDate, 'long')} sub={`${v.verifierName} · ${v.method} · ${v.physicalProgressPercent}% observed`}
              badges={<><VerificationBadge result={v.result} /><PublicationBadge status={v.publicationStatus} /></>}
              body={v.keyGapConcern || v.expectedVsObserved} />
          ))}
        </TabList>
      )}

      {tab === 'feedback' && (
        <TabList action={addButton('feedback', 'Log feedback', can('create:feedback'))} empty="No community feedback for this project."
          note="Safeguarding cases for this project are held in the restricted register and are not listed here.">
          {feedback.map(f => (
            <RowCard key={f.id} onClick={() => setOpen({ kind: 'feedback', id: f.id })}
              title={`${f.category} · ${formatDate(f.dateReceived)}`} sub={`${f.community}, ${f.lga}`}
              badges={<><PriorityBadge priority={f.priority} /><CaseStatusBadge status={f.caseStatus} /></>}
              body={f.summary} />
          ))}
        </TabList>
      )}

      {tab === 'commitments' && (
        <TabList action={addButton('commitment', 'Record commitment', can('create:commitment'))} empty="No stakeholder commitments for this project.">
          {commitments.map(c => (
            <RowCard key={c.id} onClick={() => setOpen({ kind: 'commitment', id: c.id })}
              title={c.institution} sub={`Due ${formatDate(c.dueDate)}${isCommitmentOverdue(c) ? ' · past due' : ''}`}
              badges={<><CommitmentStatusBadge status={c.status} /><PublicationBadge status={c.publicationStatus ?? 'Draft'} /></>}
              body={c.commitmentMade} />
          ))}
        </TabList>
      )}

      {showEdit && <ProjectForm project={project} onClose={() => setShowEdit(false)} />}
      {confirmDelete && (
        <ConfirmDialog title={`Delete ${project.id}?`} danger confirmLabel="Delete project" busy={deleting}
          message={<>This permanently removes <strong>{project.name}</strong>. The deletion is recorded in the audit log.</>}
          onConfirm={doDelete} onCancel={() => setConfirmDelete(false)} />
      )}

      {open?.kind === 'update' && <UpdateDetail id={open.id} onClose={() => setOpen(null)} />}
      {open?.kind === 'verification' && <VerificationDetail id={open.id} onClose={() => setOpen(null)} />}
      {open?.kind === 'feedback' && <FeedbackDetail id={open.id} onClose={() => setOpen(null)} />}
      {open?.kind === 'commitment' && <CommitmentDetail id={open.id} onClose={() => setOpen(null)} />}

      {creating === 'update' && <UpdateForm projectId={project.id} onClose={() => setCreating(null)} />}
      {creating === 'verification' && <VerificationForm projectId={project.id} onClose={() => setCreating(null)} />}
      {creating === 'feedback' && <FeedbackForm projectId={project.id} onClose={() => setCreating(null)} />}
      {creating === 'commitment' && <CommitmentForm projectId={project.id} onClose={() => setCreating(null)} />}
    </div>
  );
}

function TabList({ action, empty, note, children }: { action: React.ReactNode; empty: string; note?: string; children: React.ReactNode[] }) {
  return (
    <div>
      {(action || note) && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
          <span className="text-muted" style={{ fontSize: 12 }}>{note}</span>
          {action}
        </div>
      )}
      {children.length === 0 ? <div className="empty-state"><div className="empty-state-desc">{empty}</div></div>
        : <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{children}</div>}
    </div>
  );
}

function RowCard({ title, sub, badges, body, onClick }: { title: string; sub: string; badges: React.ReactNode; body?: string; onClick: () => void }) {
  return (
    <button type="button" className="card row-card" onClick={onClick}>
      <div className="row-card-head">
        <div>
          <div style={{ fontWeight: 600 }}>{title}</div>
          <div className="td-sub">{sub}</div>
        </div>
        <div className="row-card-badges">{badges}</div>
      </div>
      {body && <div className="row-card-body">{body}</div>}
    </button>
  );
}
