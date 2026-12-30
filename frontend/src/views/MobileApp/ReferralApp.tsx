import { useCallback, useEffect, useState } from 'react';
import { BarChart3, ChevronRight, Plus } from 'lucide-react';
import { api, errorMessage } from '../../services';
import { useAuth } from '../../context/AuthContext';
import { useDataStore } from '../../store/DataStore';
import { hasOpenCourtMatter, validateReferral, validateReferralCase } from '../../validation';
import { caseDefaults, referralDefaults, useReferralForm } from '../Referrals/forms';
import {
  AGE_GROUPS, CONSENT_STATUSES, GBV_CATEGORIES, IMMEDIATE_ACTIONS, EDITABLE_CASE_STATUSES, REFERRAL_STATUSES, REFERRAL_CASE_STATUSES, LEGAL_PATHWAYS,
  REPORTING_CHANNELS, SERVICE_PATHWAYS, URGENCIES,
  type ClosureReview, type CourtMilestone, type Referral, type ReferralCase,
} from '../../types';
import { MobileBtn, MobileHeader } from './ui';
import { DemoNotice, ErrorBox, FormFooter, Input, Select, bodyStyle, cardStyle, footerStyle, mutedStyle, screenStyle, CheckList } from './referralUi';
import { ClosureForm, MilestoneForm, ReportScreen, type CaseFacts } from './ReferralExtras';

// Nothing here is saved as a draft: unfinished case details must not be left on the phone.

type Screen =
  | { name: 'list' }
  | { name: 'case-form'; record?: ReferralCase }
  | { name: 'case'; id: string }
  | { name: 'referral-form'; caseId: string; record?: Referral }
  | { name: 'milestone-form'; caseId: string; record?: CourtMilestone }
  | { name: 'closure-form'; caseId: string; review?: ClosureReview; facts: CaseFacts }
  | { name: 'report' };

function CaseForm({ record, onBack, onSaved }: { record?: ReferralCase; onBack: () => void; onSaved: (c: ReferralCase) => void }) {
  const { user } = useAuth();
  const { state } = useDataStore();
  const initial = caseDefaults(record, user?.id ?? '');
  const { form, set, errors, saving, failure, submit } = useReferralForm(initial, v => validateReferralCase(v, { lgas: state.lgas }),
    async v => onSaved(record ? await api.referrals.updateCase(record.id, v) : await api.referrals.createCase(v)));

  return (
    <div style={screenStyle}>
      <MobileHeader title={record ? `Edit ${record.id}` : 'New Case'} onBack={onBack} />
      <div style={bodyStyle}>
        <DemoNotice />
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
      </div>
      <FormFooter errors={errors} failure={failure} saving={saving} onSubmit={submit} label={record ? 'Save Case' : 'Create Case'} />
    </div>
  );
}

function ReferralForm({ caseId, record, onBack, onSaved }: { caseId: string; record?: Referral; onBack: () => void; onSaved: () => void }) {
  const { user } = useAuth();
  const initial = referralDefaults(record, caseId, user?.id ?? '');
  const { form, set, errors, saving, failure, submit } = useReferralForm(initial, validateReferral, async v => {
    if (record) await api.referrals.update(record.id, v); else await api.referrals.create(v);
    onSaved();
  });

  return (
    <div style={screenStyle}>
      <MobileHeader title={record ? `Update ${record.id}` : 'New Referral'} onBack={onBack} />
      <div style={bodyStyle}>
        <div style={{ ...mutedStyle, marginBottom: 12 }}>Case {caseId}</div>
        <Input label="Referral date" type="date" value={form.referralDate} onChange={set('referralDate')} error={errors.referralDate} />
        <CheckList label="Service pathway (all that apply)" values={form.pathways} options={SERVICE_PATHWAYS} onChange={set('pathways')} error={errors.pathways} />
        <Input label="Service point code" value={form.servicePointCode} onChange={set('servicePointCode')} error={errors.servicePointCode} placeholder="e.g. SARC-01" maxLength={20} />
        <Select label="Permission to share" value={form.permission} options={CONSENT_STATUSES} onChange={set('permission')} error={errors.permission} />
        <Select label="Referral status" value={form.status} options={REFERRAL_STATUSES} onChange={set('status')} error={errors.status} />
        <Input label="Receipt confirmed date" type="date" value={form.receiptConfirmedDate} onChange={set('receiptConfirmedDate')} error={errors.receiptConfirmedDate} />
        <Input label="Service outcome date" type="date" value={form.serviceOutcomeDate} onChange={set('serviceOutcomeDate')} error={errors.serviceOutcomeDate} />
        <Input label="Next follow-up date" type="date" value={form.nextFollowUpDate} onChange={set('nextFollowUpDate')} error={errors.nextFollowUpDate} />
        <Input label="Follow-up owner code" value={form.followUpOwnerCode} onChange={set('followUpOwnerCode')} error={errors.followUpOwnerCode} maxLength={20} />
        <Input label="Next action (brief)" value={form.nextAction} onChange={set('nextAction')} error={errors.nextAction} placeholder="No names or details" maxLength={120} />
      </div>
      <FormFooter errors={errors} failure={failure} saving={saving} onSubmit={submit} label={record ? 'Save Referral' : 'Add Referral'} />
    </div>
  );
}

