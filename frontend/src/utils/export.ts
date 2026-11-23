import type { Project, MonthlyUpdate, Verification, Feedback, Commitment } from '../types';

function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map(r => headers.map(h => escape(r[h])).join(','))].join('\n');
}

function download(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export function exportProjects(projects: Project[]) {
  const rows = projects.map(p => ({
    ID: p.id, Name: p.name, Sector: p.sector, Type: p.projectType,
    LGA: p.lga, Ward: p.ward, Status: p.currentStatus,
    'Publication Status': p.publicationStatus,
    'Estimated Cost (₦)': p.estimatedCost, 'Released (₦)': p.amountReleased, 'Spent (₦)': p.amountSpent,
    'Progress (%)': p.progressPercent, 'Start Date': p.startDate, 'End Date': p.expectedEndDate,
    'Lead Institution': p.leadInstitution, Funder: p.funder,
    'Primary Beneficiaries': p.primaryBeneficiaries, 'Created By': p.createdBy, 'Created At': p.createdAt,
  }));
  download(toCsv(rows), `gdi-projects-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function exportUpdates(updates: MonthlyUpdate[]) {
  const rows = updates.map(u => ({
    ID: u.id, 'Project ID': u.projectId, Month: u.reportingMonth, Officer: u.officer,
    Status: u.currentStatus, 'Progress (%)': u.progressPercent,
    'Released (₦)': u.amountReleasedToDate, 'Spent (₦)': u.amountSpentToDate,
    'People Reached': u.peopleReached, 'Women & Girls': u.womenGirlsReached, 'PWD': u.pwdReached,
    'Activities': u.activitiesCompleted, 'Main Result': u.mainResult,
    'Main Challenge': u.mainChallenge, 'Next Action': u.nextAction,
    'Publication Status': u.publicationStatus, 'Is Verified': u.isVerified,
  }));
  download(toCsv(rows), `gdi-updates-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function exportVerifications(verifications: Verification[]) {
  const rows = verifications.map(v => ({
    ID: v.id, 'Project ID': v.projectId, Date: v.verificationDate, Verifier: v.verifierName,
    Method: v.method, Result: v.result, 'Physical Progress (%)': v.physicalProgressPercent,
    'Financial Info Sighted': v.financialInfoSighted, 'Quality Acceptable': v.qualityAcceptable,
    'Community Consulted': v.communityMembersConsulted, 'Key Gap': v.keyGapConcern,
    'Corrective Action': v.correctiveActionRequired, 'Evidence Ref': v.evidenceReference,
    'Publication Status': v.publicationStatus,
  }));
  download(toCsv(rows), `gdi-verifications-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function exportFeedback(feedback: Feedback[]) {
  const rows = feedback.filter(f => !f.isSafeguarding).map(f => ({
    ID: f.id, Date: f.dateReceived, 'Project ID': f.projectId, LGA: f.lga,
    Community: f.community, Category: f.category, Priority: f.priority,
    Summary: f.summary, 'Case Status': f.caseStatus, 'Assigned To': f.assignedTo,
    'Action Taken': f.actionTaken, 'Consent': f.consentToUseAnonymously,
  }));
  download(toCsv(rows), `gdi-feedback-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function exportCommitments(commitments: Commitment[]) {
  const rows = commitments.map(c => ({
    ID: c.id, 'Project ID': c.projectId, Date: c.dateMade, Institution: c.institution,
    Stakeholder: c.stakeholder, Commitment: c.commitmentMade, 'Responsible': c.responsiblePerson,
    'Due Date': c.dueDate, Status: c.status, 'Progress Note': c.progressNote,
    'Last Follow-Up': c.lastFollowUp, 'Next Follow-Up': c.nextFollowUp,
    'Closure Evidence': c.closureEvidence,
  }));
  download(toCsv(rows), `gdi-commitments-${new Date().toISOString().slice(0, 10)}.csv`);
}
