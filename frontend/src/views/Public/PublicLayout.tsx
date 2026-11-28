import { Link, Outlet } from 'react-router-dom';
import { LogIn, LayoutDashboard } from 'lucide-react';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useAuth } from '../../context/AuthContext';

/** Shell for the citizen-facing site. Works without signing in. */
export function PublicLayout() {
  const { user } = useAuth();
  return (
    <div className="public-shell">
      <header className="public-header">
        <Link to="/public" className="public-brand">
          <span className="public-brand-name">Gani da Ido</span>
          <span className="public-brand-sub">Eyes on the Ground · Kaduna public project tracker</span>
        </Link>
        <div className="public-header-actions">
          <ThemeToggle compact />
          {user
            ? <Link to="/" className="btn btn-secondary btn-sm"><LayoutDashboard size={14} /> Back to portal</Link>
            : <Link to="/" className="btn btn-ghost btn-sm"><LogIn size={14} /> Staff sign in</Link>}
        </div>
      </header>
      <main className="public-main">
        <Outlet />
      </main>
      <footer className="public-footer">
        Published by e-CAPH under the PAF-GSE Kaduna Project, with support from Malala Fund.
        Only approved, published information is shown. Personal details and safeguarding cases are never published.
      </footer>
    </div>
  );
}