function CaseDetail({ record, onBack, onEdit, onReferral, onMilestone, onClosure }: {
  record: ReferralCase; onBack: () => void; onEdit: () => void; onReferral: (r?: Referral) => void;
  onMilestone: (m?: CourtMilestone) => void; onClosure: (facts: CaseFacts, review?: ClosureReview) => void;
}) {
  const [milestones, setMilestones] = useState<CourtMilestone[] | null>(null);
  const [reviews, setReviews] = useState<ClosureReview[] | null>(null);
  const [referrals, setReferrals] = useState<Referral[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  useEffect(() => {
    const fail = (e: unknown) => setFailure(errorMessage(e));
    api.referrals.list(record.id).then(setReferrals).catch(fail);
    api.referrals.listMilestones(record.id).then(setMilestones).catch(fail);
    api.referrals.listClosureReviews(record.id).then(setReviews).catch(fail);
  }, [record.id]);

  const rows: [string, string][] = [
    ['Reported', `${record.reportDate} · ${record.channel}`], ['LGA', record.lga || 'Not recorded'], ['Category', record.category],
    ['Age group', record.ageGroup], ['Age', record.age || '—'], ['Urgency', record.urgency], ['Consent', record.consent], ['Immediate action', record.immediateAction],
    ['Status', record.caseStatus], ['Officer', record.officerCode], ['Next review', record.nextReviewDate || '—'], ['Recorded by', record.createdBy ?? '—'],
  ];
  const closed = record.caseStatus === 'Closed';
  const legalPathway = !!referrals?.some(r => r.pathways.some(p => LEGAL_PATHWAYS.includes(p)));
  const pending = reviews?.find(r => r.decision === 'Pending');
  const facts = referrals && milestones ? { hasReferrals: referrals.length > 0, openCourtMatter: hasOpenCourtMatter(milestones) } : null;

  return (
    <div style={screenStyle}>
      <MobileHeader title={record.id} onBack={onBack} />
      <div style={bodyStyle}>
        <div style={{ ...cardStyle, cursor: 'default', marginBottom: 8, fontSize: 13 }}>
          {rows.map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '3px 0' }}>
              <span style={{ color: 'var(--text-secondary)' }}>{k}</span><span style={{ textAlign: 'right' }}>{v}</span>
            </div>
          ))}
        </div>
        {record.caseStatus === 'Closed'
          ? <div style={mutedStyle}>This case is closed. Court milestones can still be updated; reopen it to change anything else.</div>
          : <MobileBtn variant="ghost" onClick={onEdit}>Edit case</MobileBtn>}

        <div style={{ fontWeight: 600, margin: '18px 0 8px' }}>Referrals</div>
        {failure && <ErrorBox>{failure}</ErrorBox>}
        {!referrals && !failure && <div style={mutedStyle}>Loading…</div>}
        {referrals?.length === 0 && <div style={mutedStyle}>No referrals yet.</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {referrals?.map(r => (
            <button key={r.id} style={cardStyle} disabled={record.caseStatus === 'Closed'} onClick={() => onReferral(r)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14, fontWeight: 600 }}>
                <span>{r.pathways.join(', ')}</span><span style={{ color: 'var(--a-500)' }}>{r.status}</span>
              </div>
              <div style={mutedStyle}>{r.id} · {r.servicePointCode} · {r.referralDate}</div>
              {r.nextFollowUpDate && <div style={mutedStyle}>Follow up {r.nextFollowUpDate}{r.nextAction ? ` · ${r.nextAction}` : ''}</div>}
            </button>
          ))}
        </div>

        <div style={{ fontWeight: 600, margin: '18px 0 8px' }}>Court milestones</div>
        {!milestones && !failure && <div style={mutedStyle}>Loading…</div>}
        {milestones?.length === 0 && <div style={mutedStyle}>No court milestones.</div>}
        {referrals && !legalPathway && <div style={mutedStyle}>Add a Legal aid or Police referral to record court milestones.</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
          {[...(milestones ?? [])].sort((a, b) => a.eventDate.localeCompare(b.eventDate)).map(m => (
            <button key={m.id} style={cardStyle} onClick={() => onMilestone(m)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14, fontWeight: 600 }}>
                <span>{m.stage}</span><span style={{ color: 'var(--a-500)' }}>{m.trackStatus}</span>
              </div>
              <div style={mutedStyle}>{m.eventDate}{m.outcome ? ` · ${m.outcome}` : ''}</div>
              {m.nextDate && <div style={mutedStyle}>Next {m.nextDate}{m.nextAction ? ` · ${m.nextAction}` : ''}</div>}
            </button>
          ))}
          {legalPathway && <MobileBtn variant="ghost" onClick={() => onMilestone()}><Plus size={16} /> Add milestone</MobileBtn>}
        </div>

        <div style={{ fontWeight: 600, margin: '18px 0 8px' }}>Closure reviews</div>
        {reviews?.length === 0 && <div style={mutedStyle}>No closure reviews.</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {reviews?.map(r => (
            <button key={r.id} style={cardStyle} disabled={r.decision !== 'Pending' || !facts} onClick={() => facts && onClosure(facts, r)}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{r.decision}</div>
              <div style={mutedStyle}>{r.reviewDate}{r.closureReason ? ` · ${r.closureReason}` : ''} · {r.createdBy}</div>
            </button>
          ))}
          {reviews && !pending && facts && (
            <MobileBtn variant="ghost" onClick={() => onClosure(facts)}>{closed ? 'Reopen case' : 'Start closure review'}</MobileBtn>
          )}
        </div>
      </div>
      {record.caseStatus !== 'Closed' && (
        <div style={footerStyle}>
          <MobileBtn onClick={() => onReferral()}><Plus size={18} /> Add Referral</MobileBtn>
        </div>
      )}
    </div>
  );
}

