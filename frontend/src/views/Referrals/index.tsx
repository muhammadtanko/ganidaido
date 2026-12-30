import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Plus, RefreshCw, BarChart3 } from 'lucide-react';
import { api, errorMessage } from '../../services';
import { useAuth } from '../../context/AuthContext';
import { useDataStore } from '../../store/DataStore';
import { Modal } from '../../components/ui/Modal';
import { FormFooter, FormGrid } from '../../components/ui/FormField';
import { validateReferral, validateReferralCase } from '../../validation';
import { formatDate } from '../../utils/format';
import {
  AGE_GROUPS, CONSENT_STATUSES, GBV_CATEGORIES, IMMEDIATE_ACTIONS, LEGAL_PATHWAYS, REFERRAL_CASE_STATUSES, EDITABLE_CASE_STATUSES, REFERRAL_STATUSES,
  REPORTING_CHANNELS, SERVICE_PATHWAYS, URGENCIES, type Referral, type ReferralCase,
} from '../../types';
import { caseDefaults, referralDefaults, useReferralForm } from './forms';
import { Input, Select, CheckList } from './fields';
import { CourtMilestones } from './CourtMilestones';
import { ClosureReviews } from './ClosureReviews';

function CaseModal({ record, onClose, onSaved }: { record?: ReferralCase; onClose: () => void; onSaved: (c: ReferralCase) => void }) {
  const { user } = useAuth();
  const { state } = useDataStore();
  const { form, set, errors, saving, failure, submit } = useReferralForm(
    caseDefaults(record, user?.id ?? ''),
    v => validateReferralCase(v, { lgas: state.lgas }),
    async v => onSaved(record ? await api.referrals.updateCase(record.id, v) : await api.referrals.createCase(v)),
  );
  return (
    <Modal title={record ? `Edit ${record.id}` : 'New case'} onClose={onClose} wide>
      <form noValidate onSubmit={e => { e.preventDefault(); submit(); }}>
        <FormGrid>
          <Input label="Report date" type="date" value={form.reportDate} onChange={set('reportDate')} error={errors.reportDate} />
          <Select label="Reporting channel" value={form.channel} options={REPORTING_CHANNELS} onChange={set('channel')} error={errors.channel} />
          <Select label="LGA (only if safe)" value={form.lga} options={state.lgas} blank="Not recorded" onChange={set('lga')} error={errors.lga} />
          <Select label="Case category (broad)" value={form.category} options={GBV_CATEGORIES} onChange={set('category')} error={errors.category} />
          <Select label="Age group" value={form.ageGroup} options={AGE_GROUPS} onChange={set('ageGroup')} error={errors.ageGroup} />
          <Input label="Age of survivor (leave blank if unknown)" type="number" value={form.age} onChange={set('age')} error={errors.age} />
          <Select label="Urgency" value={form.urgency} options={URGENCIES} onChange={set('urgency')} error={errors.urgency} />
          <Select label="Consent or assent" value={form.consent} options={CONSENT_STATUSES} onChange={set('consent')} error={errors.consent} />
          <Input label="Assigned officer code" value={form.officerCode} onChange={set('officerCode')} error={errors.officerCode} maxLength={20} />
          <Select label="Immediate action" value={form.immediateAction} options={IMMEDIATE_ACTIONS} onChange={set('immediateAction')} error={errors.immediateAction} />
          <Select label="Case status" value={form.caseStatus} options={record?.caseStatus === 'Reopened' ? [...EDITABLE_CASE_STATUSES, 'Reopened'] : EDITABLE_CASE_STATUSES} onChange={set('caseStatus')} error={errors.caseStatus} />
          <Input label="Next review date" type="date" value={form.nextReviewDate} onChange={set('nextReviewDate')} error={errors.nextReviewDate} />
        </FormGrid>
        <FormFooter onCancel={onClose} submitLabel={record ? 'Save case' : 'Create case'} saving={saving} formError={failure} />
      </form>
    </Modal>
  );
}

