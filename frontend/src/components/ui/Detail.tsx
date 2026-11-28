/** Shared pieces for record detail views. */
import { formatDate, formatDateTime } from '../../utils/format';

export function DetailField({ label, value, full }: { label: string; value: React.ReactNode; full?: boolean }) {
  const empty = value === null || value === undefined || value === '';
  return (
    <div style={full ? { gridColumn: '1 / -1' } : undefined}>
      <div className="detail-field-label">{label}</div>
      <div className="detail-field-value">{empty ? '—' : value}</div>
    </div>
  );
}

export function DetailSection({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="detail-section">
      {title && <h3 className="detail-section-title">{title}</h3>}
      <div className="detail-grid">{children}</div>
    </section>
  );
}

export function RecordMeta({ record }: {
  record: { createdBy?: string; createdAt?: string; updatedBy?: string; updatedAt?: string; version?: number };
}) {
  return (
    <div className="record-meta">
      {record.createdBy && <span>Created by <strong>{record.createdBy}</strong>{record.createdAt && ` · ${formatDateTime(record.createdAt)}`}</span>}
      {record.updatedBy && record.updatedAt && <span>Last updated by <strong>{record.updatedBy}</strong> · {formatDateTime(record.updatedAt)}</span>}
      {!record.updatedBy && record.updatedAt && <span>Last updated {formatDate(record.updatedAt)}</span>}
      {record.version && record.version > 1 && <span>Version {record.version}</span>}
    </div>
  );
}

export const yesNo = (v: boolean) => (v ? 'Yes' : 'No');
