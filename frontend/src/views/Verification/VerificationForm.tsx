import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { EvidenceUpload } from '../../components/ui/EvidenceUpload';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import type { Verification, VerificationResult, VerificationMethod } from '../../types';

const METHODS: VerificationMethod[] = ['Site Visit', 'Document Check', 'Structured Call'];
const RESULTS: VerificationResult[] = ['Pending', 'Verified', 'Partly Verified', 'Not Verified'];

interface Props {
  projectId?: string;
  verification?: Verification;
  onClose: () => void;
}

export function VerificationForm({ projectId, verification, onClose }: Props) {
  const { state, dispatch } = useDataStore();
  const { user } = useAuth();
  const isEdit = !!verification;

  const [form, setForm] = useState<Partial<Verification>>(verification ?? {
    projectId: projectId ?? '',
    verificationDate: new Date().toISOString().slice(0, 10),
    method: 'Site Visit',
    result: 'Pending',
    physicalProgressPercent: 0,
    financialInfoSighted: false,
    qualityAcceptable: false,
    communityMembersConsulted: 0,
    publicationStatus: 'Draft',
    evidenceReference: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const refId = verification?.id ?? `new-verif-${Date.now()}`;
  const uploadedFiles = state.evidence[refId] ?? [];

  const set = (k: keyof Verification, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.projectId) e.projectId = 'Project is required';
    if (!form.verificationDate) e.verificationDate = 'Date is required';
    if (!form.verifierName?.trim()) e.verifierName = 'Verifier name is required';
    // Hard rule: "Verified" requires evidence
    if (form.result === 'Verified' && !form.evidenceReference?.trim() && uploadedFiles.length === 0) {
      e.result = 'Cannot set result to "Verified" without an evidence reference or uploaded file';
    }
    if ((form.physicalProgressPercent ?? 0) < 0 || (form.physicalProgressPercent ?? 0) > 100) e.physicalProgressPercent = 'Must be 0–100';
    return e;
  };

  const handleSubmit = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    const ts = new Date().toISOString();
    if (isEdit) {
      dispatch({ type: 'UPDATE_VERIFICATION', id: verification!.id, patch: { ...form } as Partial<Verification>, audit: { createdBy: user!.name, createdAt: ts, updatedAt: ts } });
    } else {
      const id = `VRF-${Date.now()}`;
      dispatch({ type: 'CREATE_VERIFICATION', payload: { ...form, id, createdBy: user!.name, createdAt: ts } as Verification, audit: { createdBy: user!.name, createdAt: ts } });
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
    <Modal title={isEdit ? 'Edit Verification' : 'Record Field Verification'} onClose={onClose} wide>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        <F label="Project" name="projectId" required error={errors.projectId}>
          <select className="form-input" value={form.projectId ?? ''} onChange={e => set('projectId', e.target.value)}>
            <option value="">Select project</option>
            {state.projects.map(p => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
          </select>
        </F>
        <F label="Verification Date" name="verificationDate" required error={errors.verificationDate}>
          <input className="form-input" type="date" value={form.verificationDate ?? ''} onChange={e => set('verificationDate', e.target.value)} />
        </F>
        <F label="Verifier Name" name="verifierName" required error={errors.verifierName}>
          <input className="form-input" value={form.verifierName ?? ''} onChange={e => set('verifierName', e.target.value)} />
        </F>
        <F label="Method" name="method">
          <select className="form-input" value={form.method} onChange={e => set('method', e.target.value as VerificationMethod)}>
            {METHODS.map(m => <option key={m}>{m}</option>)}
          </select>
        </F>
        <F label="Physical Progress (%)" name="physicalProgressPercent" error={errors.physicalProgressPercent}>
          <input className="form-input" type="number" min={0} max={100} value={form.physicalProgressPercent ?? 0} onChange={e => set('physicalProgressPercent', Number(e.target.value))} />
        </F>
        <F label="Community Members Consulted" name="communityMembersConsulted">
          <input className="form-input" type="number" min={0} value={form.communityMembersConsulted ?? 0} onChange={e => set('communityMembersConsulted', Number(e.target.value))} />
        </F>
        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 24, marginBottom: 14 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
            <input type="checkbox" checked={!!form.financialInfoSighted} onChange={e => set('financialInfoSighted', e.target.checked)} />
            Financial info sighted
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13 }}>
            <input type="checkbox" checked={!!form.qualityAcceptable} onChange={e => set('qualityAcceptable', e.target.checked)} />
            Quality acceptable
          </label>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Expected vs. Observed" name="expectedVsObserved">
            <textarea className="form-input" rows={2} value={form.expectedVsObserved ?? ''} onChange={e => set('expectedVsObserved', e.target.value)} />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Key Gap / Concern" name="keyGapConcern">
            <textarea className="form-input" rows={2} value={form.keyGapConcern ?? ''} onChange={e => set('keyGapConcern', e.target.value)} />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Corrective Action Required" name="correctiveActionRequired">
            <input className="form-input" value={form.correctiveActionRequired ?? ''} onChange={e => set('correctiveActionRequired', e.target.value)} />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Verification Result" name="result" required error={errors.result}>
            <select className="form-input" value={form.result} onChange={e => set('result', e.target.value as VerificationResult)}>
              {RESULTS.map(r => <option key={r}>{r}</option>)}
            </select>
            {form.result === 'Verified' && (
              <p style={{ fontSize: 12, color: 'var(--color-warning)', margin: '4px 0 0' }}>
                ⚠️ "Verified" requires an evidence reference or uploaded file.
              </p>
            )}
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Evidence Reference (document ID, photo batch, etc.)" name="evidenceReference">
            <input className="form-input" value={form.evidenceReference ?? ''} onChange={e => set('evidenceReference', e.target.value)} placeholder="e.g. SITE-VISIT-2024-001.pdf" />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <EvidenceUpload refId={refId} label="Upload evidence files (required for Verified result)" />
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>{isEdit ? 'Save Changes' : 'Record Verification'}</button>
      </div>
    </Modal>
  );
}