function ReferralModal({ caseId, record, onClose, onSaved }: { caseId: string; record?: Referral; onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const { form, set, errors, saving, failure, submit } = useReferralForm(
    referralDefaults(record, caseId, user?.id ?? ''),
    validateReferral,
    async v => {
      if (record) await api.referrals.update(record.id, v); else await api.referrals.create(v);
      onSaved();
    },
  );
  return (
    <Modal title={record ? `Update ${record.id}` : `New referral · ${caseId}`} onClose={onClose} wide>
      <form noValidate onSubmit={e => { e.preventDefault(); submit(); }}>
        <FormGrid>
          <Input label="Referral date" type="date" value={form.referralDate} onChange={set('referralDate')} error={errors.referralDate} />
          <CheckList label="Service pathway (choose all that apply)" values={form.pathways} options={SERVICE_PATHWAYS} onChange={set('pathways')} error={errors.pathways} />
          <Input label="Service point code" value={form.servicePointCode} onChange={set('servicePointCode')} error={errors.servicePointCode} placeholder="e.g. SARC-01" maxLength={20} />
          <Select label="Permission to share" value={form.permission} options={CONSENT_STATUSES} onChange={set('permission')} error={errors.permission} />
          <Select label="Referral status" value={form.status} options={REFERRAL_STATUSES} onChange={set('status')} error={errors.status} />
          <Input label="Receipt confirmed date" type="date" value={form.receiptConfirmedDate} onChange={set('receiptConfirmedDate')} error={errors.receiptConfirmedDate} />
          <Input label="Service outcome date" type="date" value={form.serviceOutcomeDate} onChange={set('serviceOutcomeDate')} error={errors.serviceOutcomeDate} />
          <Input label="Next follow-up date" type="date" value={form.nextFollowUpDate} onChange={set('nextFollowUpDate')} error={errors.nextFollowUpDate} />
          <Input label="Follow-up owner code" value={form.followUpOwnerCode} onChange={set('followUpOwnerCode')} error={errors.followUpOwnerCode} maxLength={20} />
          <Input label="Next action (brief)" value={form.nextAction} onChange={set('nextAction')} error={errors.nextAction} placeholder="No names or details" maxLength={120} />
        </FormGrid>
        <FormFooter onCancel={onClose} submitLabel={record ? 'Save referral' : 'Add referral'} saving={saving} formError={failure} />
      </form>
    </Modal>
  );
}

function CaseView({ record, onClose, onEdit, onCaseChanged }: { record: ReferralCase; onClose: () => void; onEdit: () => void; onCaseChanged: () => void }) {
  const closed = record.caseStatus === 'Closed';
  const [referrals, setReferrals] = useState<Referral[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ referral?: Referral } | null>(null);

  const load = useCallback(async () => {
    try { setReferrals(await api.referrals.list(record.id)); setError(null); }
    catch (e) { setError(errorMessage(e)); }
  }, [record.id]);
  useEffect(() => { load(); }, [load]);

  const facts: [string, string][] = [
    ['Reported', `${formatDate(record.reportDate)} · ${record.channel}`], ['LGA', record.lga || 'Not recorded'],
    ['Category', record.category], ['Age group', record.ageGroup], ['Age', record.age || '—'], ['Urgency', record.urgency], ['Consent', record.consent],
    ['Immediate action', record.immediateAction], ['Case status', record.caseStatus], ['Officer code', record.officerCode],
    ['Next review', record.nextReviewDate ? formatDate(record.nextReviewDate) : '—'], ['Recorded by', record.createdBy ?? '—'],
  ];

  return (
    <Modal title={record.id} onClose={onClose} wide headerExtra={closed ? undefined : <button className="btn btn-secondary btn-sm" onClick={onEdit}>Edit case</button>}>
      {closed && <div className="form-helper" style={{ marginBottom: 12 }}>This case is closed. Court milestones can still be updated; reopen it to change anything else.</div>}
      <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12, marginBottom: 20 }}>
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="form-label">{k}</dt>
            <dd style={{ margin: 0, fontSize: 14 }}>{v}</dd>
          </div>
        ))}
      </dl>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <strong>Referrals</strong>
        {!closed && <button className="btn btn-primary btn-sm" onClick={() => setEditing({})}><Plus size={13} /> Add referral</button>}
      </div>
      {error && <div className="alert alert-error" style={{ marginBottom: 8 }}>{error}</div>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Referral</th><th>Date</th><th>Pathway</th><th>Service point</th><th>Status</th><th>Follow up</th><th>Next action</th></tr></thead>
          <tbody>
            {!referrals ? (
              <tr><td colSpan={7} className="td-empty">{error ? 'Not loaded.' : 'Loading…'}</td></tr>
            ) : referrals.length === 0 ? (
              <tr><td colSpan={7} className="td-empty">No referrals yet.</td></tr>
            ) : referrals.map(r => (
              <tr key={r.id} className={closed ? undefined : 'tr-click'} onClick={closed ? undefined : () => setEditing({ referral: r })}>
                <td className="td-mono">{r.id}</td>
                <td className="td-mono">{formatDate(r.referralDate)}</td>
                <td>{r.pathways.join(', ')}</td>
                <td className="td-mono">{r.servicePointCode}</td>
                <td>{r.status}</td>
                <td className="td-mono">{r.nextFollowUpDate ? formatDate(r.nextFollowUpDate) : '—'}</td>
                <td>{r.nextAction || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {referrals && <CourtMilestones caseId={record.id} legalPathway={referrals.some(r => r.pathways.some(p => LEGAL_PATHWAYS.includes(p)))} />}

      {referrals && <ClosureReviews record={record} hasReferrals={referrals.length > 0} onCaseChanged={onCaseChanged} />}

      {editing && <ReferralModal caseId={record.id} record={editing.referral} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </Modal>
  );
}

/**
 * Restricted GBV referral register. Loaded straight from the service, never
 * kept in the shared store, never exported or published.
 */
export function ReferralRegister() {
  const { can } = useAuth();
  const [cases, setCases] = useState<ReferralCase[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<{ record?: ReferralCase } | null>(null);
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    try { setCases(await api.referrals.listCases()); setError(null); }
    catch (e) { setError(errorMessage(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const open = cases?.find(c => c.id === openId);
  const rows = (cases ?? [])
    .filter(c => !status || c.caseStatus === status)
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title"><Lock size={20} style={{ verticalAlign: -2, marginRight: 6 }} />Referral Register</h1>
          <p className="page-subtitle">
            Restricted · {cases ? `${cases.length} ${cases.length === 1 ? 'case' : 'cases'} · ${cases.filter(c => c.urgency === 'Urgent').length} urgent` : 'Loading…'}
            {!can('view:all-referrals') && ' · cases you recorded'}
          </p>
        </div>
        <div className="page-actions">
          <select className="form-select" style={{ width: 'auto' }} aria-label="Filter by case status" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {REFERRAL_CASE_STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
          {can('view:referral-reports') && <Link to="/referrals/report" className="btn btn-secondary btn-sm"><BarChart3 size={13} /> Report</Link>}
          <button className="btn btn-ghost btn-sm" onClick={load}><RefreshCw size={13} /> Refresh</button>
          <button className="btn btn-primary btn-sm" onClick={() => setForm({})}><Plus size={13} /> New case</button>
        </div>
      </div>

      <div className="alert alert-error" style={{ marginBottom: 20 }}>
        <Lock size={15} />
        <span>Demo only: use fictional records. Never enter names, contacts, addresses or what happened. These cases are excluded from every dashboard, export and public page.</span>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="table-wrap">
        <table>
          <thead><tr><th>Case</th><th>Reported</th><th>Category</th><th>LGA</th><th>Urgency</th><th>Status</th><th>Next review</th><th>Recorded by</th></tr></thead>
          <tbody>
            {!cases ? (
              <tr><td colSpan={8} className="td-empty">{error ? 'Not loaded.' : 'Loading…'}</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={8} className="td-empty">No cases to show.</td></tr>
            ) : rows.map(c => (
              <tr key={c.id} className="tr-click" onClick={() => setOpenId(c.id)}>
                <td className="td-mono">{c.id}</td>
                <td className="td-mono">{formatDate(c.reportDate)}</td>
                <td>{c.category}</td>
                <td>{c.lga || <span className="text-muted">Not recorded</span>}</td>
                <td style={c.urgency === 'Urgent' ? { color: 'var(--red-500)', fontWeight: 600 } : undefined}>{c.urgency}</td>
                <td>{c.caseStatus}</td>
                <td className="td-mono">{c.nextReviewDate ? formatDate(c.nextReviewDate) : '—'}</td>
                <td>{c.createdBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && <CaseView record={open} onClose={() => setOpenId(null)} onEdit={() => setForm({ record: open })} onCaseChanged={load} />}
      {form && <CaseModal record={form.record} onClose={() => setForm(null)} onSaved={c => { setForm(null); setOpenId(c.id); load(); }} />}
    </div>
  );
}
