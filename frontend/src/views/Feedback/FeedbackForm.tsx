import { useState } from 'react';
import { Lock, Info } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Field, FormSection, FormFooter } from '../../components/ui/FormField';
import { EvidenceUpload } from '../../components/ui/EvidenceUpload';
import { ReopenNotice } from '../../components/ui/ReopenNotice';
import { useToast } from '../../components/ui/Toast';
import { useDataStore } from '../../store/DataStore';
import { useRecordForm } from '../../hooks/useRecordForm';
import { validateFeedback } from '../../validation';
import { todayIso } from '../../utils/format';
import { FEEDBACK_CATEGORIES, FEEDBACK_PRIORITIES, CASE_STATUSES } from '../../types';
import type { Feedback, FeedbackInput } from '../../types';

function toInput(f: Feedback): FeedbackInput {
  const { id: _i, isSafeguarding: _s, dateClosed: _d, createdBy: _cb, createdAt: _ca, updatedBy: _ub, updatedAt: _ua, publicationStatus: _p, ...rest } = f;
  return { ...rest, evidenceFiles: rest.evidenceFiles ?? [] };
}

interface Props {
  projectId?: string;
  feedback?: Feedback;
  onClose: () => void;
  /** Used by the safeguarding register, which saves through its own handler. */
  onSave?: (id: string, patch: FeedbackInput) => Promise<Feedback>;
}

