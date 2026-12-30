/** Form defaults and state shared by the phone app and the web register. */
import { useState } from 'react';
import { errorMessage } from '../../services';
import { todayIso } from '../../utils/format';
import type { ValidationResult } from '../../validation';
import type { ClosureReview, ClosureReviewInput, CourtMilestone, CourtMilestoneInput, Referral, ReferralCase, ReferralCaseInput, ReferralInput } from '../../types';

export function caseDefaults(record: ReferralCase | undefined, userId: string): ReferralCaseInput {
  return {
    reportDate: record?.reportDate ?? todayIso(),
    channel: record?.channel ?? 'Community focal',
    lga: record?.lga ?? '',
    category: record?.category ?? 'Other or not stated',
    ageGroup: record?.ageGroup ?? 'Unknown or withheld',
    age: record?.age ?? '',
    urgency: record?.urgency ?? 'Pending assessment',
    consent: record?.consent ?? 'Pending',
    officerCode: record?.officerCode ?? userId,
    immediateAction: record?.immediateAction ?? 'Pending',
    caseStatus: record?.caseStatus ?? 'Open',
    nextReviewDate: record?.nextReviewDate ?? '',
  };
}

export function referralDefaults(record: Referral | undefined, caseId: string, userId: string): ReferralInput {
  return {
    caseId,
    referralDate: record?.referralDate ?? todayIso(),
    pathways: record?.pathways ?? [],
    servicePointCode: record?.servicePointCode ?? '',
    permission: record?.permission ?? 'Pending',
    status: record?.status ?? 'Planned',
    receiptConfirmedDate: record?.receiptConfirmedDate ?? '',
    serviceOutcomeDate: record?.serviceOutcomeDate ?? '',
    nextFollowUpDate: record?.nextFollowUpDate ?? '',
    followUpOwnerCode: record?.followUpOwnerCode ?? userId,
    nextAction: record?.nextAction ?? '',
  };
}

export function milestoneDefaults(record: CourtMilestone | undefined, caseId: string, userId: string): CourtMilestoneInput {
  return {
    caseId,
    eventDate: record?.eventDate ?? todayIso(),
    stage: record?.stage ?? 'Legal advice',
    outcome: record?.outcome ?? '',
    nextAction: record?.nextAction ?? '',
    nextDate: record?.nextDate ?? '',
    followUpOwnerCode: record?.followUpOwnerCode ?? userId,
    trackStatus: record?.trackStatus ?? 'Pending',
  };
}

export function closureDefaults(record: ClosureReview | undefined, caseId: string, closed: boolean, supervisorCode: string): ClosureReviewInput {
  return {
    caseId,
    reviewDate: record?.reviewDate ?? todayIso(),
    safetyReviewed: record?.safetyReviewed ?? 'Pending',
    survivorViews: record?.survivorViews ?? 'Pending',
    referralDisposition: record?.referralDisposition ?? 'Pending',
    handover: record?.handover ?? 'Pending',
    closureReason: record?.closureReason ?? '',
    decision: record?.decision ?? (closed ? 'Reopened' : 'Pending'),
    supervisorCode: record?.supervisorCode || supervisorCode,
    decisionDate: record?.decisionDate || (closed ? todayIso() : ''),
    reentryShared: record?.reentryShared ?? 'Pending',
  };
}

/** Errors appear after the first save attempt. Nothing is kept as a draft. */
export function useReferralForm<T>(initial: T, validate: (v: T) => ValidationResult, save: (v: T) => Promise<void>) {
  const [form, setForm] = useState(initial);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const problems = validate(form).errors;
  const errors = tried ? problems : {};
  const set = <K extends keyof T>(k: K) => (v: string | string[]) => setForm(f => ({ ...f, [k]: v }));
  const submit = async () => {
    setTried(true);
    if (Object.keys(problems).length) return;
    setSaving(true);
    setFailure(null);
    try { await save(form); }
    catch (e) { setFailure(errorMessage(e)); setSaving(false); }
  };
  return { form, set, errors, saving, failure, submit };
}
