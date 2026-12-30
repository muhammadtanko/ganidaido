import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, FolderOpen, ClipboardList, ShieldCheck, MessageSquare, Handshake, Smartphone, Globe,
  ClipboardCheck, LogOut, Inbox, Lock, Settings, Map, HeartHandshake, type LucideIcon,
} from 'lucide-react';
import { useAuth, type Action } from '../../context/AuthContext';
import { useDataStore } from '../../store/DataStore';
import { IS_MOCK } from '../../services';

export interface NavItem {
  to: string;
  icon: LucideIcon;
  label: string;
  end?: boolean;
  /** Any one of these permissions shows the item. */
  anyOf?: Action[];
}

export const NAV_SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Track',
    items: [
      { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', end: true },
      { to: '/lga-dashboard', icon: Map, label: 'LGA Dashboard' },
      { to: '/projects', icon: FolderOpen, label: 'Project Register' },
      { to: '/updates', icon: ClipboardList, label: 'Monthly Updates' },
      { to: '/verification', icon: ShieldCheck, label: 'Field Verification' },
      { to: '/feedback', icon: MessageSquare, label: 'Community Feedback' },
      { to: '/commitments', icon: Handshake, label: 'Commitments' },
    ],
  },
  {
    label: 'Oversight',
    items: [
      { to: '/review', icon: Inbox, label: 'Review Queue', anyOf: ['workflow:approve', 'workflow:publish', 'workflow:submit-review'] },
      { to: '/referrals', icon: HeartHandshake, label: 'GBV Referrals', anyOf: ['manage:referrals'] },
      { to: '/safeguarding', icon: Lock, label: 'Safeguarding', anyOf: ['view:safeguarding-admin'] },
      { to: '/audit', icon: ClipboardCheck, label: 'Audit Log', anyOf: ['view:audit'] },
      { to: '/admin', icon: Settings, label: 'Administration', anyOf: ['manage:users', 'manage:reference'] },
    ],
  },
  {
    label: 'Field & public',
    items: [
      { to: '/mobile', icon: Smartphone, label: 'Field Update App', anyOf: ['create:update', 'manage:referrals'] },
      { to: '/public', icon: Globe, label: 'Public Tracker' },
    ],
  },
];

export function useNavItems() {
  const { can } = useAuth();
  return NAV_SECTIONS.map(s => ({ ...s, items: s.items.filter(i => !i.anyOf || i.anyOf.some(a => can(a))) }))
    .filter(s => s.items.length);
}

export function Sidebar({ onLogout }: { onLogout?: () => void }) {
  const { user } = useAuth();
  const { state } = useDataStore();
  const sections = useNavItems();
  const reviewCount = [...state.projects, ...state.updates, ...state.verifications, ...state.feedback, ...state.commitments]
    .filter(r => r.publicationStatus === 'Review').length;

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <img
          src="/e-CAPH%20%20Logo(Transparent).png"
          alt="e-CAPH logo"
          style={{ width: 72, display: 'block', margin: '0 auto 6px' }}
        />
        <div className="sidebar-brand-name">Gani da Ido</div>
        <div className="sidebar-brand-sub">e-CAPH · PAF-GSE Kaduna</div>
      </div>

      <nav className="sidebar-nav">
        {sections.map((section, i) => (
          <div key={section.label}>
            <div className={`sidebar-section-label${i ? ' mt-16' : ''}`}>{section.label}</div>
            {section.items.map(({ to, icon: Icon, label, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}>
                <Icon size={16} />
                <span style={{ flex: 1 }}>{label}</span>
                {to === '/review' && reviewCount > 0 && <span className="nav-count">{reviewCount}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div style={{ padding: '12px 16px 20px', borderTop: '1px solid var(--border)' }}>
        {user && (
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>{user.name}</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{user.role}</div>
          </div>
        )}
        {onLogout && (
          <button onClick={onLogout} title="Sign out" className="btn btn-sm" style={{ padding: '6px 12px', minHeight: 0, width: '100%', background: 'var(--red-500)', color: '#fff', border: 'none', borderRadius: 'var(--r-sm)', display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
            <LogOut size={14} /> Sign out
          </button>
        )}
        <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.5 }}>
          {IS_MOCK ? 'Demo backend · data saved in this browser' : 'Connected to live API'}
        </div>
      </div>
    </aside>
  );
}