export function FeedbackForm({ projectId, feedback, onClose, onSave }: Props) {
  const { state, actions } = useDataStore();
  const toast = useToast();
  const isEdit = !!feedback;
  const lockedSafeguarding = !!feedback?.isSafeguarding;
  const [uploading, setUploading] = useState(false);

  const { form, set, setForm, errors, warnings, saving, formError, submit } = useRecordForm<FeedbackInput>(
    feedback ? toInput(feedback) : {
      projectId: projectId ?? '', dateReceived: todayIso(),
      lga: state.projects.find(p => p.id === projectId)?.lga ?? '',
      community: '', sourceGroup: '', category: 'Information Request', summary: '', priority: 'Medium',
      consentToUseAnonymously: false, assignedTo: '', actionTaken: '', caseStatus: 'Open', publicResponse: '', evidenceFiles: [],
    },
    validateFeedback,
  );

  const isSafeguarding = form.category === 'Safeguarding Concern';

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let saved: Feedback | undefined;
    const ok = await submit(async v => {
      const payload = isSafeguarding ? { ...v, publicResponse: '' } : v;
      if (isEdit) saved = onSave ? await onSave(feedback!.id, payload) : await actions.updateFeedback(feedback!.id, payload);
      else saved = await actions.createFeedback(payload);
    });
    if (ok && saved) {
      if (saved.isSafeguarding && !lockedSafeguarding) toast(`${saved.id} logged as a restricted safeguarding referral. Only Administrators can see it from now on.`);
      else toast(isEdit ? `Updated case ${saved.id}` : `Logged ${saved.id}`);
      onClose();
    }
  };

  return (
    <Modal title={isEdit ? `${lockedSafeguarding ? 'Safeguarding case' : 'Feedback case'} ${feedback!.id}` : 'Log community feedback'} onClose={onClose} wide>
      <form onSubmit={onSubmit} noValidate>
        {isEdit && !lockedSafeguarding && <ReopenNotice status={feedback!.publicationStatus} />}
        {isSafeguarding ? (
          <div className="alert alert-error" style={{ marginBottom: 16 }}>
            <Lock size={15} />
            <span><strong>Safeguarding concern.</strong> This record goes to the restricted pathway: only Administrators can see it, it is never published, and it cannot be moved back to another category. Record only what is needed to make the referral — no names of children, survivors or complainants.</span>
          </div>
        ) : (
          <div className="alert alert-info" style={{ marginBottom: 16 }}>
            <Info size={15} />
            <span>Consent to use feedback anonymously is <strong>No</strong> unless the person agrees. Even with consent, names and identities are never shown publicly.</span>
          </div>
        )}

        <FormSection title="Where it came from">
          <Field label="Project" required error={errors.projectId}>
            <select className="form-select" value={form.projectId}
              onChange={e => {
                const pid = e.target.value;
                const lga = state.projects.find(p => p.id === pid)?.lga;
                setForm(f => ({ ...f, projectId: pid, lga: f.lga || lga || '' }));
              }}>
              <option value="">Choose a project…</option>
              {state.projects.map(p => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
            </select>
          </Field>
          <Field label="Date received" required error={errors.dateReceived}>
            <input className="form-input" type="date" max={todayIso()} value={form.dateReceived} onChange={e => set('dateReceived', e.target.value)} />
          </Field>
          <Field label="LGA" required error={errors.lga}>
            <select className="form-select" value={form.lga} onChange={e => set('lga', e.target.value)}>
              <option value="">Choose…</option>
              {state.lgas.map(l => <option key={l}>{l}</option>)}
            </select>
          </Field>
          <Field label="Community" required error={errors.community}>
            <input className="form-input" value={form.community} onChange={e => set('community', e.target.value)} />
          </Field>
          <Field label="Source group" error={errors.sourceGroup} hint="A group, not a person — e.g. women's group, PTA, youth">
            <input className="form-input" value={form.sourceGroup} onChange={e => set('sourceGroup', e.target.value)} />
          </Field>
          <Field label="Category" required error={errors.category}>
            <select className="form-select" value={form.category} disabled={lockedSafeguarding} onChange={e => set('category', e.target.value as FeedbackInput['category'])}>
              {FEEDBACK_CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Priority" required error={errors.priority} warning={warnings.priority}>
            <select className="form-select" value={form.priority} onChange={e => set('priority', e.target.value as FeedbackInput['priority'])}>
              {FEEDBACK_PRIORITIES.map(p => <option key={p}>{p}</option>)}
            </select>
          </Field>
          <div className="form-group checkbox-row" style={{ alignSelf: 'end' }}>
            <label>
              <input type="checkbox" checked={form.consentToUseAnonymously} onChange={e => set('consentToUseAnonymously', e.target.checked)} />
              Consent given to use this feedback anonymously
            </label>
          </div>
          <Field label="Summary" required full error={errors.summary}>
            <textarea className="form-textarea" rows={3} value={form.summary} onChange={e => set('summary', e.target.value)} />
          </Field>
        </FormSection>

        <FormSection title="Case handling">
          <Field label="Case status" required error={errors.caseStatus}>
            <select className="form-select" value={form.caseStatus} onChange={e => set('caseStatus', e.target.value as FeedbackInput['caseStatus'])}>
              {CASE_STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label={form.caseStatus === 'Referred' ? 'Referred to' : 'Assigned to'} required={form.caseStatus === 'Referred'} error={errors.assignedTo}>
            <input className="form-input" value={form.assignedTo} onChange={e => set('assignedTo', e.target.value)} placeholder="Person or office" />
          </Field>
          <Field label="Action / referral taken" required={form.caseStatus === 'Closed'} full error={errors.actionTaken}>
            <textarea className="form-textarea" rows={2} value={form.actionTaken} onChange={e => set('actionTaken', e.target.value)} />
          </Field>
          {!isSafeguarding && (
            <Field label="Public response" full error={errors.publicResponse} hint="Appears on the public project page only after this case is approved and published">
              <textarea className="form-textarea" rows={2} value={form.publicResponse} onChange={e => set('publicResponse', e.target.value)} />
            </Field>
          )}
          <EvidenceUpload value={form.evidenceFiles ?? []} onChange={files => set('evidenceFiles', files)} onBusyChange={setUploading} label="Attachments (optional)" />
        </FormSection>

        <FormFooter onCancel={onClose} saving={saving} disabled={uploading} formError={formError}
          submitLabel={isEdit ? 'Save case' : isSafeguarding ? 'Log restricted referral' : 'Log feedback'} />
      </form>
    </Modal>
  );
}
