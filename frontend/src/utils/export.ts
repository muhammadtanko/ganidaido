/**
 * Report export: CSV, Excel (.xlsx) and PDF. The Excel and PDF libraries are
 * loaded only when someone exports, so they add nothing to normal page loads.
 */
import type {
  AuditEntry, Commitment, Feedback, MonthlyUpdate, Project, PublicProject, Verification,
} from '../types';

export type ExportFormat = 'csv' | 'xlsx' | 'pdf';

export interface ExportColumn<T> {
  header: string;
  value: (row: T) => string | number | boolean | null | undefined;
  /** Hint for Excel column width (characters). */
  width?: number;
  money?: boolean;
}

export interface ExportSpec<T> {
  /** File name without extension or date. */
  name: string;
  /** Heading shown at the top of the PDF. */
  title: string;
  columns: ExportColumn<T>[];
}

const stamp = () => new Date().toISOString().slice(0, 10);

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function cellText(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  return String(v);
}

function toCsv<T>(spec: ExportSpec<T>, rows: T[]): string {
  const escape = (s: string) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const lines = [spec.columns.map(c => escape(c.header)).join(',')];
  for (const r of rows) lines.push(spec.columns.map(c => escape(cellText(c.value(r)))).join(','));
  // BOM so Excel opens UTF-8 (₦, Hausa names) correctly.
  return '﻿' + lines.join('\r\n');
}

async function toXlsx<T>(spec: ExportSpec<T>, rows: T[], filename: string) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  type Sheet = Parameters<typeof writeXlsxFile>[0];
  type Opts = Parameters<typeof writeXlsxFile>[1];
  const header = spec.columns.map(c => ({ value: c.header, fontWeight: 'bold' }));
  const body = rows.map(r => spec.columns.map(c => {
    const v = c.value(r);
    if (typeof v === 'number') return { value: v, type: Number, format: c.money ? '#,##0' : undefined };
    return { value: cellText(v), type: String };
  }));
  const options = {
    sheet: spec.title.slice(0, 31),
    columns: spec.columns.map(c => ({ width: c.width ?? Math.min(40, Math.max(10, c.header.length + 2)) })),
    stickyRowsCount: 1,
  };
  await writeXlsxFile([header, ...body] as unknown as Sheet, options as Opts).toFile(filename);
}

