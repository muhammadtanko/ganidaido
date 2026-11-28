import { useEffect, useRef, useState } from 'react';
import { Download, ChevronDown } from 'lucide-react';
import { exportRows, type ExportFormat, type ExportSpec } from '../../utils/export';
import { errorMessage } from '../../services';
import { useToast } from './Toast';

const FORMATS: { format: ExportFormat; label: string }[] = [
  { format: 'xlsx', label: 'Excel (.xlsx)' },
  { format: 'pdf', label: 'PDF report' },
  { format: 'csv', label: 'CSV' },
];

export function ExportMenu<T>({ spec, rows, label = 'Export', subtitle }: {
  spec: ExportSpec<T>; rows: T[]; label?: string; subtitle?: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const run = async (format: ExportFormat) => {
    setOpen(false);
    setBusy(true);
    try {
      await exportRows(format, spec, rows, { subtitle });
    } catch (e) {
      toast(`Export failed: ${errorMessage(e)}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="menu" ref={ref}>
      <button className="btn btn-secondary" onClick={() => setOpen(o => !o)} disabled={busy || rows.length === 0} aria-haspopup="menu" aria-expanded={open}
        title={rows.length === 0 ? 'Nothing to export' : `Export ${rows.length} records`}>
        <Download size={15} /> {busy ? 'Preparing…' : label} <ChevronDown size={14} />
      </button>
      {open && (
        <div className="menu-list" role="menu">
          {FORMATS.map(f => (
            <button key={f.format} role="menuitem" className="menu-item" onClick={() => run(f.format)}>{f.label}</button>
          ))}
          <div className="menu-foot">{rows.length} records (current filters)</div>
        </div>
      )}
    </div>
  );
}
