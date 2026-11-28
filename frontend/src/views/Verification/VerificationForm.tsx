import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Field, FormGrid, FormSection, FormFooter, NumberInput } from '../../components/ui/FormField';
import { EvidenceUpload } from '../../components/ui/EvidenceUpload';
import { ReopenNotice } from '../../components/ui/ReopenNotice';
import { useToast } from '../../components/ui/Toast';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import { useRecordForm } from '../../hooks/useRecordForm';
import { validateVerification } from '../../validation';
import { todayIso } from '../../utils/format';
import { VERIFICATION_METHODS, VERIFICATION_RESULTS } from '../../types';
import type { Verification, VerificationInput } from '../../types';

function toInput(v: Verification): VerificationInput {
  const { id: _i, createdBy: _cb, createdAt: _ca, updatedBy: _ub, updatedAt: _ua, publicationStatus: _p, ...rest } = v;
  return { ...rest, evidenceFiles: rest.evidenceFiles ?? [] };
}

export function VerificationForm({ projectId, verification, onClose }: { projectId?: string; verification?: Verification; onClose: () => void }) {
  const { state, actions } = useDataStore();
  const { user } = useAuth();
  const toast = useToast();
  const isEdit = !!verification;
  const [uploading, setUploading] = useState(false);

  const { form, set, errors, warnings, saving, formError, submit } = useRecordForm<VerificationInput>(
    verification ? toInput(verification) : {
      projectId: projectId ?? '', verificationDate: todayIso(), verifierName: user?.name ?? '', method: 'Site Visit',
      expectedVsObserved: '', physicalProgressPercent: 0, financialInfoSighted: false, qualityAcceptable: false,
      communityMembersConsulted: 0, result: 'Pending', keyGapConcern: '', correctiveActionRequired: '',
      evidenceReference: '', evidenceFiles: [],
    },
    validateVerification,
  );

  const project = state.projects.find(p => p.id === form.projectId);
  const latestUpdate = state.updates.filter(u => u.projectId === form.projectId).sort((a, b) => b.reportingMonth.localeCompare(a.reportingMonth))[0];
  const evidenceMissing = form.result === 'Verified' && !form.evidenceReference.trim() && !(form.evidenceFiles?.length);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let saved: Verification | undefined;
    const ok = await submit(async v => { saved = isEdit ? await actions.updateVerification(verification!.id, v) : await actions.createVerification(v); });
    if (ok && saved) {
      toast(isEdit ? `Saved ${saved.id}` : `Recorded ${saved.id} as a draft`);
      onClose();
    }
  };

  return (
    <Modal title={isEdit ? `Edit ${verification!.id}` : 'Record field verification'} onClose={onClose} wide>
      <form onSubmit={onSubmit} noValidate>
        {isEdit && <ReopenNotice status={verification!.publicationStatus} />}
        <FormSection title="Visit details">
          <Field label="Project" required error={errors.projectId}>
            <select className="form-select" value={form.projectId} disabled={isEdit} onChange={e => set('projectId', e.target.value)}>
              <option value="">Choose a project…</option>
              {state.projects.map(p => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
            </select>
          </Field>
          <Field label="Verification date" required error={errors.verificationDate}>
            <input className="form-input" type="date" max={todayIso()} value={form.verificationDate} onChange={e => set('verificationDate', e.target.value)} />
          </Field>
          <Field label="Verifier name" required error={errors.verifierName}>
            <input className="form-input" value={form.verifierName} onChange={e => set('verifierName', e.target.value)} />
          </Field>
          <Field label="Method" required error={errors.method}>
            <select className="form-select" value={form.method} onChange={e => set('method', e.target.value as VerificationInput['method'])}>
              {VERIFICATION_METHODS.map(m => <option key={m}>{m}</option>)}
            </select>
          </Field>
          {project && (
            <div className="form-group form-full form-helper">
              Claimed so far: <strong>{latestUpdate?.progressPercent ?? project.progressPercent}%</strong> progress
              {latestUpdate ? ` (update ${latestUpdate.reportingMonth}, ${latestUpdate.isVerified ? 'verified' : 'self-reported'})` : ' (project register)'}.
            </div>
          )}
        </FormSection>

        <FormSection title="What you found">
          <Field label="Expected vs. observed" full error={errors.expectedVsObserved}>
            <textarea className="form-textarea" rows={3} value={form.expectedVsObserved} onChange={e => set('expectedVsObserved', e.target.value)} />
          </Field>
          <Field label="Physical progress observed (%)" error={errors.physicalProgressPercent}>
            <NumberInput value={form.physicalProgressPercent} onChange={v => set('physicalProgressPercent', v)} max={100} />
          </Field>
          <Field label="Community members consulted" error={errors.communityMembersConsulted}>
            <NumberInput value={form.communityMembersConsulted} onChange={v => set('communityMembersConsulted', v)} />
          </Field>
          <div className="form-group form-full checkbox-row">
            <label><input type="checkbox" checked={form.financialInfoSighted} onChange={e => set('financialInfoSighted', e.target.checked)} /> Financial information sighted</label>
            <label><input type="checkbox" checked={form.qualityAcceptable} onChange={e => set('qualityAcceptable', e.target.checked)} /> Quality acceptable</label>
          </div>
          <Field label="Key gap / concern" full error={errors.keyGapConcern}>
            <textarea className="form-textarea" rows={2} value={form.keyGapConcern} onChange={e => set('keyGapConcern', e.target.value)} />
          </Field>
          <Field label="Corrective action required" full error={errors.correctiveActionRequired}>
            <input className="form-input" value={form.correctiveActionRequired} onChange={e => set('correctiveActionRequired', e.target.value)} />
          </Field>
        </FormSection>

        <FormGrid>
          <Field label="Verification result" required full error={errors.result} warning={warnings.result}>
            <select className="form-select" value={form.result} onChange={e => set('result', e.target.value as VerificationInput['result'])}>
              {VERIFICATION_RESULTS.map(r => <option key={r}>{r}</option>)}
            </select>
          </Field>
          {evidenceMissing && (
            <div className="alert alert-warn form-full" style={{ marginBottom: 12 }}>
              <ShieldAlert size={15} /> "Verified" needs evidence: add a reference below or upload a file.
            </div>
          )}
          <Field label="Evidence reference" full error={errors.evidenceReference} hint="Document ID, photo batch or file name">
            <input className="form-input" value={form.evidenceReference} onChange={e => set('evidenceReference', e.target.value)} />
          </Field>
          <EvidenceUpload value={form.evidenceFiles ?? []} onChange={files => set('evidenceFiles', files)} onBusyChange={setUploading}
            label="Evidence files" hint="Required for a Verified result unless you gave a reference above" />
        </FormGrid>

        <FormFooter onCancel={onClose} saving={saving} disabled={uploading} formError={formError} submitLabel={isEdit ? 'Save changes' : 'Record verification'} />
      </form>
    </Modal>
  );
}
