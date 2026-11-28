import { useCallback, useEffect, useState } from 'react';
import { Lock, RefreshCw } from 'lucide-react';
import { api, errorMessage } from '../../services';
import { PriorityBadge, CaseStatusBadge } from '../../components/ui/StatusBadge';
import { FeedbackForm } from '../Feedback/FeedbackForm';
import { formatDate } from '../../utils/format';
import type { Feedback } from '../../types';

/**
 * Restricted safeguarding referral register (PRD §6.4). Loaded straight from
 * the service on demand and never kept in the shared store, never exported,
 * never published. Every view is recorded in the audit log by the backend.
 */
export function SafeguardingRegister() {
  const [cases, setCases] = useState<Feedback[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Feedback | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try { setCases(await api.feedback.listSafeguarding()); }
    catch (e) { setError(errorMessage(e)); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async (id: string, patch: Parameters<typeof api.feedback.update>[1]) => {
    const updated = await api.feedback.update(id, patch);
    setCases(cs => cs?.map(c => (c.id === id ? updated : c)) ?? null);
    return updated;
  };

  const openCount = cases?.filter(c => c.caseStatus !== 'Closed').length ?? 0;

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title"><Lock size={20} style={{ verticalAlign: -2, marginRight: 6 }} />Safeguarding Register</h1>
          <p className="page-subtitle">Restricted · {cases ? `${cases.length} referrals · ${openCount} open` : 'Loading…'}</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-ghost btn-sm" onClick={load}><RefreshCw size={13} /> Refresh</button>
        </div>
      </div>

      <div className="alert alert-error" style={{ marginBottom: 20 }}>
        <Lock size={15} />
        <span>
          This is a referral tracking record, not an investigation file. Keep details to the minimum needed to make and follow the referral.
          These cases are excluded from every list, dashboard, export and public page, and opening this register is logged.
        </span>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Case</th><th>Received</th><th>Project</th><th>LGA</th><th>Priority</th><th>Referred to</th><th>Action taken</th><th>Status</th></tr>
          </thead>
          <tbody>
            {!cases ? (
              <tr><td colSpan={8} className="td-empty">Loading…</td></tr>
            ) : cases.length === 0 ? (
              <tr><td colSpan={8} className="td-empty">No safeguarding referrals recorded.</td></tr>
            ) : cases.map(c => (
              <tr key={c.id} className="tr-click" onClick={() => setEditing(c)}>
                <td className="td-mono">{c.id}</td>
                <td className="td-mono">{formatDate(c.dateReceived)}</td>
                <td className="td-mono">{c.projectId}</td>
                <td>{c.lga}</td>
                <td><PriorityBadge priority={c.priority} /></td>
                <td>{c.assignedTo || <span className="text-muted">Not yet referred</span>}</td>
                <td style={{ maxWidth: 260 }}><div className="clamp-2" style={{ fontSize: 13 }}>{c.actionTaken || '—'}</div></td>
                <td><CaseStatusBadge status={c.caseStatus} />{c.dateClosed && <div className="td-sub">closed {formatDate(c.dateClosed)}</div>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && <FeedbackForm feedback={editing} onSave={save} onClose={() => setEditing(null)} />}
    </div>
  );
}
