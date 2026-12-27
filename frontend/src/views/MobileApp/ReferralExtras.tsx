import { useEffect, useState } from 'react';
import { api, errorMessage } from '../../services';
import type { ReferralReport } from '../../services/contract';
import { MIN_CELL } from '../../services/suppress';
import { useAuth } from '../../context/AuthContext';
import { ExportMenu } from '../../components/ui/ExportMenu';
import { validateClosureReview, validateCourtMilestone } from '../../validation';
import {
  CLOSURE_DECISIONS, CLOSURE_REASONS, COURT_TRACK_STATUSES, HANDOVERS, JUSTICE_STAGES, REENTRY_SHARED,
  REFERRAL_DISPOSITIONS, SAFETY_REVIEWED, SURVIVOR_VIEWS, type ClosureReview, type CourtMilestone, type ReferralCase,
} from '../../types';
import { closureDefaults, milestoneDefaults, useReferralForm } from '../Referrals/forms';
import { periods, reportRows, reportSpec } from '../Referrals/reportData';
import { MobileHeader } from './ui';
import { ErrorBox, FormFooter, Input, Select, bodyStyle, cardStyle, mutedStyle, screenStyle } from './referralUi';

export interface CaseFacts { hasReferrals: boolean; openCourtMatter: boolean }

export function MilestoneForm({ caseId, record, onBack, onSaved }: { caseId: string; record?: CourtMilestone; onBack: () => void; onSaved: () => void }) {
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
    <div style={screenStyle}>
      <MobileHeader title={record ? `Update ${record.id}` : 'New Milestone'} onBack={onBack} />
      <div style={bodyStyle}>
        <div style={{ ...mutedStyle, marginBottom: 12 }}>Case {caseId}</div>
        <Input label="Event date" type="date" value={form.eventDate} onChange={set('eventDate')} error={errors.eventDate} />
        <Select label="Justice stage" value={form.stage} options={JUSTICE_STAGES} onChange={set('stage')} error={errors.stage} />
        <Input label="Event outcome" value={form.outcome} onChange={set('outcome')} error={errors.outcome} placeholder="No names or court references" maxLength={120} />
        <Select label="Court track status" value={form.trackStatus} options={COURT_TRACK_STATUSES} onChange={set('trackStatus')} error={errors.trackStatus} />
        <Input label="Next action" value={form.nextAction} onChange={set('nextAction')} error={errors.nextAction} placeholder="No names or details" maxLength={120} />
        <Input label="Next date" type="date" value={form.nextDate} onChange={set('nextDate')} error={errors.nextDate} />
        <Input label="Follow-up owner code" value={form.followUpOwnerCode} onChange={set('followUpOwnerCode')} error={errors.followUpOwnerCode} maxLength={20} />
      </div>
      <FormFooter errors={errors} failure={failure} saving={saving} onSubmit={submit} label={record ? 'Save Milestone' : 'Add Milestone'} />
    </div>
  );
}

export function ClosureForm({ record, review, facts, onBack, onSaved }: {
  record: ReferralCase; review?: ClosureReview; facts: CaseFacts; onBack: () => void; onSaved: () => void;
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
    <div style={screenStyle}>
      <MobileHeader title={closed ? 'Reopen Case' : 'Closure Review'} onBack={onBack} />
      <div style={bodyStyle}>
        <div style={{ ...mutedStyle, marginBottom: 12 }}>Case {record.id}</div>
        {!closed && facts.openCourtMatter && <ErrorBox>A court matter is still open. Closing needs an agreed handover.</ErrorBox>}
        {!closed && !approver && <div style={{ ...mutedStyle, marginBottom: 12 }}>Save as Pending to send it to an Administrator for approval.</div>}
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
      </div>
      <FormFooter errors={errors} failure={failure} saving={saving} onSubmit={submit} label={closed ? 'Reopen Case' : 'Save Review'} />
    </div>
  );
}

/** Totals only, already suppressed by the service. */
export function ReportScreen({ onBack }: { onBack: () => void }) {
  const [period, setPeriod] = useState('all');
  const [report, setReport] = useState<ReferralReport | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    setReport(null);
    setFailure(null);
    api.referrals.report(period)
      .then(r => { if (!stale) setReport(r); })
      .catch(e => { if (!stale) setFailure(errorMessage(e)); });
    return () => { stale = true; };
  }, [period]);

  const list = periods();
  const label = list.find(p => p.value === period)!.label;

  return (
    <div style={screenStyle}>
      <MobileHeader title="Referral Report" onBack={onBack} />
      <div style={bodyStyle}>
        <div style={{ ...mutedStyle, marginBottom: 12 }}>Numbers under {MIN_CELL} are hidden. Check approval before sharing.</div>
        <select className="form-select" style={{ minHeight: 48, marginBottom: 10 }} aria-label="Reporting period" value={period} onChange={e => setPeriod(e.target.value)}>
          {list.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
        <div style={{ marginBottom: 14 }}>
          <ExportMenu spec={reportSpec} rows={reportRows(report)} subtitle={`Demo data · cases reported: ${label} · numbers under ${MIN_CELL} are hidden`} />
        </div>
        {failure && <ErrorBox>{failure}</ErrorBox>}
        {!report && !failure && <div style={mutedStyle}>Loading…</div>}
        {report?.sections.map(s => (
          <div key={s.title} style={{ ...cardStyle, cursor: 'default', marginBottom: 8, fontSize: 13 }}>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>{s.title}</div>
            {s.total === null ? <div style={mutedStyle}>Fewer than {MIN_CELL}. Hidden.</div> : <>
              {s.rows.filter(r => r.count !== 0).map(r => (
                <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '2px 0' }}>
                  <span>{r.label}</span><span>{r.count ?? 'Hidden'}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, borderTop: '1px solid var(--border)', marginTop: 4, paddingTop: 4 }}>
                <span>Total</span><span>{s.total}</span>
              </div>
            </>}
          </div>
        ))}
      </div>
    </div>
  );
}
