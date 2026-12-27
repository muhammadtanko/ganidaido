import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, errorMessage } from '../../services';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/ui/Modal';
import { FormFooter, FormGrid } from '../../components/ui/FormField';
import { validateCourtMilestone } from '../../validation';
import { formatDate } from '../../utils/format';
import { COURT_TRACK_STATUSES, JUSTICE_STAGES, type CourtMilestone } from '../../types';
import { milestoneDefaults, useReferralForm } from './forms';
import { Input, Select } from './fields';

function MilestoneModal({ caseId, record, onClose, onSaved }: { caseId: string; record?: CourtMilestone; onClose: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const { form, set, errors, saving, failure, submit } = useReferralForm(
    milestoneDefaults(record, caseId, user?.id ?? ''),
    validateCourtMilestone,
    async v => {
      if (record) await api.referrals.updateMilestone(record.id, v); else await api.referrals.createMilestone(v);
      onSaved();
    },
  );
  return (
    <Modal title={record ? `Update ${record.id}` : `New court milestone · ${caseId}`} onClose={onClose} wide>
      <form noValidate onSubmit={e => { e.preventDefault(); submit(); }}>
        <FormGrid>
          <Input label="Event date" type="date" value={form.eventDate} onChange={set('eventDate')} error={errors.eventDate} />
          <Select label="Justice stage" value={form.stage} options={JUSTICE_STAGES} onChange={set('stage')} error={errors.stage} />
          <Input label="Event outcome" value={form.outcome} onChange={set('outcome')} error={errors.outcome} placeholder="No names or court references" maxLength={120} />
          <Select label="Court track status" value={form.trackStatus} options={COURT_TRACK_STATUSES} onChange={set('trackStatus')} error={errors.trackStatus} />
          <Input label="Next action" value={form.nextAction} onChange={set('nextAction')} error={errors.nextAction} placeholder="No names or details" maxLength={120} />
          <Input label="Next date" type="date" value={form.nextDate} onChange={set('nextDate')} error={errors.nextDate} />
          <Input label="Follow-up owner code" value={form.followUpOwnerCode} onChange={set('followUpOwnerCode')} error={errors.followUpOwnerCode} maxLength={20} />
        </FormGrid>
        <FormFooter onCancel={onClose} submitLabel={record ? 'Save milestone' : 'Add milestone'} saving={saving} formError={failure} />
      </form>
    </Modal>
  );
}

/** Court milestones for one case. New ones are only offered on a legal pathway. */
export function CourtMilestones({ caseId, legalPathway }: { caseId: string; legalPathway: boolean }) {
  const [items, setItems] = useState<CourtMilestone[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ milestone?: CourtMilestone } | null>(null);

  const load = useCallback(async () => {
    try { setItems(await api.referrals.listMilestones(caseId)); setError(null); }
    catch (e) { setError(errorMessage(e)); }
  }, [caseId]);
  useEffect(() => { load(); }, [load]);

  const rows = [...(items ?? [])].sort((a, b) => a.eventDate.localeCompare(b.eventDate));

  return (
    <div style={{ marginTop: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <strong>Court milestones</strong>
        {legalPathway && <button className="btn btn-primary btn-sm" onClick={() => setEditing({})}><Plus size={13} /> Add milestone</button>}
      </div>
      {!legalPathway && <div className="form-helper" style={{ marginBottom: 8 }}>Add a Legal aid or Police referral to record court milestones.</div>}
      {error && <div className="alert alert-error" style={{ marginBottom: 8 }}>{error}</div>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Date</th><th>Stage</th><th>Outcome</th><th>Court track</th><th>Next action</th><th>Next date</th><th>Owner</th></tr></thead>
          <tbody>
            {!items ? (
              <tr><td colSpan={7} className="td-empty">{error ? 'Not loaded.' : 'Loading…'}</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={7} className="td-empty">No court milestones.</td></tr>
            ) : rows.map(m => (
              <tr key={m.id} className="tr-click" onClick={() => setEditing({ milestone: m })}>
                <td className="td-mono">{formatDate(m.eventDate)}</td>
                <td>{m.stage}</td>
                <td>{m.outcome || '—'}</td>
                <td>{m.trackStatus}</td>
                <td>{m.nextAction || '—'}</td>
                <td className="td-mono">{m.nextDate ? formatDate(m.nextDate) : '—'}</td>
                <td className="td-mono">{m.followUpOwnerCode}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <MilestoneModal caseId={caseId} record={editing.milestone} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); }} />}
    </div>
  );
}
