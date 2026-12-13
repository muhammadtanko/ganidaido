import { useState } from 'react';

const COMMITMENT_MEDIA_TYPES = [
  'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/aac', 'audio/mp4',
  'video/mp4', 'video/webm', 'video/quicktime',
  'image/jpeg', 'image/png', 'image/webp',
  'application/pdf',
];
const COMMITMENT_MEDIA_LABEL = 'MP3, WAV, OGG, AAC, MP4, WebM, MOV, JPG, PNG, PDF';
import { ShieldAlert } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Field, FormSection, FormFooter } from '../../components/ui/FormField';
import { EvidenceUpload } from '../../components/ui/EvidenceUpload';
import { ReopenNotice } from '../../components/ui/ReopenNotice';
import { useToast } from '../../components/ui/Toast';
import { useDataStore } from '../../store/DataStore';
import { useRecordForm } from '../../hooks/useRecordForm';
import { validateCommitment } from '../../validation';
import { todayIso } from '../../utils/format';
import { COMMITMENT_STATUSES } from '../../types';
import type { Commitment, CommitmentInput } from '../../types';

function toInput(c: Commitment): CommitmentInput {
  const { id: _i, version: _v, createdBy: _cb, createdAt: _ca, updatedBy: _ub, updatedAt: _ua, publicationStatus: _p, ...rest } = c;
  return { ...rest, evidenceFiles: rest.evidenceFiles ?? [], commitmentEvidenceFiles: rest.commitmentEvidenceFiles ?? [] };
}

