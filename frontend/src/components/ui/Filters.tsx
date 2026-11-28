/** Small, consistent filter controls used across list views. */

export function SelectFilter({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: (string | { value: string; label: string })[];
}) {
  return (
    <select className="filter-select" aria-label={label} value={value} onChange={e => onChange(e.target.value)}>
      <option value="">{label}</option>
      {options.map(o => typeof o === 'string'
        ? <option key={o} value={o}>{o}</option>
        : <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/** Reporting-period filter (PRD §6.6). Uses month inputs so it works for both dates and months. */
export function PeriodFilter({ from, to, onChange }: {
  from: string; to: string; onChange: (from: string, to: string) => void;
}) {
  return (
    <div className="period-filter">
      <label>
        <span>From</span>
        <input type="month" className="filter-select" value={from} max={to || undefined} onChange={e => onChange(e.target.value, to)} />
      </label>
      <label>
        <span>To</span>
        <input type="month" className="filter-select" value={to} min={from || undefined} onChange={e => onChange(from, e.target.value)} />
      </label>
    </div>
  );
}

export function SearchFilter({ value, onChange, placeholder = 'Search…' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <input type="search" className="filter-select filter-search" placeholder={placeholder} aria-label={placeholder} value={value} onChange={e => onChange(e.target.value)} />;
}

export function ClearFilters({ show, onClear }: { show: boolean; onClear: () => void }) {
  if (!show) return null;
  return <button className="btn btn-ghost btn-sm" onClick={onClear}>Clear filters</button>;
}

export const matches = (q: string, ...fields: (string | undefined | null)[]) => {
  if (!q.trim()) return true;
  const needle = q.trim().toLowerCase();
  return fields.some(f => f?.toLowerCase().includes(needle));
};
