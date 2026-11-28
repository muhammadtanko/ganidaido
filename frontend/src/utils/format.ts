export function formatDate(iso: string | null | undefined, style: 'short' | 'long' = 'short'): string {
  if (!iso) return '—';
  const d = new Date(iso.length === 7 ? `${iso}-01` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: style === 'long' ? 'long' : 'short', year: 'numeric' });
}

export function formatMonth(yyyyMm: string, style: 'short' | 'long' = 'long'): string {
  const d = new Date(`${yyyyMm}-01`);
  if (Number.isNaN(d.getTime())) return yyyyMm;
  return d.toLocaleDateString('en-GB', { month: style, year: 'numeric' });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export const todayIso = () => new Date().toISOString().slice(0, 10);
export const thisMonthIso = () => todayIso().slice(0, 7);

/** True when a date (YYYY-MM-DD or YYYY-MM) falls inside an optional from/to range. */
export function inRange(date: string, from?: string, to?: string): boolean {
  if (!date) return !from && !to;
  const d = date.slice(0, from?.length === 7 || to?.length === 7 ? 7 : 10);
  if (from && d < from) return false;
  if (to && d > to) return false;
  return true;
}

/** Overdue = past its due date and not completed or cancelled, whatever its stored status. */
export function isCommitmentOverdue(c: { status: string; dueDate: string }): boolean {
  if (c.status === 'Completed' || c.status === 'Cancelled') return false;
  return c.status === 'Overdue' || (!!c.dueDate && c.dueDate < todayIso());
}
