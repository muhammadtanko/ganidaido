import { Modal } from '../../components/ui/Modal';
import { Field, FormGrid, FormSection, FormFooter, NumberInput } from '../../components/ui/FormField';
import { EvidenceUpload } from '../../components/ui/EvidenceUpload';
import { ReopenNotice } from '../../components/ui/ReopenNotice';
import { useToast } from '../../components/ui/Toast';
import { useDataStore } from '../../store/DataStore';
import { useRecordForm } from '../../hooks/useRecordForm';
import { validateProject } from '../../validation';
import { fmt } from '../../components/ui/Currency';
import { SECTORS, PROJECT_TYPES, PROJECT_STATUSES } from '../../types';
import type { Project, ProjectInput, EvidenceFile, Sector } from '../../types';

const SECTOR_CODE: Record<Sector, string> = { Education: 'EDU', Health: 'HLT', Environment: 'ENV', 'Social Protection': 'SP' };

/** Preview only — the server assigns the real ID on save. */
function previewId(sector: Sector, projects: Project[]) {
  const prefix = `GDI-${SECTOR_CODE[sector]}-`;
  const max = Math.max(0, ...projects.filter(p => p.id.startsWith(prefix)).map(p => parseInt(p.id.slice(prefix.length), 10) || 0));
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

const BLANK: ProjectInput = {
  name: '', shortDescription: '', sector: 'Education', projectType: 'Capital Project',
  leadInstitution: '', funder: '', lga: '', ward: '',
  estimatedCost: 0, amountReleased: 0, amountSpent: 0,
  startDate: '', expectedEndDate: '', currentStatus: 'Not Started', progressPercent: 0,
  primaryBeneficiaries: '', publicContact: '', sourceReference: '',
  contractorCompany: '', contractorName: '', contractorPhone: '', contractorEmail: '',
  leadContactName: '', leadContactEmail: '', leadContactPhone: '',
  boqFiles: [],
};

function toInput(p: Project): ProjectInput {
  const { id: _id, createdBy: _cb, createdAt: _ca, updatedBy: _ub, updatedAt: _ua, publicationStatus: _ps, ...rest } = p;
  return { ...rest, boqFiles: rest.boqFiles ?? [] };
}

export function ProjectForm({ project, onClose, onSaved }: { project?: Project; onClose: () => void; onSaved?: (p: Project) => void }) {
  const { state, actions } = useDataStore();
  const toast = useToast();
  const isEdit = !!project;
  const { form, set, errors, warnings, saving, formError, submit } = useRecordForm<ProjectInput>(
    project ? toInput(project) : BLANK,
    v => validateProject(v, { lgas: state.lgas }),
  );

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let saved: Project | undefined;
    const ok = await submit(async v => {
      saved = isEdit ? await actions.updateProject(project!.id, v) : await actions.createProject(v);
    });
    if (ok && saved) {
      toast(isEdit ? `Saved ${saved.id}` : `Registered ${saved.id} as a draft`);
      onSaved?.(saved);
      onClose();
    }
  };

  return (
    <Modal title={isEdit ? `Edit ${project!.id}` : 'Register new project'} onClose={onClose} wide>
      <form onSubmit={onSubmit} noValidate>
        {isEdit && <ReopenNotice status={project!.publicationStatus} />}

        <FormSection title="About the project">
          <Field label="Project ID" hint={isEdit ? 'Project IDs never change once assigned' : 'Assigned automatically from the sector when you save'}>
            <input className="form-input" value={isEdit ? project!.id : `${previewId(form.sector, state.projects)} (expected)`} readOnly disabled />
          </Field>
          <Field label="Project name" required error={errors.name} hint="5–150 characters, plain language — this is the public title">
            <input className="form-input" value={form.name} onChange={e => set('name', e.target.value)} maxLength={150} />
          </Field>
          <Field label="Short description" full error={errors.shortDescription}>
            <textarea className="form-textarea" rows={2} value={form.shortDescription} onChange={e => set('shortDescription', e.target.value)} maxLength={300} />
          </Field>
          <Field label="Sector" required error={errors.sector}>
            <select className="form-select" value={form.sector} onChange={e => set('sector', e.target.value as Sector)}>
              {SECTORS.map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Project type / funding" required error={errors.projectType}>
            <select className="form-select" value={form.projectType} onChange={e => set('projectType', e.target.value as ProjectInput['projectType'])}>
              {PROJECT_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Lead institution" required error={errors.leadInstitution}>
            <input className="form-input" value={form.leadInstitution} onChange={e => set('leadInstitution', e.target.value)} />
          </Field>
          <Field label="Funding institution" required error={errors.funder}>
            <input className="form-input" value={form.funder} onChange={e => set('funder', e.target.value)} placeholder="e.g. Kaduna State Government" />
          </Field>
          <Field label="LGA / level" required error={errors.lga}>
            <select className="form-select" value={form.lga} onChange={e => set('lga', e.target.value)}>
              <option value="">Choose…</option>
              {state.lgas.map(l => <option key={l}>{l}</option>)}
            </select>
          </Field>
          <Field label="Ward / location" error={errors.ward}>
            <input className="form-input" value={form.ward} onChange={e => set('ward', e.target.value)} />
          </Field>
        </FormSection>

        <FormSection title="Budget and progress">
          <Field label="Estimated cost (₦)" error={errors.estimatedCost} hint={form.estimatedCost ? fmt(form.estimatedCost) : undefined}>
            <NumberInput value={form.estimatedCost} onChange={v => set('estimatedCost', v)} />
          </Field>
          <Field label="Amount released (₦)" error={errors.amountReleased} warning={warnings.amountReleased} hint={form.amountReleased ? fmt(form.amountReleased) : undefined}>
            <NumberInput value={form.amountReleased} onChange={v => set('amountReleased', v)} />
          </Field>
          <Field label="Amount spent (₦)" error={errors.amountSpent} warning={warnings.amountSpent} hint={form.amountSpent ? fmt(form.amountSpent) : undefined}>
            <NumberInput value={form.amountSpent} onChange={v => set('amountSpent', v)} />
          </Field>
          <Field label="Progress (%)" error={errors.progressPercent} warning={warnings.progressPercent}>
            <NumberInput value={form.progressPercent} onChange={v => set('progressPercent', v)} max={100} />
          </Field>
          <Field label="Start date" required error={errors.startDate}>
            <input className="form-input" type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)} />
          </Field>
          <Field label="Expected end date" required error={errors.expectedEndDate}>
            <input className="form-input" type="date" value={form.expectedEndDate} min={form.startDate || undefined} onChange={e => set('expectedEndDate', e.target.value)} />
          </Field>
          <Field label="Current status" required error={errors.currentStatus}>
            <select className="form-select" value={form.currentStatus} onChange={e => set('currentStatus', e.target.value as ProjectInput['currentStatus'])}>
              {PROJECT_STATUSES.map(s => <option key={s}>{s}</option>)}
            </select>
          </Field>
          {isEdit && (
            <div className="form-group form-full form-helper" style={{ marginTop: -8 }}>
              Figures and status are also updated automatically when a monthly update is approved.
            </div>
          )}
        </FormSection>

        <FormGrid>
          <Field label="Primary beneficiaries" full error={errors.primaryBeneficiaries}>
            <input className="form-input" value={form.primaryBeneficiaries} onChange={e => set('primaryBeneficiaries', e.target.value)} placeholder="Groups and numbers — never names of individuals" />
          </Field>
          <Field label="Public contact / focal point" error={errors.publicContact}>
            <input className="form-input" value={form.publicContact} onChange={e => set('publicContact', e.target.value)} placeholder="Office or role, shown publicly" />
          </Field>
          <Field label="Source / document reference" error={errors.sourceReference}>
            <input className="form-input" value={form.sourceReference} onChange={e => set('sourceReference', e.target.value)} placeholder="Budget line, tender or PPA reference" />
          </Field>
        </FormGrid>

        <FormSection title="Contractor details">
          <Field label="Company / firm name" error={errors.contractorCompany}>
            <input className="form-input" value={form.contractorCompany ?? ''} onChange={e => set('contractorCompany', e.target.value)} placeholder="Registered company name" />
          </Field>
          <Field label="Contact person name" error={errors.contractorName}>
            <input className="form-input" value={form.contractorName ?? ''} onChange={e => set('contractorName', e.target.value)} placeholder="Full name" />
          </Field>
          <Field label="Phone number" error={errors.contractorPhone}>
            <input className="form-input" type="tel" value={form.contractorPhone ?? ''} onChange={e => set('contractorPhone', e.target.value)} placeholder="+234 800 000 0000" />
          </Field>
          <Field label="Email address" error={errors.contractorEmail}>
            <input className="form-input" type="email" value={form.contractorEmail ?? ''} onChange={e => set('contractorEmail', e.target.value)} placeholder="contractor@example.com" />
          </Field>
        </FormSection>

        <FormSection title="Lead institution contact person">
          <Field label="Name" error={errors.leadContactName}>
            <input className="form-input" value={form.leadContactName ?? ''} onChange={e => set('leadContactName', e.target.value)} placeholder="Full name of the project focal person" />
          </Field>
          <Field label="Email address" error={errors.leadContactEmail}>
            <input className="form-input" type="email" value={form.leadContactEmail ?? ''} onChange={e => set('leadContactEmail', e.target.value)} placeholder="contact@institution.gov.ng" />
          </Field>
          <Field label="Phone number" error={errors.leadContactPhone}>
            <input className="form-input" type="tel" value={form.leadContactPhone ?? ''} onChange={e => set('leadContactPhone', e.target.value)} placeholder="+234 800 000 0000" />
          </Field>
        </FormSection>

        <FormSection title="Bill of Quantities">
          <EvidenceUpload
            value={form.boqFiles ?? []}
            onChange={(files: EvidenceFile[]) => set('boqFiles', files)}
            label="BoQ document(s)"
            hint="Upload the approved Bill of Quantities — PDF or Word documents preferred"
          />
        </FormSection>

        <FormFooter onCancel={onClose} saving={saving} formError={formError} submitLabel={isEdit ? 'Save changes' : 'Register project'} />
      </form>
    </Modal>
  );
}
