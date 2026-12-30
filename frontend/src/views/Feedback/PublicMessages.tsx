import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../../services';
import { formatDate } from '../../utils/format';
import type { PublicMessage } from '../../types';

/** Feedback sent from the public site. Only mounted for roles that handle feedback. */
export function PublicMessages({ filter, hidden }: {
  /** The page's search, LGA and date filters. */
  filter: (m: PublicMessage) => boolean;
  /** Set when a filter these messages have no field for is in use. */
  hidden: boolean;
}) {
  const [items, setItems] = useState<PublicMessage[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setItems(await api.messages.list()); setError(null); }
    catch (e) { setError(errorMessage(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const handle = async (id: string) => {
    try { await api.messages.markHandled(id); await load(); }
    catch (e) { setError(errorMessage(e)); }
  };

  const openPhoto = async (id: string) => {
    try { window.open(await api.messages.photoUrl(id), '_blank', 'noopener'); }
    catch (e) { setError(errorMessage(e)); }
  };

  const fresh = items?.filter(m => m.status === 'New').length ?? 0;

  const shown = hidden ? [] : items?.filter(filter) ?? [];

  return (
    <>
      <div className="section-header">
        <div className="section-title">Messages from the public{fresh > 0 ? ` · ${fresh} new` : ''}</div>
      </div>
      {error && <div className="alert alert-error" style={{ marginBottom: 12 }}>{error}</div>}
      <div className="table-wrap" style={{ marginBottom: 24 }}>
        <table>
          <thead><tr><th>Received</th><th>From</th><th>LGA</th><th>Project</th><th>Feedback</th><th>Status</th></tr></thead>
          <tbody>
            {shown.map(m => (
              <tr key={m.id}>
                <td style={{ whiteSpace: 'nowrap' }}>{formatDate(m.createdAt)}</td>
                <td>
                  <div style={{ fontWeight: 600 }}>{m.name}</div>
                  {m.phone && <div><a href={`tel:${m.phone}`}>{m.phone}</a></div>}
                  {m.email && <div><a href={`mailto:${m.email}`}>{m.email}</a></div>}
                </td>
                <td>{m.lga}</td>
                <td style={{ minWidth: 160, overflowWrap: 'anywhere' }}>
                  {m.projectId ? <Link to={`/projects/${m.projectId}`}>{m.projectName}</Link>
                    : m.otherProject ? <>{m.otherProject}<div className="text-muted">Not in the register</div></>
                    : <span className="text-muted">—</span>}
                </td>
                <td style={{ minWidth: 240, overflowWrap: 'anywhere' }}>
                  <div style={{ whiteSpace: 'pre-wrap' }}>{m.message}</div>
                  {!!m.photos?.length && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                      {m.photos.map((p, i) => <button key={p.id} className="btn btn-secondary btn-sm" onClick={() => openPhoto(p.id)}>Photo {i + 1}</button>)}
                    </div>
                  )}
                </td>
                <td>
                  {m.status === 'New'
                    ? <button className="btn btn-secondary btn-sm" onClick={() => handle(m.id)}>Mark handled</button>
                    : <span className="text-muted">Handled by {m.handledBy}</span>}
                </td>
              </tr>
            ))}
            {items && !shown.length && (
              <tr><td colSpan={6} className="text-muted">
                {!items.length ? 'No messages yet.'
                  : hidden ? 'Public messages have no category, case status or priority. Clear those filters to see them.'
                  : 'No messages match the current filters.'}
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