export function CommitmentForm({ projectId, commitment, onClose }: { projectId?: string; commitment?: Commitment; onClose: () => void }) {
  const { state, actions } = useDataStore();
  const toast = useToast();
  const isEdit = !!commitment;
  const [uploading, setUploading] = useState(false);

  const { form, set, errors, warnings, saving, formError, submit } = useRecordForm<CommitmentInput>(
    commitment ? toInput(commitment) : {
      projectId: projectId ?? '', dateMade: todayIso(), institution: '', stakeholder: '', commitmentMade: '',
      responsiblePerson: '', dueDate: '', evidenceOfCommitment: '', commitmentEvidenceFiles: [],
      status: 'Pending', progressNote: '',
      lastFollowUp: '', nextFollowUp: '', closureEvidence: '', publicUpdate: '', evidenceFiles: [],
    },
    validateCommitment,
  );

  const closing = form.status === 'Completed';
  const closureMissing = closing && !form.closureEvidence.trim() && !(form.evidenceFiles?.length);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let saved: Commitment | undefined;
    const ok = await submit(async v => { saved = isEdit ? await actions.updateCommitment(commitment!.id, v) : await actions.createCommitment(v); });
    if (ok && saved) {
      toast(isEdit ? `Saved ${saved.id} (version ${saved.version})` : `Recorded ${saved.id} as a draft`);
      onClose();
    }
  };

  return (
    <Modal title={isEdit ? `Follow up ${commitment!.id}` : 'Record stakeholder commitment'} onClose={onClose} wide>
      <form onSubmit={onSubmit} noValidate>
        {isEdit && <ReopenNotice status={commitment!.publicationStatus} />}
        <FormSection title="The commitment">
          <Field label="Project / issue" required error={errors.projectId}>
            <select className="form-select" value={form.projectId} disabled={isEdit} onChange={e => set('projectId', e.target.value)}>
              <option value="">Choose a project…</option>
              {state.projects.map(p => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
            </select>
          </Field>
          <Field label="Date made" required error={errors.dateMade}>
            <input className="form-input" type="date" max={todayIso()} value={form.dateMade} onChange={e => set('dateMade', e.target.value)} />
          </Field>
          <Field label="Responsible institution" required error={errors.institution}>
            <input className="form-input" value={form.institution} onChange={e => set('institution', e.target.value)} placeholder="e.g. Kaduna SUBEB" />
          </Field>
          <Field label="Stakeholder" error={errors.stakeholder} hint="Office or title">
            <input className="form-input" value={form.stakeholder} onChange={e => set('stakeholder', e.target.value)} />
          </Field>
          <Field label="Commitment made" required full error={errors.commitmentMade}>
            <textarea className="form-textarea" rows={2} value={form.commitmentMade} onChange={e => set('commitmentMade', e.target.value)} />
          </Field>
          <Field label="Responsible person / office" error={errors.responsiblePerson}>
            <input className="form-input" value={form.responsiblePerson} onChange={e => set('responsiblePerson', e.target.value)} />
          </Field>
          <Field label="Due date" required error={errors.dueDate}>
            <input className="form-input" type="date" min={form.dateMade || undefined} value={form.dueDate} onChange={e => set('dueDate', e.target.value)} />
          </Field>
          <Field label="Evidence reference" full error={errors.evidenceOfCommitment} hint="Optional text reference — meeting minutes number, letter ref, etc.">
            <input className="form-input" value={form.evidenceOfCommitment} onChange={e => set('evidenceOfCommitment', e.target.value)} placeholder="e.g. Meeting minutes ref. KAD/EDU/2024/08" />
          </Field>
          <EvidenceUpload
            value={form.commitmentEvidenceFiles ?? []}
            onChange={files => set('commitmentEvidenceFiles', files)}
            onBusyChange={setUploading}
            label="Evidence of commitment (media)"
            hint="Upload audio recordings, videos, photos or documents that capture the commitment"
            allowedTypes={COMMITMENT_MEDIA_TYPES}
            allowedLabel={COMMITMENT_MEDIA_LABEL}
          />
        </FormSection>

        <FormSection title="Follow-up">
          <Field label="Status" required error={errors.status} warning={warnings.status}>
            <select className="form-select" value={form.status} onChange={e => set('status', e.target.value as CommitmentInput['status'])}>
              {COMMITMENT_STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Last follow-up" error={errors.lastFollowUp}>
            <input className="form-input" type="date" max={todayIso()} value={form.lastFollowUp} onChange={e => set('lastFollowUp', e.target.value)} />
          </Field>
          <Field label="Next follow-up" error={errors.nextFollowUp}>
            <input className="form-input" type="date" min={form.lastFollowUp || undefined} value={form.nextFollowUp} onChange={e => set('nextFollowUp', e.target.value)} />
          </Field>
          <Field label="Progress note" full error={errors.progressNote}>
            <textarea className="form-textarea" rows={2} value={form.progressNote} onChange={e => set('progressNote', e.target.value)} />
          </Field>
          <Field label="Public update" full error={errors.publicUpdate} hint="Shown on the public project page once this commitment is published">
            <input className="form-input" value={form.publicUpdate} onChange={e => set('publicUpdate', e.target.value)} />
          </Field>
        </FormSection>

        <FormSection title="Closure evidence">
          {closureMissing && (
            <div className="alert alert-warn form-full" style={{ marginBottom: 12 }}>
              <ShieldAlert size={15} /> A commitment can only be marked Completed with closure evidence — add a reference or upload the document.
            </div>
          )}
          <Field label="Closure evidence reference" required={closing} full error={errors.closureEvidence}>
            <input className="form-input" value={form.closureEvidence} onChange={e => set('closureEvidence', e.target.value)} placeholder="e.g. Official circular ref. KDSG/EDU/2024/112" />
          </Field>
          <EvidenceUpload value={form.evidenceFiles ?? []} onChange={files => set('evidenceFiles', files)} onBusyChange={setUploading}
            label="Closure documents" hint="Circulars, letters or photos that prove the commitment was met" />
        </FormSection>

        <FormFooter onCancel={onClose} saving={saving} disabled={uploading} formError={formError} submitLabel={isEdit ? 'Save follow-up' : 'Record commitment'} />
      </form>
    </Modal>
  );
}
