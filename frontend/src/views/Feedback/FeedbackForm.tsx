import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import type { Feedback, FeedbackCategory, FeedbackPriority, CaseStatus } from '../../types';

const CATEGORIES: FeedbackCategory[] = ['Information Request', 'Complaint', 'Suggestion', 'Safeguarding Concern', 'Service Gap', 'Positive Feedback'];
const PRIORITIES: FeedbackPriority[] = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES: CaseStatus[] = ['Open', 'In Progress', 'Closed', 'Referred'];
const LGAS = ['Chikun', 'Igabi', 'Kaduna North', 'Kaduna South', 'Kajuru', 'Kachia', 'Zaria'];

interface Props {
  projectId?: string;
  onClose: () => void;
}

export function FeedbackForm({ projectId, onClose }: Props) {
  const { state, dispatch } = useDataStore();
  const { user } = useAuth();

  const [form, setForm] = useState<Partial<Feedback>>({
    projectId: projectId ?? '',
    dateReceived: new Date().toISOString().slice(0, 10),
    category: 'Information Request',
    priority: 'Medium',
    caseStatus: 'Open',
    consentToUseAnonymously: false,
    isSafeguarding: false,
    dateClosed: null,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (k: keyof Feedback, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const isSafeguarding = form.category === 'Safeguarding Concern';

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.projectId) e.projectId = 'Project is required';
    if (!form.community?.trim()) e.community = 'Community is required';
    if (!form.summary?.trim()) e.summary = 'Summary is required';
    return e;
  };

  const handleSubmit = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    const ts = new Date().toISOString();
    const id = `FB-${Date.now()}`;
    dispatch({
      type: 'CREATE_FEEDBACK',
      payload: {
        ...form,
        id,
        isSafeguarding: isSafeguarding,
        createdBy: user!.name,
        createdAt: ts,
      } as Feedback,
      audit: { createdBy: user!.name, createdAt: ts },
    });
    onClose();
  };

  const F = ({ label, name, required, error, children }: { label: string; name: string; required?: boolean; error?: string; children: React.ReactNode }) => (
    <div style={{ marginBottom: 14 }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
        {label}{required && <span style={{ color: 'var(--color-error)', marginLeft: 2 }}>*</span>}
      </label>
      {children}
      {error && <span style={{ fontSize: 11, color: 'var(--color-error)' }}>{error}</span>}
    </div>
  );

  return (
    <Modal title="Log Community Feedback" onClose={onClose} wide>
      {isSafeguarding && (
        <div style={{
          background: 'var(--color-error-tint, #fef2f2)', border: '1px solid var(--color-error)',
          borderRadius: 'var(--radius-md)', padding: '10px 14px', marginBottom: 16, fontSize: 13,
          color: 'var(--color-error)',
        }}>
          🔒 <strong>Safeguarding case</strong> — this record will be restricted to Administrators only and never shown publicly.
        </div>
      )}

      <div style={{ padding: '10px 14px', background: 'var(--accent-tint)', borderRadius: 'var(--radius-md)', marginBottom: 16, fontSize: 13 }}>
        <strong>Consent notice:</strong> Community members have the right to withdraw their feedback at any time. Consent to use feedback anonymously is <em>not</em> collected by default.
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <F label="Project" name="projectId" required error={errors.projectId}>
          <select className="form-input" value={form.projectId ?? ''} onChange={e => set('projectId', e.target.value)}>
            <option value="">Select project</option>
            {state.projects.map(p => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
          </select>
        </F>
        <F label="Date Received" name="dateReceived">
          <input className="form-input" type="date" value={form.dateReceived ?? ''} onChange={e => set('dateReceived', e.target.value)} />
        </F>
        <F label="LGA" name="lga">
          <select className="form-input" value={form.lga ?? ''} onChange={e => set('lga', e.target.value)}>
            <option value="">Select LGA</option>
            {LGAS.map(l => <option key={l}>{l}</option>)}
          </select>
        </F>
        <F label="Community" name="community" required error={errors.community}>
          <input className="form-input" value={form.community ?? ''} onChange={e => set('community', e.target.value)} />
        </F>
        <F label="Source Group" name="sourceGroup">
          <input className="form-input" value={form.sourceGroup ?? ''} onChange={e => set('sourceGroup', e.target.value)} placeholder="e.g. Women's group, youth" />
        </F>
        <F label="Category" name="category">
          <select className="form-input" value={form.category} onChange={e => set('category', e.target.value as FeedbackCategory)}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>
        </F>
        <F label="Priority" name="priority">
          <select className="form-input" value={form.priority} onChange={e => set('priority', e.target.value as FeedbackPriority)}>
            {PRIORITIES.map(p => <option key={p}>{p}</option>)}
          </select>
        </F>
        <F label="Case Status" name="caseStatus">
          <select className="form-input" value={form.caseStatus} onChange={e => set('caseStatus', e.target.value as CaseStatus)}>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </F>
        <F label="Assigned To" name="assignedTo">
          <input className="form-input" value={form.assignedTo ?? ''} onChange={e => set('assignedTo', e.target.value)} />
        </F>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, alignSelf: 'end' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
            <input type="checkbox" checked={!!form.consentToUseAnonymously} onChange={e => set('consentToUseAnonymously', e.target.checked)} />
            <span>Consent to use anonymously given <em>(default: No)</em></span>
          </label>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Feedback Summary" name="summary" required error={errors.summary}>
            <textarea className="form-input" rows={3} value={form.summary ?? ''} onChange={e => set('summary', e.target.value)} placeholder="Describe the feedback received..." />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Action Taken" name="actionTaken">
            <textarea className="form-input" rows={2} value={form.actionTaken ?? ''} onChange={e => set('actionTaken', e.target.value)} />
          </F>
        </div>
        {!isSafeguarding && (
          <div style={{ gridColumn: '1 / -1' }}>
            <F label="Public Response (shown on public dashboard)" name="publicResponse">
              <input className="form-input" value={form.publicResponse ?? ''} onChange={e => set('publicResponse', e.target.value)} />
            </F>
          </div>
        )}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Log Feedback</button>
      </div>
    </Modal>
  );
}
