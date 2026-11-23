import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { EvidenceUpload } from '../../components/ui/EvidenceUpload';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import type { MonthlyUpdate, ProjectStatus } from '../../types';

const STATUSES: ProjectStatus[] = ['Not Started', 'Ongoing', 'Delayed', 'Completed', 'Abandoned', 'Stalled'];

interface Props {
  projectId?: string;
  update?: MonthlyUpdate;
  onClose: () => void;
}

export function UpdateForm({ projectId, update, onClose }: Props) {
  const { state, dispatch } = useDataStore();
  const { user } = useAuth();
  const isEdit = !!update;

  const now = new Date();
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const [form, setForm] = useState<Partial<MonthlyUpdate>>(update ?? {
    projectId: projectId ?? '',
    reportingMonth: defaultMonth,
    publicationStatus: 'Draft',
    currentStatus: 'Ongoing',
    isVerified: false,
    progressPercent: 0,
    amountReleasedToDate: 0,
    amountSpentToDate: 0,
    peopleReached: 0,
    womenGirlsReached: 0,
    pwdReached: 0,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const refId = update?.id ?? `new-update-${Date.now()}`;

  const set = (k: keyof MonthlyUpdate, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.projectId) e.projectId = 'Project is required';
    if (!form.reportingMonth) e.reportingMonth = 'Reporting month is required';
    if (!form.officer?.trim()) e.officer = 'Reporting officer is required';
    if (!form.activitiesCompleted?.trim()) e.activitiesCompleted = 'Activities completed is required';
    if ((form.progressPercent ?? 0) < 0 || (form.progressPercent ?? 0) > 100) e.progressPercent = 'Must be 0–100';
    return e;
  };

  const handleSubmit = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    const ts = new Date().toISOString();
    if (isEdit) {
      dispatch({ type: 'UPDATE_UPDATE', id: update!.id, patch: { ...form } as Partial<MonthlyUpdate>, audit: { createdBy: user!.name, createdAt: ts, updatedAt: ts } });
    } else {
      const id = `UPD-${Date.now()}`;
      dispatch({ type: 'CREATE_UPDATE', payload: { ...form, id, submittedAt: ts, createdBy: user!.name, createdAt: ts } as MonthlyUpdate, audit: { createdBy: user!.name, createdAt: ts } });
    }
    onClose();
  };

  const F = ({ label, name, required, error, style, children }: { label: string; name: string; required?: boolean; error?: string; style?: React.CSSProperties; children: React.ReactNode }) => (
    <div style={{ marginBottom: 14, ...style }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
        {label}{required && <span style={{ color: 'var(--color-error)', marginLeft: 2 }}>*</span>}
      </label>
      {children}
      {error && <span style={{ fontSize: 11, color: 'var(--color-error)' }}>{error}</span>}
    </div>
  );

  return (
    <Modal title={isEdit ? 'Edit Monthly Update' : 'Submit Monthly Update'} onClose={onClose} wide>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <F label="Project" name="projectId" required error={errors.projectId}>
          <select className="form-input" value={form.projectId ?? ''} onChange={e => set('projectId', e.target.value)}>
            <option value="">Select project</option>
            {state.projects.map(p => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
          </select>
        </F>
        <F label="Reporting Month" name="reportingMonth" required error={errors.reportingMonth}>
          <input className="form-input" type="month" value={form.reportingMonth ?? ''} onChange={e => set('reportingMonth', e.target.value)} />
        </F>
        <F label="Reporting Officer" name="officer" required error={errors.officer}>
          <input className="form-input" value={form.officer ?? ''} onChange={e => set('officer', e.target.value)} />
        </F>
        <F label="Current Status" name="currentStatus">
          <select className="form-input" value={form.currentStatus} onChange={e => set('currentStatus', e.target.value as ProjectStatus)}>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </F>
        <F label="Progress (%)" name="progressPercent" error={errors.progressPercent}>
          <input className="form-input" type="number" min={0} max={100} value={form.progressPercent ?? 0} onChange={e => set('progressPercent', Number(e.target.value))} />
        </F>
        <F label="Amount Released to Date (₦)" name="amountReleasedToDate">
          <input className="form-input" type="number" min={0} value={form.amountReleasedToDate ?? 0} onChange={e => set('amountReleasedToDate', Number(e.target.value))} />
        </F>
        <F label="Amount Spent to Date (₦)" name="amountSpentToDate">
          <input className="form-input" type="number" min={0} value={form.amountSpentToDate ?? 0} onChange={e => set('amountSpentToDate', Number(e.target.value))} />
        </F>
        <F label="People Reached" name="peopleReached">
          <input className="form-input" type="number" min={0} value={form.peopleReached ?? 0} onChange={e => set('peopleReached', Number(e.target.value))} />
        </F>
        <F label="Women & Girls Reached" name="womenGirlsReached">
          <input className="form-input" type="number" min={0} value={form.womenGirlsReached ?? 0} onChange={e => set('womenGirlsReached', Number(e.target.value))} />
        </F>
        <F label="PWD Reached" name="pwdReached">
          <input className="form-input" type="number" min={0} value={form.pwdReached ?? 0} onChange={e => set('pwdReached', Number(e.target.value))} />
        </F>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Activities Completed" name="activitiesCompleted" required error={errors.activitiesCompleted}>
            <textarea className="form-input" rows={3} value={form.activitiesCompleted ?? ''} onChange={e => set('activitiesCompleted', e.target.value)} />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Main Result" name="mainResult">
            <textarea className="form-input" rows={2} value={form.mainResult ?? ''} onChange={e => set('mainResult', e.target.value)} />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Main Challenge" name="mainChallenge">
            <textarea className="form-input" rows={2} value={form.mainChallenge ?? ''} onChange={e => set('mainChallenge', e.target.value)} />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Next Action" name="nextAction">
            <input className="form-input" value={form.nextAction ?? ''} onChange={e => set('nextAction', e.target.value)} />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <EvidenceUpload refId={refId} label="Supporting evidence (photos, documents)" />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>{isEdit ? 'Save Changes' : 'Submit Update'}</button>
      </div>
    </Modal>
  );
}
