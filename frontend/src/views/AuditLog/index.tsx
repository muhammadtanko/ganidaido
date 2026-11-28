import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api, errorMessage } from '../../services';
import { ExportMenu } from '../../components/ui/ExportMenu';
import { SelectFilter, SearchFilter, ClearFilters, matches } from '../../components/ui/Filters';
import { auditExport } from '../../utils/export';
import { formatDateTime } from '../../utils/format';
import type { AuditEntry } from '../../types';

const show = (v: unknown) => (v === null || v === undefined || v === '' ? '—' : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v));

export function AuditLog() {
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [entity, setEntity] = useState('');
  const [user, setUser] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setEntries(await api.audit.list()); } catch (e) { setError(errorMessage(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const all = entries ?? [];
  const entities = [...new Set(all.map(e => e.entity))].sort();
  const users = [...new Set(all.map(e => e.user))].sort();
  const filtered = all.filter(e => (!entity || e.entity === entity) && (!user || e.user === user) && matches(q, e.action, e.entityId, e.note));

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Audit Log</h1>
          <p className="page-subtitle">Every sign-in, change and workflow decision · restricted to Administrators</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost btn-sm" onClick={load}><RefreshCw size={13} /> Refresh</button>
          <ExportMenu spec={auditExport} rows={filtered} />
        </div>
      </div>

      <div className="filter-bar">
        <SearchFilter value={q} onChange={setQ} placeholder="Search action, record ID, note…" />
        <SelectFilter label="All record types" value={entity} onChange={setEntity} options={entities} />
        <SelectFilter label="All users" value={user} onChange={setUser} options={users} />
        <ClearFilters show={!!(q || entity || user)} onClear={() => { setQ(''); setEntity(''); setUser(''); }} />
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="table-wrap">
        <table>
          <thead><tr><th>When</th><th>User</th><th>Action</th><th>Record</th><th>Details</th></tr></thead>
          <tbody>
            {!entries ? <tr><td colSpan={5} className="td-empty">Loading…</td></tr>
              : filtered.length === 0 ? <tr><td colSpan={5} className="td-empty">{all.length ? 'No entries match the filters.' : 'No activity recorded yet.'}</td></tr>
              : filtered.map(e => (
                <tr key={e.id}>
                  <td className="td-mono" style={{ whiteSpace: 'nowrap' }}>{formatDateTime(e.timestamp)}</td>
                  <td><div style={{ fontWeight: 500 }}>{e.user}</div><div className="td-sub">{e.role}</div></td>
                  <td>{e.action}</td>
                  <td><span className="badge badge-blue">{e.entity}</span> <span className="td-mono">{e.entityId}</span></td>
                  <td style={{ maxWidth: 360, fontSize: 12 }}>
                    {e.note && <div>{e.note}</div>}
                    {e.changes && e.changes.length > 0 && (
                      expanded === e.id ? (
                        <ul className="history-changes">
                          {e.changes.map(c => <li key={c.field}><code>{c.field}</code>: <span className="strike">{show(c.from)}</span> → {show(c.to)}</li>)}
                        </ul>
                      ) : (
                        <button className="link-btn" onClick={() => setExpanded(e.id)}>{e.changes.length} field{e.changes.length > 1 ? 's' : ''} changed</button>
                      )
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
