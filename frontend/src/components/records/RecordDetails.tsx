/**
 * Detail views for monthly updates, verifications, feedback and commitments.
 * Each reads the live record from the store (so workflow changes show
 * immediately) and switches to its edit form in place.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { DetailField, DetailSection, RecordMeta, yesNo } from '../ui/Detail';
import { EvidenceList } from '../ui/EvidenceList';
import { WorkflowActions } from '../ui/WorkflowActions';
import { Currency } from '../ui/Currency';
import { ProgressBar } from '../ui/ProgressBar';
import {
  ProjectStatusBadge, VerificationBadge, PriorityBadge, CaseStatusBadge, CommitmentStatusBadge,
} from '../ui/StatusBadge';
import { RecordHistory } from './RecordHistory';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatMonth, isCommitmentOverdue } from '../../utils/format';
import { UpdateForm } from '../../views/Updates/UpdateForm';
import { VerificationForm } from '../../views/Verification/VerificationForm';
import { FeedbackForm } from '../../views/Feedback/FeedbackForm';
import { CommitmentForm } from '../../views/Commitments/CommitmentForm';

function ProjectLink({ id }: { id: string }) {
  const { state } = useDataStore();
  const p = state.projects.find(x => x.id === id);
  return <Link to={`/projects/${id}`}>{id}{p ? ` — ${p.name}` : ''}</Link>;
}

function EditButton({ onClick }: { onClick: () => void }) {
  return <button type="button" className="btn btn-secondary btn-sm" onClick={onClick}><Pencil size={13} /> Edit</button>;
}

function Missing({ onClose }: { onClose: () => void }) {
  return <Modal title="Record not found" onClose={onClose}><p className="text-secondary">It may have been removed or you no longer have access.</p></Modal>;
}

// ── Monthly update ────────────────────────────────────────────────────────────

export function UpdateDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { state } = useDataStore();
  const { can } = useAuth();
  const [editing, setEditing] = useState(false);
  const u = state.updates.find(x => x.id === id);
  if (!u) return <Missing onClose={onClose} />;
  if (editing) return <UpdateForm update={u} onClose={() => setEditing(false)} />;

  return (
    <Modal title={`${formatMonth(u.reportingMonth)} update`} onClose={onClose} wide
      headerExtra={can('edit:update') && <EditButton onClick={() => setEditing(true)} />}>
      <div className="detail-badges">
        <span className="td-mono text-secondary">{u.id}</span>
        <ProjectStatusBadge status={u.currentStatus} />
        {u.isVerified ? <span className="badge badge-green">✓ Verified</span> : <span className="badge badge-gray">Self-reported</span>}
      </div>
      <WorkflowActions entity="update" id={u.id} current={u.publicationStatus} />
      <DetailSection>
        <DetailField label="Project" value={<ProjectLink id={u.projectId} />} full />
        <DetailField label="Reporting officer" value={u.officer} />
        <DetailField label="Progress" value={<ProgressBar value={u.progressPercent} />} />
        <DetailField label="Released to date" value={<Currency amount={u.amountReleasedToDate} />} />
        <DetailField label="Spent to date" value={<Currency amount={u.amountSpentToDate} />} />
        <DetailField label="People reached" value={u.peopleReached.toLocaleString()} />
        <DetailField label="Women & girls" value={u.womenGirlsReached.toLocaleString()} />
        <DetailField label="Persons with disabilities" value={u.pwdReached.toLocaleString()} />
        <DetailField label="Activities completed" value={u.activitiesCompleted} full />
        <DetailField label="Main result" value={u.mainResult} full />
        <DetailField label="Main challenge" value={u.mainChallenge} full />
        <DetailField label="Next action" value={u.nextAction} full />
      </DetailSection>
      <DetailSection title="Evidence">
        <DetailField label="" value={<EvidenceList files={u.evidenceFiles} reference={u.evidenceReference} />} full />
      </DetailSection>
      <RecordMeta record={{ ...u, createdAt: u.createdAt ?? u.submittedAt }} />
      <RecordHistory entityId={u.id} />
    </Modal>
  );
}

// ── Verification ──────────────────────────────────────────────────────────────

export function VerificationDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { state } = useDataStore();
  const { can } = useAuth();
  const [editing, setEditing] = useState(false);
  const v = state.verifications.find(x => x.id === id);
  if (!v) return <Missing onClose={onClose} />;
  if (editing) return <VerificationForm verification={v} onClose={() => setEditing(false)} />;

  return (
    <Modal title={`Verification ${v.id}`} onClose={onClose} wide
      headerExtra={can('edit:verification') && <EditButton onClick={() => setEditing(true)} />}>
      <div className="detail-badges"><VerificationBadge result={v.result} /><span className="text-secondary" style={{ fontSize: 13 }}>{v.method} · {formatDate(v.verificationDate, 'long')}</span></div>
      <WorkflowActions entity="verification" id={v.id} current={v.publicationStatus} />
      <DetailSection>
        <DetailField label="Project" value={<ProjectLink id={v.projectId} />} full />
        <DetailField label="Verifier" value={v.verifierName} />
        <DetailField label="Physical progress observed" value={`${v.physicalProgressPercent}%`} />
        <DetailField label="Financial info sighted" value={yesNo(v.financialInfoSighted)} />
        <DetailField label="Quality acceptable" value={yesNo(v.qualityAcceptable)} />
        <DetailField label="Community members consulted" value={String(v.communityMembersConsulted)} />
        <DetailField label="Expected vs. observed" value={v.expectedVsObserved} full />
        <DetailField label="Key gap / concern" value={v.keyGapConcern} full />
        <DetailField label="Corrective action required" value={v.correctiveActionRequired} full />
      </DetailSection>
      <DetailSection title="Evidence (restricted — never shown publicly)">
        <DetailField label="" value={<EvidenceList files={v.evidenceFiles} reference={v.evidenceReference} />} full />
      </DetailSection>
      <RecordMeta record={v} />
      <RecordHistory entityId={v.id} />
    </Modal>
  );
}

// ── Feedback ──────────────────────────────────────────────────────────────────

export function FeedbackDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { state } = useDataStore();
  const { can } = useAuth();
  const [editing, setEditing] = useState(false);
  const f = state.feedback.find(x => x.id === id);
  if (!f) return <Missing onClose={onClose} />;
  if (editing) return <FeedbackForm feedback={f} onClose={() => setEditing(false)} />;

  return (
    <Modal title={`Feedback ${f.id}`} onClose={onClose} wide
      headerExtra={can('edit:feedback') && <EditButton onClick={() => setEditing(true)} />}>
      <div className="detail-badges">
        <span className="badge badge-blue">{f.category}</span>
        <PriorityBadge priority={f.priority} />
        <CaseStatusBadge status={f.caseStatus} />
      </div>
      <WorkflowActions entity="feedback" id={f.id} current={f.publicationStatus ?? 'Draft'} />
      <DetailSection>
        <DetailField label="Project" value={<ProjectLink id={f.projectId} />} full />
        <DetailField label="Date received" value={formatDate(f.dateReceived, 'long')} />
        <DetailField label="Location" value={`${f.community}, ${f.lga}`} />
        <DetailField label="Source group" value={f.sourceGroup} />
        <DetailField label="Consent to use anonymously" value={yesNo(f.consentToUseAnonymously)} />
        <DetailField label="Summary" value={f.summary} full />
      </DetailSection>
      <DetailSection title="Case handling">
        <DetailField label={f.caseStatus === 'Referred' ? 'Referred to' : 'Assigned to'} value={f.assignedTo} />
        <DetailField label="Date closed" value={f.dateClosed ? formatDate(f.dateClosed) : null} />
        <DetailField label="Action / referral taken" value={f.actionTaken} full />
        <DetailField label="Public response" value={f.publicResponse} full />
        {(f.evidenceFiles?.length ?? 0) > 0 && <DetailField label="Attachments" value={<EvidenceList files={f.evidenceFiles} />} full />}
      </DetailSection>
      <div className="form-helper">
        On the public site this case shows only its category, status and public response{f.consentToUseAnonymously ? ', plus the summary (consent given)' : ''} — never the community or source.
      </div>
      <RecordMeta record={f} />
      <RecordHistory entityId={f.id} />
    </Modal>
  );
}

// ── Commitment ────────────────────────────────────────────────────────────────

export function CommitmentDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { state } = useDataStore();
  const { can } = useAuth();
  const [editing, setEditing] = useState(false);
  const c = state.commitments.find(x => x.id === id);
  if (!c) return <Missing onClose={onClose} />;
  if (editing) return <CommitmentForm commitment={c} onClose={() => setEditing(false)} />;
  const overdue = isCommitmentOverdue(c);

  return (
    <Modal title={`Commitment ${c.id}`} onClose={onClose} wide
      headerExtra={can('edit:commitment') && <EditButton onClick={() => setEditing(true)} />}>
      <div className="detail-badges">
        <CommitmentStatusBadge status={c.status} />
        {overdue && c.status !== 'Overdue' && <span className="badge badge-red">Past due date</span>}
      </div>
      <WorkflowActions entity="commitment" id={c.id} current={c.publicationStatus ?? 'Draft'} />
      <DetailSection>
        <DetailField label="Project / issue" value={<ProjectLink id={c.projectId} />} full />
        <DetailField label="Commitment" value={c.commitmentMade} full />
        <DetailField label="Institution" value={c.institution} />
        <DetailField label="Stakeholder" value={c.stakeholder} />
        <DetailField label="Responsible person / office" value={c.responsiblePerson} />
        <DetailField label="Date made" value={formatDate(c.dateMade)} />
        <DetailField label="Due date" value={<span style={{ color: overdue ? 'var(--red-500)' : undefined }}>{formatDate(c.dueDate)}</span>} />
        <DetailField label="Evidence of commitment" value={c.evidenceOfCommitment} />
      </DetailSection>
      <DetailSection title="Follow-up">
        <DetailField label="Last follow-up" value={c.lastFollowUp ? formatDate(c.lastFollowUp) : null} />
        <DetailField label="Next follow-up" value={c.nextFollowUp ? formatDate(c.nextFollowUp) : null} />
        <DetailField label="Progress note" value={c.progressNote} full />
        <DetailField label="Public update" value={c.publicUpdate} full />
      </DetailSection>
      <DetailSection title="Closure evidence">
        <DetailField label="" value={<EvidenceList files={c.evidenceFiles} reference={c.closureEvidence} />} full />
      </DetailSection>
      <RecordMeta record={c} />
      <RecordHistory entityId={c.id} />
    </Modal>
  );
}