export function ReferralApp({ onExit }: { onExit: () => void }) {
  const [screen, setScreen] = useState<Screen>({ name: 'list' });
  const [cases, setCases] = useState<ReferralCase[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const { can } = useAuth();

  const load = useCallback(async () => {
    try { setCases(await api.referrals.listCases()); setFailure(null); }
    catch (e) { setFailure(errorMessage(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const openCase = async (id: string) => { await load(); setScreen({ name: 'case', id }); };

  if (screen.name === 'case-form') {
    const { record } = screen;
    return <CaseForm record={record} onBack={() => setScreen(record ? { name: 'case', id: record.id } : { name: 'list' })} onSaved={c => openCase(c.id)} />;
  }
  if (screen.name === 'referral-form') {
    const back = () => setScreen({ name: 'case', id: screen.caseId });
    return <ReferralForm caseId={screen.caseId} record={screen.record} onBack={back} onSaved={back} />;
  }
  if (screen.name === 'milestone-form') {
    const back = () => setScreen({ name: 'case', id: screen.caseId });
    return <MilestoneForm caseId={screen.caseId} record={screen.record} onBack={back} onSaved={back} />;
  }
  if (screen.name === 'closure-form') {
    const record = cases?.find(c => c.id === screen.caseId);
    const back = () => setScreen({ name: 'case', id: screen.caseId });
    if (record) return <ClosureForm record={record} review={screen.review} facts={screen.facts} onBack={back} onSaved={() => openCase(record.id)} />;
  }
  if (screen.name === 'report' && can('view:referral-reports')) return <ReportScreen onBack={() => setScreen({ name: 'list' })} />;
  if (screen.name === 'case') {
    const record = cases?.find(c => c.id === screen.id);
    if (record) {
      return (
        <CaseDetail
          record={record}
          onBack={() => setScreen({ name: 'list' })}
          onEdit={() => setScreen({ name: 'case-form', record })}
          onReferral={r => setScreen({ name: 'referral-form', caseId: record.id, record: r })}
          onMilestone={m => setScreen({ name: 'milestone-form', caseId: record.id, record: m })}
          onClosure={(facts, review) => setScreen({ name: 'closure-form', caseId: record.id, review, facts })}
        />
      );
    }
  }

  const sorted = (cases ?? []).filter(c => !status || c.caseStatus === status).sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''));
  return (
    <div style={screenStyle}>
      <MobileHeader title="GBV Referrals" onBack={onExit} />
      <div style={bodyStyle}>
        <DemoNotice />
        {failure && <ErrorBox>{failure}</ErrorBox>}
        {!cases && !failure && <div style={mutedStyle}>Loading…</div>}
        {can('view:referral-reports') && (
          <div style={{ marginBottom: 12 }}>
            <MobileBtn variant="ghost" onClick={() => setScreen({ name: 'report' })}><BarChart3 size={16} /> Referral report</MobileBtn>
          </div>
        )}
        <Select label="Case status" value={status} options={REFERRAL_CASE_STATUSES} blank="All statuses" onChange={setStatus} />
        {cases?.length === 0 && <div style={mutedStyle}>No cases yet. Tap “New Case” to record one.</div>}
        {!!cases?.length && sorted.length === 0 && <div style={mutedStyle}>No cases with this status.</div>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {sorted.map(c => (
            <button key={c.id} style={cardStyle} onClick={() => setScreen({ name: 'case', id: c.id })}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14, fontWeight: 600 }}>
                <span style={{ fontFamily: 'var(--font-data)' }}>{c.id}</span>
                {c.urgency === 'Urgent' && <span style={{ color: 'var(--red-500)', fontSize: 12 }}>Urgent</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={mutedStyle}>{c.caseStatus} · {c.reportDate}{c.nextReviewDate ? ` · review ${c.nextReviewDate}` : ''}</span>
                <ChevronRight size={15} style={{ color: 'var(--n-400)' }} />
              </div>
            </button>
          ))}
        </div>
      </div>
      <div style={footerStyle}>
        <MobileBtn onClick={() => setScreen({ name: 'case-form' })}><Plus size={18} /> New Case</MobileBtn>
      </div>
    </div>
  );
}
