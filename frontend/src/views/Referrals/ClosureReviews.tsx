import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api, errorMessage } from '../../services';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../../components/ui/Modal';
import { FormFooter, FormGrid } from '../../components/ui/FormField';
import { hasOpenCourtMatter, validateClosureReview } from '../../validation';
import { formatDate } from '../../utils/format';
import {
  CLOSURE_DECISIONS, CLOSURE_REASONS, HANDOVERS, REENTRY_SHARED, REFERRAL_DISPOSITIONS, SAFETY_REVIEWED, SURVIVOR_VIEWS,
  type ClosureReview, type ReferralCase,
} from '../../types';
import { closureDefaults, useReferralForm } from './forms';
import { Input, Select } from './fields';

interface CaseFacts { hasReferrals: boolean; openCourtMatter: boolean }

function ReviewModal({ record, review, facts, onClose, onSaved }: {
  record: ReferralCase; review?: ClosureReview; facts: CaseFacts; onClose: () => void; onSaved: () => void;
}) {
  const { user, can } = useAuth();
  const closed = record.caseStatus === 'Closed';
  const approver = can('approve:closures');
  const { form, set, errors, saving, failure, submit } = useReferralForm(
    closureDefaults(review, record.id, closed, approver ? user?.id ?? '' : ''),
    v => validateClosureReview(v, { caseStatus: record.caseStatus, ...facts }),
    async v => {
      if (review) await api.referrals.updateClosureReview(review.id, v); else await api.referrals.createClosureReview(v);
      onSaved();
    },
  );
  const decisions = closed ? ['Reopened'] : CLOSURE_DECISIONS.filter(d => d !== 'Reopened' && (d !== 'Approved to close' || approver));

  return (
    <Modal title={closed ? `Reopen ${record.id}` : `Closure review · ${record.id}`} onClose={onClose} wide>
      <form noValidate onSubmit={e => { e.preventDefault(); submit(); }}>
        {!closed && facts.openCourtMatter && <div className="alert alert-error" style={{ marginBottom: 12 }}>A court matter is still open. Closing needs an agreed handover.</div>}
        {!closed && !approver && <div className="form-helper" style={{ marginBottom: 12 }}>Save as Pending to send it to an Administrator for approval.</div>}
        <FormGrid>
          <Input label="Review date" type="date" value={form.reviewDate} onChange={set('reviewDate')} error={errors.reviewDate} />
          {!closed && <>
            <Select label="Safety and support reviewed" value={form.safetyReviewed} options={SAFETY_REVIEWED} onChange={set('safetyReviewed')} error={errors.safetyReviewed} />
            <Select label="Survivor views considered" value={form.survivorViews} options={SURVIVOR_VIEWS} onChange={set('survivorViews')} error={errors.survivorViews} />
            <Select label="Referral disposition agreed" value={form.referralDisposition} options={REFERRAL_DISPOSITIONS} onChange={set('referralDisposition')} error={errors.referralDisposition} />
            <Select label="Court or support handover" value={form.handover} options={HANDOVERS} onChange={set('handover')} error={errors.handover} />
            <Select label="Closure reason" value={form.closureReason} options={CLOSURE_REASONS} blank="Not chosen" onChange={set('closureReason')} error={errors.closureReason} />
            <Select label="Re-entry route shared" value={form.reentryShared} options={REENTRY_SHARED} onChange={set('reentryShared')} error={errors.reentryShared} />
          </>}
          <Select label="Decision" value={form.decision} options={decisions} onChange={set('decision')} error={errors.decision} />
          <Input label="Decision date" type="date" value={form.decisionDate} onChange={set('decisionDate')} error={errors.decisionDate} />
          <Input label="Supervisor code" value={form.supervisorCode} onChange={set('supervisorCode')} error={errors.supervisorCode} maxLength={20} />
        </FormGrid>
        <FormFooter onCancel={onClose} submitLabel={closed ? 'Reopen case' : 'Save review'} saving={saving} formError={failure} />
      </form>
    </Modal>
  );
}

/** Closure and reopening decisions for one case. Past decisions are read-only. */
export function ClosureReviews({ record, hasReferrals, onCaseChanged }: {
  record: ReferralCase; hasReferrals: boolean; onCaseChanged: () => void;
}) {
  const [items, setItems] = useState<ClosureReview[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ review?: ClosureReview; facts: CaseFacts } | null>(null);

  const load = useCallback(async () => {
    try { setItems(await api.referrals.listClosureReviews(record.id)); setError(null); }
    catch (e) { setError(errorMessage(e)); }
  }, [record.id]);
  useEffect(() => { load(); }, [load]);

  // Court milestones are read when the form opens, so a just-added one counts.
  const open = async (review?: ClosureReview) => {
    try {
      const milestones = await api.referrals.listMilestones(record.id);
      setEditing({ review, facts: { hasReferrals, openCourtMatter: hasOpenCourtMatter(milestones) } });
    } catch (e) { setError(errorMessage(e)); }
  };

  const closed = record.caseStatus === 'Closed';
  const pending = items?.find(r => r.decision === 'Pending');

  return (
    <div style={{ marginTop: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <strong>Closure reviews</strong>
        {items && !pending && <button className="btn btn-primary btn-sm" onClick={() => open()}><Plus size={13} /> {closed ? 'Reopen case' : 'Start review'}</button>}
      </div>
      {error && <div className="alert alert-error" style={{ marginBottom: 8 }}>{error}</div>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Review date</th><th>Decision</th><th>Reason</th><th>Decided</th><th>Supervisor</th><th>Recorded by</th></tr></thead>
          <tbody>
            {!items ? (
              <tr><td colSpan={6} className="td-empty">{error ? 'Not loaded.' : 'Loading…'}</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={6} className="td-empty">No closure reviews.</td></tr>
            ) : items.map(r => (
              <tr key={r.id} className={r.decision === 'Pending' ? 'tr-click' : undefined} onClick={r.decision === 'Pending' ? () => open(r) : undefined}>
                <td className="td-mono">{formatDate(r.reviewDate)}</td>
                <td>{r.decision}</td>
                <td>{r.closureReason || '—'}</td>
                <td className="td-mono">{r.decisionDate ? formatDate(r.decisionDate) : '—'}</td>
                <td className="td-mono">{r.supervisorCode || '—'}</td>
                <td>{r.createdBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <ReviewModal record={record} review={editing.review} facts={editing.facts} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load(); onCaseChanged(); }} />}
    </div>
  );
}
