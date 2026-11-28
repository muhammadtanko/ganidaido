import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { Field, FormGrid, FormSection, FormFooter, NumberInput } from '../../components/ui/FormField';
import { EvidenceUpload } from '../../components/ui/EvidenceUpload';
import { ReopenNotice } from '../../components/ui/ReopenNotice';
import { useToast } from '../../components/ui/Toast';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import { useRecordForm } from '../../hooks/useRecordForm';
import { validateUpdate } from '../../validation';
import { fmt } from '../../components/ui/Currency';
import { thisMonthIso } from '../../utils/format';
import { PROJECT_STATUSES } from '../../types';
import type { MonthlyUpdate, UpdateInput } from '../../types';

function toInput(u: MonthlyUpdate): UpdateInput {
  const { id: _i, submittedAt: _s, isVerified: _v, version: _ver, createdBy: _cb, createdAt: _ca, updatedBy: _ub, updatedAt: _ua, publicationStatus: _p, ...rest } = u;
  return { ...rest, evidenceFiles: rest.evidenceFiles ?? [] };
}

export function UpdateForm({ projectId, update, onClose }: { projectId?: string; update?: MonthlyUpdate; onClose: () => void }) {
  const { state, actions } = useDataStore();
  const { user } = useAuth();
  const toast = useToast();
  const isEdit = !!update;
  const [uploading, setUploading] = useState(false);

  const blank: UpdateInput = {
    projectId: projectId ?? '', reportingMonth: thisMonthIso(), officer: user?.name ?? '',
    activitiesCompleted: '', mainResult: '', currentStatus: 'Ongoing', progressPercent: 0,
    amountReleasedToDate: 0, amountSpentToDate: 0, peopleReached: 0, womenGirlsReached: 0, pwdReached: 0,
    mainChallenge: '', nextAction: '', evidenceReference: '', evidenceFiles: [],
  };

  const { form, set, setForm, errors, warnings, saving, formError, submit } = useRecordForm<UpdateInput>(
    update ? toInput(update) : prefill(blank, projectId),
    v => validateUpdate(v, { existing: state.updates, editingId: update?.id }),
  );

  /** Start from the project's last reported figures, since they are cumulative. */
  function prefill(base: UpdateInput, pid?: string): UpdateInput {
    if (!pid) return base;
    const last = state.updates.filter(u => u.projectId === pid).sort((a, b) => b.reportingMonth.localeCompare(a.reportingMonth))[0];
    const project = state.projects.find(p => p.id === pid);
    return {
      ...base, projectId: pid,
      currentStatus: last?.currentStatus ?? project?.currentStatus ?? base.currentStatus,
      progressPercent: last?.progressPercent ?? project?.progressPercent ?? 0,
      amountReleasedToDate: last?.amountReleasedToDate ?? project?.amountReleased ?? 0,
      amountSpentToDate: last?.amountSpentToDate ?? project?.amountSpent ?? 0,
    };
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let saved: MonthlyUpdate | undefined;
    const ok = await submit(async v => { saved = isEdit ? await actions.updateUpdate(update!.id, v) : await actions.createUpdate(v); });
    if (ok && saved) {
      toast(isEdit ? `Resubmitted ${saved.id} (version ${saved.version})` : `Saved ${saved.id} as a draft — submit it for review when ready`);
      onClose();
    }
  };

  return (
    <Modal title={isEdit ? `Resubmit ${update!.id}` : 'Submit monthly update'} onClose={onClose} wide>
      <form onSubmit={onSubmit} noValidate>
        {isEdit && <ReopenNotice status={update!.publicationStatus} />}
        {isEdit && (
          <div className="alert alert-info" style={{ marginBottom: 16 }}>
            Saving creates version {(update!.version ?? 1) + 1}. Earlier values stay in the audit log, and the update is marked self-reported until verified again.
          </div>
        )}
        <FormSection title="Which project and month">
          <Field label="Project" required error={errors.projectId}>
            <select className="form-select" value={form.projectId} disabled={isEdit}
              onChange={e => setForm(f => prefill({ ...f, projectId: e.target.value }, e.target.value))}>
              <option value="">Choose a project…</option>
              {state.projects.map(p => <option key={p.id} value={p.id}>{p.id} — {p.name}</option>)}
            </select>
          </Field>
          <Field label="Reporting month" required error={errors.reportingMonth} hint="One update per project per month">
            <input className="form-input" type="month" value={form.reportingMonth} max={thisMonthIso()} disabled={isEdit} onChange={e => set('reportingMonth', e.target.value)} />
          </Field>
          <Field label="Reporting officer" required error={errors.officer}>
            <input className="form-input" value={form.officer} onChange={e => set('officer', e.target.value)} />
          </Field>
          <Field label="Current status" required error={errors.currentStatus}>
            <select className="form-select" value={form.currentStatus} onChange={e => set('currentStatus', e.target.value as UpdateInput['currentStatus'])}>
              {PROJECT_STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
        </FormSection>

        <FormSection title="What happened this month">
          <Field label="Activities completed" required full error={errors.activitiesCompleted}>
            <textarea className="form-textarea" rows={3} value={form.activitiesCompleted} onChange={e => set('activitiesCompleted', e.target.value)} />
          </Field>
          <Field label="Main result / output" full error={errors.mainResult}>
            <textarea className="form-textarea" rows={2} value={form.mainResult} onChange={e => set('mainResult', e.target.value)} />
          </Field>
          <Field label="Main challenge" full error={errors.mainChallenge}>
            <textarea className="form-textarea" rows={2} value={form.mainChallenge} onChange={e => set('mainChallenge', e.target.value)} />
          </Field>
          <Field label="Next action" full error={errors.nextAction}>
            <input className="form-input" value={form.nextAction} onChange={e => set('nextAction', e.target.value)} />
          </Field>
        </FormSection>

        <FormSection title="Progress and money (cumulative, to date)">
          <Field label="Progress (%)" required error={errors.progressPercent} warning={warnings.progressPercent}>
            <NumberInput value={form.progressPercent} onChange={v => set('progressPercent', v)} max={100} />
          </Field>
          <Field label="Amount released to date (₦)" error={errors.amountReleasedToDate} hint={form.amountReleasedToDate ? fmt(form.amountReleasedToDate) : undefined}>
            <NumberInput value={form.amountReleasedToDate} onChange={v => set('amountReleasedToDate', v)} />
          </Field>
          <Field label="Amount spent to date (₦)" error={errors.amountSpentToDate} warning={warnings.amountSpentToDate} hint={form.amountSpentToDate ? fmt(form.amountSpentToDate) : undefined}>
            <NumberInput value={form.amountSpentToDate} onChange={v => set('amountSpentToDate', v)} />
          </Field>
        </FormSection>

        <FormSection title="People reached">
          <Field label="Total people reached" error={errors.peopleReached}>
            <NumberInput value={form.peopleReached} onChange={v => set('peopleReached', v)} />
          </Field>
          <Field label="Women & girls reached" error={errors.womenGirlsReached}>
            <NumberInput value={form.womenGirlsReached} onChange={v => set('womenGirlsReached', v)} />
          </Field>
          <Field label="Persons with disabilities reached" error={errors.pwdReached}>
            <NumberInput value={form.pwdReached} onChange={v => set('pwdReached', v)} />
          </Field>
        </FormSection>

        <FormGrid>
          <Field label="Evidence reference / link" full error={errors.evidenceReference}>
            <input className="form-input" value={form.evidenceReference} onChange={e => set('evidenceReference', e.target.value)} placeholder="e.g. Site photos Oct 2024, document reference" />
          </Field>
          <EvidenceUpload value={form.evidenceFiles ?? []} onChange={files => set('evidenceFiles', files)} onBusyChange={setUploading}
            label="Supporting photos or documents" hint="Evidence speeds up field verification" />
        </FormGrid>

        <FormFooter onCancel={onClose} saving={saving} disabled={uploading} formError={formError} submitLabel={isEdit ? 'Resubmit update' : 'Save update'} />
      </form>
    </Modal>
  );
}
