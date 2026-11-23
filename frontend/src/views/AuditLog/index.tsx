import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';

export function AuditLog() {
  const { state } = useDataStore();
  const { can } = useAuth();

  if (!can('view:internal')) return null;

  const entries = [...state.auditTrail].reverse();

  return (
    <div style={{ padding: '24px 24px 48px' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 700 }}>Audit Log</h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
          All create, update, and workflow actions performed in this session.
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="empty-state">
          <p>No activity recorded yet. Actions you take (creating records, changing workflow status) will appear here.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>User</th>
                <th>Action</th>
                <th>Entity</th>
                <th>ID</th>
              </tr>
            </thead>
            <tbody>
              {entries.map(e => (
                <tr key={e.id}>
                  <td style={{ fontFamily: 'var(--font-data)', fontSize: 12, whiteSpace: 'nowrap' }}>
                    {new Date(e.timestamp).toLocaleString('en-NG', { dateStyle: 'short', timeStyle: 'short' })}
                  </td>
                  <td style={{ fontWeight: 500 }}>{e.user}</td>
                  <td>{e.action}</td>
                  <td><span className="badge badge-blue">{e.entity}</span></td>
                  <td style={{ fontFamily: 'var(--font-data)', fontSize: 12 }}>{e.entityId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