async function toPdf<T>(spec: ExportSpec<T>, rows: T[], filename: string, subtitle?: string) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF({ orientation: spec.columns.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  // jsPDF's built-in fonts have no ₦ glyph, so money is written as "NGN".
  const pdfText = (s: string) => s.replace(/₦/g, 'NGN ');
  doc.setFontSize(14);
  doc.text(pdfText(spec.title), 40, 40);
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(pdfText(subtitle ?? `Gani da Ido · e-CAPH · generated ${new Date().toLocaleString('en-GB')} · ${rows.length} records`), 40, 56);
  autoTable(doc, {
    startY: 70,
    head: [spec.columns.map(c => c.header)],
    body: rows.map(r => spec.columns.map(c => {
      const v = c.value(r);
      return typeof v === 'number' && c.money ? v.toLocaleString('en-NG') : pdfText(cellText(v));
    })),
    styles: { fontSize: 7, cellPadding: 3, overflow: 'linebreak' },
    headStyles: { fillColor: [37, 99, 199], textColor: 255 },
    margin: { left: 40, right: 40 },
    didDrawPage: () => {
      const page = doc.getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(140);
      doc.text(`Page ${page}`, doc.internal.pageSize.getWidth() - 70, doc.internal.pageSize.getHeight() - 20);
    },
  });
  doc.save(filename);
}

export async function exportRows<T>(format: ExportFormat, spec: ExportSpec<T>, rows: T[], opts: { subtitle?: string } = {}) {
  const filename = `gdi-${spec.name}-${stamp()}.${format}`;
  if (format === 'csv') saveBlob(new Blob([toCsv(spec, rows)], { type: 'text/csv;charset=utf-8' }), filename);
  else if (format === 'xlsx') await toXlsx(spec, rows, filename);
  else await toPdf(spec, rows, filename, opts.subtitle);
}

// ── Report definitions ────────────────────────────────────────────────────────

export const projectExport: ExportSpec<Project> = {
  name: 'projects',
  title: 'Project Register',
  columns: [
    { header: 'Project ID', value: p => p.id, width: 14 },
    { header: 'Name', value: p => p.name, width: 40 },
    { header: 'Sector', value: p => p.sector },
    { header: 'Type', value: p => p.projectType, width: 24 },
    { header: 'LGA', value: p => p.lga },
    { header: 'Ward', value: p => p.ward },
    { header: 'Lead Institution', value: p => p.leadInstitution, width: 28 },
    { header: 'Funder', value: p => p.funder, width: 22 },
    { header: 'Estimated Cost (₦)', value: p => p.estimatedCost, money: true, width: 16 },
    { header: 'Released (₦)', value: p => p.amountReleased, money: true, width: 16 },
    { header: 'Spent (₦)', value: p => p.amountSpent, money: true, width: 16 },
    { header: 'Progress (%)', value: p => p.progressPercent },
    { header: 'Status', value: p => p.currentStatus },
    { header: 'Start', value: p => p.startDate },
    { header: 'Expected End', value: p => p.expectedEndDate },
    { header: 'Publication', value: p => p.publicationStatus },
    { header: 'Created By', value: p => p.createdBy },
    { header: 'Last Updated', value: p => p.updatedAt?.slice(0, 10) },
  ],
};

export const publicProjectExport: ExportSpec<PublicProject> = {
  name: 'public-summary',
  title: 'Kaduna Public Project Tracker — Summary',
  columns: [
    { header: 'Project ID', value: p => p.id, width: 14 },
    { header: 'Name', value: p => p.name, width: 40 },
    { header: 'Sector', value: p => p.sector },
    { header: 'Type', value: p => p.projectType, width: 24 },
    { header: 'LGA', value: p => p.lga },
    { header: 'Funder', value: p => p.funder, width: 22 },
    { header: 'Budget (₦)', value: p => p.estimatedCost, money: true, width: 16 },
    { header: 'Released (₦)', value: p => p.amountReleased, money: true, width: 16 },
    { header: 'Spent (₦)', value: p => p.amountSpent, money: true, width: 16 },
    { header: 'Progress (%)', value: p => p.progressPercent },
    { header: 'Status', value: p => p.currentStatus },
    { header: 'Verification', value: p => p.latestVerification ?? 'Not yet verified', width: 16 },
  ],
};

export const updateExport: ExportSpec<MonthlyUpdate> = {
  name: 'monthly-updates',
  title: 'Monthly Progress Updates',
  columns: [
    { header: 'Update ID', value: u => u.id, width: 22 },
    { header: 'Project ID', value: u => u.projectId, width: 14 },
    { header: 'Month', value: u => u.reportingMonth },
    { header: 'Officer', value: u => u.officer, width: 20 },
    { header: 'Status', value: u => u.currentStatus },
    { header: 'Progress (%)', value: u => u.progressPercent },
    { header: 'Released to Date (₦)', value: u => u.amountReleasedToDate, money: true, width: 18 },
    { header: 'Spent to Date (₦)', value: u => u.amountSpentToDate, money: true, width: 18 },
    { header: 'People Reached', value: u => u.peopleReached },
    { header: 'Women & Girls', value: u => u.womenGirlsReached },
    { header: 'PWD', value: u => u.pwdReached },
    { header: 'Activities', value: u => u.activitiesCompleted, width: 40 },
    { header: 'Main Result', value: u => u.mainResult, width: 30 },
    { header: 'Main Challenge', value: u => u.mainChallenge, width: 30 },
    { header: 'Next Action', value: u => u.nextAction, width: 30 },
    { header: 'Verified', value: u => u.isVerified },
    { header: 'Version', value: u => u.version ?? 1 },
    { header: 'Publication', value: u => u.publicationStatus },
  ],
};

export const verificationExport: ExportSpec<Verification> = {
  name: 'verifications',
  title: 'Field Verification Records',
  columns: [
    { header: 'Verification ID', value: v => v.id, width: 18 },
    { header: 'Project ID', value: v => v.projectId, width: 14 },
    { header: 'Date', value: v => v.verificationDate },
    { header: 'Verifier', value: v => v.verifierName, width: 20 },
    { header: 'Method', value: v => v.method },
    { header: 'Result', value: v => v.result },
    { header: 'Physical Progress (%)', value: v => v.physicalProgressPercent },
    { header: 'Financial Info Sighted', value: v => v.financialInfoSighted },
    { header: 'Quality Acceptable', value: v => v.qualityAcceptable },
    { header: 'Community Consulted', value: v => v.communityMembersConsulted },
    { header: 'Key Gap / Concern', value: v => v.keyGapConcern, width: 30 },
    { header: 'Corrective Action', value: v => v.correctiveActionRequired, width: 30 },
    { header: 'Evidence', value: v => [v.evidenceReference, ...(v.evidenceFiles ?? []).map(f => f.name)].filter(Boolean).join('; '), width: 30 },
    { header: 'Publication', value: v => v.publicationStatus },
  ],
};

/** Rows come from feedback.list, which never contains safeguarding cases. */
export const feedbackExport: ExportSpec<Feedback> = {
  name: 'feedback',
  title: 'Community Feedback',
  columns: [
    { header: 'Feedback ID', value: f => f.id, width: 14 },
    { header: 'Date', value: f => f.dateReceived },
    { header: 'Project ID', value: f => f.projectId, width: 14 },
    { header: 'LGA', value: f => f.lga },
    { header: 'Community', value: f => f.community },
    { header: 'Source Group', value: f => f.sourceGroup },
    { header: 'Category', value: f => f.category, width: 18 },
    { header: 'Priority', value: f => f.priority },
    { header: 'Summary', value: f => f.summary, width: 40 },
    { header: 'Consent (anonymous use)', value: f => f.consentToUseAnonymously },
    { header: 'Assigned To', value: f => f.assignedTo, width: 20 },
    { header: 'Action / Referral', value: f => f.actionTaken, width: 30 },
    { header: 'Case Status', value: f => f.caseStatus },
    { header: 'Date Closed', value: f => f.dateClosed },
    { header: 'Public Response', value: f => f.publicResponse, width: 30 },
  ],
};

export const commitmentExport: ExportSpec<Commitment> = {
  name: 'commitments',
  title: 'Stakeholder Commitments',
  columns: [
    { header: 'Commitment ID', value: c => c.id, width: 14 },
    { header: 'Date Made', value: c => c.dateMade },
    { header: 'Project ID', value: c => c.projectId, width: 14 },
    { header: 'Institution', value: c => c.institution, width: 26 },
    { header: 'Stakeholder', value: c => c.stakeholder, width: 20 },
    { header: 'Commitment', value: c => c.commitmentMade, width: 40 },
    { header: 'Responsible', value: c => c.responsiblePerson, width: 20 },
    { header: 'Due Date', value: c => c.dueDate },
    { header: 'Status', value: c => c.status },
    { header: 'Progress Note', value: c => c.progressNote, width: 30 },
    { header: 'Last Follow-up', value: c => c.lastFollowUp },
    { header: 'Next Follow-up', value: c => c.nextFollowUp },
    { header: 'Closure Evidence', value: c => [c.closureEvidence, ...(c.evidenceFiles ?? []).map(f => f.name)].filter(Boolean).join('; '), width: 30 },
    { header: 'Public Update', value: c => c.publicUpdate, width: 30 },
    { header: 'Publication', value: c => c.publicationStatus },
  ],
};

export const auditExport: ExportSpec<AuditEntry> = {
  name: 'audit-log',
  title: 'Audit Log',
  columns: [
    { header: 'Timestamp', value: a => a.timestamp, width: 22 },
    { header: 'User', value: a => a.user, width: 20 },
    { header: 'Role', value: a => a.role, width: 18 },
    { header: 'Action', value: a => a.action, width: 30 },
    { header: 'Entity', value: a => a.entity },
    { header: 'Record ID', value: a => a.entityId, width: 22 },
    { header: 'Note', value: a => a.note, width: 30 },
    { header: 'Changes', value: a => a.changes?.map(c => `${c.field}: ${cellText(c.from)} → ${cellText(c.to)}`).join('; '), width: 50 },
  ],
};
