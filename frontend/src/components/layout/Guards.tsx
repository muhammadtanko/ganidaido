import { Link } from 'react-router-dom';
import { Lock, RefreshCw } from 'lucide-react';
import { useAuth, type Action } from '../../context/AuthContext';
import { useDataStore } from '../../store/DataStore';

/** Route guard: renders children only when the signed-in role has the permission. */
export function RequirePermission({ action, children }: { action: Action | Action[]; children: React.ReactNode }) {
  const { can, user } = useAuth();
  if ([action].flat().some(can)) return <>{children}</>;
  return (
    <div className="empty-state" style={{ marginTop: 40 }}>
      <Lock size={28} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
      <div className="empty-state-title">You don't have access to this page</div>
      <div className="empty-state-desc">
        Your role ({user?.role}) cannot open this area. Ask an Administrator if you need access.
      </div>
      <Link to="/dashboard" className="btn btn-secondary btn-sm" style={{ marginTop: 16 }}>Back to dashboard</Link>
    </div>
  );
}

/** Shows a loading or error banner for the shared data store, above page content. */
export function DataStatus() {
  const { loading, error, actions } = useDataStore();
  if (error) {
    return (
      <div className="alert alert-error" style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ flex: 1 }}>Could not load data: {error}</span>
        <button className="btn btn-sm btn-secondary" onClick={() => actions.refresh()}><RefreshCw size={13} /> Retry</button>
      </div>
    );
  }
  if (loading) return <div className="loading-bar" aria-label="Loading" />;
  return null;
}
