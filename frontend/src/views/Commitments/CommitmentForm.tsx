import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { EvidenceUpload } from '../../components/ui/EvidenceUpload';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import type { Commitment, CommitmentStatus } from '../../types';

const STATUSES: CommitmentStatus[] = ['Pending', 'In Progress', 'Completed', 'Overdue', 'Cancelled'];

interface Props {
  projectId?: string;
  commitment?: Commitment;
  onClose: () => void;
}

export function CommitmentForm({ projectId, commitment, onClose }: Props) {
  const { state, dispatch } = useDataStore();
  const { user } = useAuth();
  const isEdit = !!commitment;

  const [form, setForm] = useState<Partial<Commitment>>(commitment ?? {
    projectId: projectId ?? '',
    dateMade: new Date().toISOString().slice(0, 10),
    status: 'Pending',
    closureEvidence: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const refId = commitment?.id ?? `new-commit-${Date.now()}`;
  const uploadedFiles = state.evidence[refId] ?? [];

  const set = (k: keyof Commitment, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.projectId) e.projectId = 'Project is required';
    if (!form.institution?.trim()) e.institution = 'Institution is required';
    if (!form.commitmentMade?.trim()) e.commitmentMade = 'Commitment description is required';
    if (!form.dueDate) e.dueDate = 'Due date is required';
    // Hard rule: "Completed" requires closure evidence
    if (form.status === 'Completed' && !form.closureEvidence?.trim() && uploadedFiles.length === 0) {
      e.status = 'Cannot mark "Completed" without closure evidence (text reference or uploaded file)';
    }
    return e;
  };

  const handleSubmit = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    const ts = new Date().toISOString();
    if (isEdit) {
      dispatch({ type: 'UPDATE_COMMITMENT', id: commitment!.id, patch: { ...form } as Partial<Commitment>, audit: { createdBy: user!.name, createdAt: ts, updatedAt: ts } });
    } else {
      const id = `CMT-${Date.now()}`;
      dispatch({ type: 'CREATE_COMMITMENT', payload: { ...form, id, createdBy: user!.name, createdAt: ts } as Commitment, audit: { createdBy: user!.name, createdAt: ts } });
    }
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
    <Modal title={isEdit ? 'Edit Commitment' : 'Log Stakeholder Commitment'} onClose={onClose} wide>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <F label="Project" name="projectId" required error={errors.projectId}>
          <select className="form-input" value={form.projectId ?? ''} onChange={e => set('projectId', e.target.value)}>
            <option value="">Select project</option>
            {state.projects.map(p => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
          </select>
        </F>
        <F label="Date Made" name="dateMade">
          <input className="form-input" type="date" value={form.dateMade ?? ''} onChange={e => set('dateMade', e.target.value)} />
        </F>
        <F label="Institution" name="institution" required error={errors.institution}>
          <input className="form-input" value={form.institution ?? ''} onChange={e => set('institution', e.target.value)} />
        </F>
        <F label="Stakeholder Name" name="stakeholder">
          <input className="form-input" value={form.stakeholder ?? ''} onChange={e => set('stakeholder', e.target.value)} />
        </F>
        <F label="Responsible Person" name="responsiblePerson">
          <input className="form-input" value={form.responsiblePerson ?? ''} onChange={e => set('responsiblePerson', e.target.value)} />
        </F>
        <F label="Due Date" name="dueDate" required error={errors.dueDate}>
          <input className="form-input" type="date" value={form.dueDate ?? ''} onChange={e => set('dueDate', e.target.value)} />
        </F>
        <F label="Status" name="status" error={errors.status}>
          <select className="form-input" value={form.status} onChange={e => set('status', e.target.value as CommitmentStatus)}>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
          {form.status === 'Completed' && (
            <p style={{ fontSize: 12, color: 'var(--color-warning)', margin: '4px 0 0' }}>
              ⚠️ Closure evidence is required to mark a commitment Completed.
            </p>
          )}
        </F>
        <F label="Last Follow-Up Date" name="lastFollowUp">
          <input className="form-input" type="date" value={form.lastFollowUp ?? ''} onChange={e => set('lastFollowUp', e.target.value)} />
        </F>
        <F label="Next Follow-Up Date" name="nextFollowUp">
          <input className="form-input" type="date" value={form.nextFollowUp ?? ''} onChange={e => set('nextFollowUp', e.target.value)} />
        </F>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Commitment Description" name="commitmentMade" required error={errors.commitmentMade}>
            <textarea className="form-input" rows={2} value={form.commitmentMade ?? ''} onChange={e => set('commitmentMade', e.target.value)} />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Evidence of Commitment (original source)" name="evidenceOfCommitment">
            <input className="form-input" value={form.evidenceOfCommitment ?? ''} onChange={e => set('evidenceOfCommitment', e.target.value)} placeholder="Meeting minutes, letter reference, etc." />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Closure Evidence (required for Completed status)" name="closureEvidence" error={form.status === 'Completed' ? errors.status : undefined}>
            <input className="form-input" value={form.closureEvidence ?? ''} onChange={e => set('closureEvidence', e.target.value)} placeholder="Evidence that commitment was fulfilled" />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Progress Note" name="progressNote">
            <textarea className="form-input" rows={2} value={form.progressNote ?? ''} onChange={e => set('progressNote', e.target.value)} />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Public Update (visible on public dashboard)" name="publicUpdate">
            <input className="form-input" value={form.publicUpdate ?? ''} onChange={e => set('publicUpdate', e.target.value)} />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <EvidenceUpload refId={refId} label="Upload closure evidence documents" />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>{isEdit ? 'Save Changes' : 'Log Commitment'}</button>
      </div>
    </Modal>
  );
}
