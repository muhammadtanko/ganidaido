import type { ReferralReport } from '../../services/contract';
import type { Count } from '../../services/suppress';
import type { ExportSpec } from '../../utils/export';

export interface Row { section: string; group: string; count: Count }

export const reportSpec: ExportSpec<Row> = {
  name: 'referral-totals',
  title: 'GBV Referral Totals',
  columns: [
    { header: 'Breakdown', value: r => r.section, width: 30 },
    { header: 'Group', value: r => r.group, width: 34 },
    { header: 'Number', value: r => r.count ?? 'Hidden' },
  ],
};

// Fixed calendar periods, so the list itself says nothing about when cases were reported.
export function periods() {
  const year = new Date().getFullYear();
  return [{ value: 'all', label: 'All time' }, ...[year, year - 1].flatMap(y => [
    { value: String(y), label: String(y) },
    ...[1, 2, 3, 4].map(q => ({ value: `${y}-Q${q}`, label: `${y} quarter ${q}` })),
  ])];
}

export function reportRows(report: ReferralReport | null): Row[] {
  return report?.sections.flatMap(s => [
    { section: s.title, group: 'Total', count: s.total },
    ...s.rows.map(r => ({ section: s.title, group: r.label, count: r.count })),
  ]) ?? [];
}
