import { useState } from 'react';
import { History } from 'lucide-react';
import { api, errorMessage } from '../../services';
import { useAuth } from '../../context/AuthContext';
import { formatDateTime } from '../../utils/format';
import type { AuditEntry } from '../../types';

const show = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v));

/** Change history for one record, loaded on demand. Only roles with view:audit see it. */
export function RecordHistory({ entityId }: { entityId: string }) {
  const { can } = useAuth();
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!can('view:audit')) return null;

  const load = async () => {
    setLoading(true);
    try { setEntries(await api.audit.list({ entityId })); }
    catch (e) { setError(errorMessage(e)); }
    finally { setLoading(false); }
  };

  if (!entries) {
    return (
      <div style={{ marginTop: 16 }}>
        <button type="button" className="btn btn-ghost btn-sm" onClick={load} disabled={loading}>
          <History size={14} /> {loading ? 'Loading history…' : 'Show change history'}
        </button>
        {error && <div className="field-error">{error}</div>}
      </div>
    );
  }

  return (
    <section className="detail-section">
      <h3 className="detail-section-title">Change history</h3>
      {entries.length === 0 ? <div className="text-muted" style={{ fontSize: 13 }}>No changes recorded in this system yet (seed record).</div> : (
        <ol className="history-list">
          {entries.map(e => (
            <li key={e.id}>
              <div className="history-head">
                <strong>{e.action}</strong>
                <span className="text-muted">{e.user} · {formatDateTime(e.timestamp)}</span>
              </div>
              {e.note && <div className="history-note">{e.note}</div>}
              {e.changes && e.changes.length > 0 && (
                <ul className="history-changes">
                  {e.changes.map(c => (
                    <li key={c.field}><code>{c.field}</code>: <span className="strike">{show(c.from)}</span> → {show(c.to)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
