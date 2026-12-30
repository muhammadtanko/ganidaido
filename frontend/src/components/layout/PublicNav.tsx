import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, LogIn } from 'lucide-react';
import { ThemeToggle } from '../ui/ThemeToggle';
import { useAuth } from '../../context/AuthContext';
import './publicNav.css';

/** The nav bar shared by every page a visitor can see. */
export function PublicNav() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const link = (to: string, label: string, active: boolean) =>
    <Link to={to} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined}>{label}</Link>;
  const tracker = pathname === '/public' || pathname.startsWith('/public/projects');

  return (
    <header className="pnav">
      <Link to="/" className="pnav-brand">
        <span className="pnav-mark"><img src="/e-CAPH%20%20Logo(Transparent).png" alt="" /></span>
        <span>
          <span className="pnav-name">Gani da Ido <span className="pnav-tag">PAF-GSE Kaduna</span></span>
          <span className="pnav-sub">Kaduna Public Project Tracker</span>
        </span>
      </Link>
      <nav className="pnav-links" aria-label="Main">
        {link('/', 'Home', pathname === '/')}
        {link('/public', 'Public tracker', tracker)}
        {link('/public/lga-dashboard', 'LGA performance', pathname === '/public/lga-dashboard')}
        {link('/public/feedback', 'Feedback', pathname === '/public/feedback')}
      </nav>
      <div className="pnav-actions">
        <ThemeToggle compact />
        {user
          ? <Link to="/dashboard" className="btn btn-secondary btn-sm"><LayoutDashboard size={14} /> Back to portal</Link>
          : pathname !== '/login' && <Link to="/login" className="btn btn-secondary btn-sm"><LogIn size={14} /> Staff sign in</Link>}
      </div>
    </header>
  );
}
