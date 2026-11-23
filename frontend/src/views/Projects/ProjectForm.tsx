import { useState } from 'react';
import { Modal } from '../../components/ui/Modal';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import type { Project, Sector, ProjectType, ProjectStatus } from '../../types';

const SECTORS: Sector[] = ['Education', 'Health', 'Environment', 'Social Protection'];
const TYPES: ProjectType[] = ['Capital Project', 'Donor-Funded Project', 'Community-Supported Project'];
const STATUSES: ProjectStatus[] = ['Not Started', 'Ongoing', 'Delayed', 'Completed', 'Abandoned', 'Stalled'];
const LGAS = ['Chikun', 'Igabi', 'Kaduna North', 'Kaduna South', 'Kajuru', 'Kachia', 'Zaria'];

interface Props {
  project?: Project;
  onClose: () => void;
}

function newId(projects: Project[]) {
  const existing = new Set(projects.map(p => p.id));
  let n = projects.length + 1;
  let id = `GDI-${String(n).padStart(4, '0')}`;
  while (existing.has(id)) { n++; id = `GDI-${String(n).padStart(4, '0')}`; }
  return id;
}

export function ProjectForm({ project, onClose }: Props) {
  const { state, dispatch } = useDataStore();
  const { user } = useAuth();
  const isEdit = !!project;

  const [form, setForm] = useState<Partial<Project>>(project ?? {
    publicationStatus: 'Draft', currentStatus: 'Not Started',
    sector: 'Education', projectType: 'Capital Project',
    estimatedCost: 0, amountReleased: 0, amountSpent: 0, progressPercent: 0,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (k: keyof Project, v: unknown) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name?.trim()) e.name = 'Project name is required';
    if (!form.id?.trim() && !isEdit) e.id = 'Project ID is required';
    if (!isEdit && state.projects.some(p => p.id === form.id)) e.id = 'This Project ID already exists';
    if (!form.lga) e.lga = 'LGA is required';
    if (!form.startDate) e.startDate = 'Start date is required';
    if (!form.expectedEndDate) e.expectedEndDate = 'End date is required';
    if ((form.progressPercent ?? 0) < 0 || (form.progressPercent ?? 0) > 100) e.progressPercent = 'Must be 0–100';
    if ((form.estimatedCost ?? 0) < 0) e.estimatedCost = 'Cannot be negative';
    if ((form.amountReleased ?? 0) < 0) e.amountReleased = 'Cannot be negative';
    if ((form.amountSpent ?? 0) < 0) e.amountSpent = 'Cannot be negative';
    return e;
  };

  const handleSubmit = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    const now = new Date().toISOString();
    if (isEdit) {
      dispatch({ type: 'UPDATE_PROJECT', id: project!.id, patch: { ...form, updatedAt: now } as Partial<Project>, audit: { createdBy: user!.name, updatedAt: now, createdAt: now } });
    } else {
      const id = form.id || newId(state.projects);
      dispatch({ type: 'CREATE_PROJECT', payload: { ...form, id, createdBy: user!.name, createdAt: now, updatedAt: now } as Project, audit: { createdBy: user!.name, createdAt: now } });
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
    <Modal title={isEdit ? 'Edit Project' : 'Register New Project'} onClose={onClose} wide>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 16px' }}>
        {!isEdit && (
          <F label="Project ID" name="id" required error={errors.id}>
            <input className="form-input" value={form.id ?? ''} onChange={e => set('id', e.target.value)} placeholder="e.g. GDI-EDU-009" />
          </F>
        )}
        <F label="Project Name" name="name" required error={errors.name}>
          <input className="form-input" value={form.name ?? ''} onChange={e => set('name', e.target.value)} style={{ gridColumn: isEdit ? undefined : 'span 1' }} />
        </F>
        <F label="Short Description" name="shortDescription">
          <input className="form-input" value={form.shortDescription ?? ''} onChange={e => set('shortDescription', e.target.value)} />
        </F>
        <F label="Sector" name="sector" required>
          <select className="form-input" value={form.sector} onChange={e => set('sector', e.target.value as Sector)}>
            {SECTORS.map(s => <option key={s}>{s}</option>)}
          </select>
        </F>
        <F label="Project Type" name="projectType" required>
          <select className="form-input" value={form.projectType} onChange={e => set('projectType', e.target.value as ProjectType)}>
            {TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
        </F>
        <F label="Lead Institution" name="leadInstitution">
          <input className="form-input" value={form.leadInstitution ?? ''} onChange={e => set('leadInstitution', e.target.value)} />
        </F>
        <F label="Funder" name="funder">
          <input className="form-input" value={form.funder ?? ''} onChange={e => set('funder', e.target.value)} />
        </F>
        <F label="LGA" name="lga" required error={errors.lga}>
          <select className="form-input" value={form.lga ?? ''} onChange={e => set('lga', e.target.value)}>
            <option value="">Select LGA</option>
            {LGAS.map(l => <option key={l}>{l}</option>)}
          </select>
        </F>
        <F label="Ward" name="ward">
          <input className="form-input" value={form.ward ?? ''} onChange={e => set('ward', e.target.value)} />
        </F>
        <F label="Estimated Cost (₦)" name="estimatedCost" error={errors.estimatedCost}>
          <input className="form-input" type="number" min={0} value={form.estimatedCost ?? 0} onChange={e => set('estimatedCost', Number(e.target.value))} />
        </F>
        <F label="Amount Released (₦)" name="amountReleased" error={errors.amountReleased}>
          <input className="form-input" type="number" min={0} value={form.amountReleased ?? 0} onChange={e => set('amountReleased', Number(e.target.value))} />
        </F>
        <F label="Amount Spent (₦)" name="amountSpent" error={errors.amountSpent}>
          <input className="form-input" type="number" min={0} value={form.amountSpent ?? 0} onChange={e => set('amountSpent', Number(e.target.value))} />
        </F>
        <F label="Start Date" name="startDate" required error={errors.startDate}>
          <input className="form-input" type="date" value={form.startDate ?? ''} onChange={e => set('startDate', e.target.value)} />
        </F>
        <F label="Expected End Date" name="expectedEndDate" required error={errors.expectedEndDate}>
          <input className="form-input" type="date" value={form.expectedEndDate ?? ''} onChange={e => set('expectedEndDate', e.target.value)} />
        </F>
        <F label="Current Status" name="currentStatus">
          <select className="form-input" value={form.currentStatus} onChange={e => set('currentStatus', e.target.value as ProjectStatus)}>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </F>
        <F label="Progress (%)" name="progressPercent" error={errors.progressPercent}>
          <input className="form-input" type="number" min={0} max={100} value={form.progressPercent ?? 0} onChange={e => set('progressPercent', Number(e.target.value))} />
        </F>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Primary Beneficiaries" name="primaryBeneficiaries">
            <input className="form-input" value={form.primaryBeneficiaries ?? ''} onChange={e => set('primaryBeneficiaries', e.target.value)} />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Public Contact" name="publicContact">
            <input className="form-input" value={form.publicContact ?? ''} onChange={e => set('publicContact', e.target.value)} />
          </F>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <F label="Source Reference" name="sourceReference">
            <input className="form-input" value={form.sourceReference ?? ''} onChange={e => set('sourceReference', e.target.value)} placeholder="Budget line, PPA, tender reference, etc." />
          </F>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border-subtle)' }}>
        <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>{isEdit ? 'Save Changes' : 'Register Project'}</button>
      </div>
    </Modal>
  );
}
