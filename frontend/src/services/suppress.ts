/** Small-number suppression for referral totals, so no one can be picked out. */
export const MIN_CELL = 5;

/** null means hidden. */
export type Count = number | null;
export interface CountSection { title: string; total: Count; rows: { label: string; count: Count }[] }

export function suppressSection(title: string, labels: readonly string[], values: string[]): CountSection {
  const raw = labels.map(label => ({ label, count: values.filter(v => v === label).length }));
  // Under the minimum, even the split between groups is hidden.
  if (values.length < MIN_CELL) return { title, total: null, rows: raw.map(r => ({ label: r.label, count: null })) };

  const hidden = new Set(raw.filter(r => r.count > 0 && r.count < MIN_CELL));
  // The total is shown, so hidden cells must not be recoverable by subtraction: hide more
  // until at least two cells, adding up to the minimum or more, are unknown.
  const rest = raw.filter(r => !hidden.has(r)).sort((a, b) => (a.count || Infinity) - (b.count || Infinity));
  const hiddenSum = () => [...hidden].reduce((n, r) => n + r.count, 0);
  while (hidden.size && rest.length && (hidden.size < 2 || hiddenSum() < MIN_CELL)) hidden.add(rest.shift()!);

  return { title, total: values.length, rows: raw.map(r => ({ label: r.label, count: hidden.has(r) ? null : r.count })) };
}
