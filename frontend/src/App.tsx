import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { Sidebar, useNavItems } from './components/layout/Sidebar';
import { RequirePermission, DataStatus } from './components/layout/Guards';
import { ThemeProvider, ThemeToggle } from './components/ui/ThemeToggle';
import { ToastProvider } from './components/ui/Toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataStoreProvider } from './store/DataStore';
import { Dashboard } from './views/Dashboard';
import { LgaDashboard } from './views/Dashboard/LgaDashboard';
import { PublicDashboard } from './views/Dashboard/PublicDashboard';
import { PublicLayout } from './views/Public/PublicLayout';
import { PublicProjectDetail } from './views/Public/PublicProjectDetail';
import { Projects } from './views/Projects';
import { ProjectDetail } from './views/Projects/ProjectDetail';
import { Updates } from './views/Updates';
import { VerificationList } from './views/Verification';
import { FeedbackList } from './views/Feedback';
import { CommitmentsList } from './views/Commitments';
import { MobileAppDemo } from './views/MobileApp';
import { AuditLog } from './views/AuditLog';
import { ReviewQueue } from './views/Review';
import { SafeguardingRegister } from './views/Safeguarding';
import { ReferralRegister } from './views/Referrals';
import { ReferralReportPage } from './views/Referrals/Report';
import { AdminSettings } from './views/Admin';
import { PublicLgaDashboard } from './views/Public/PublicLgaDashboard';
import { PublicFeedback } from './views/Public/PublicFeedback';
import { LandingPage } from './views/Landing';
import LoginScreen from './views/Auth/LoginScreen';

function MobileNav() {
  const items = useNavItems().flatMap(s => s.items).filter(i => i.to !== '/public');
  return (
    <nav className="mobile-bottomnav" aria-label="Main">
      <div style={{ display: 'flex', overflowX: 'auto', padding: '8px 4px 12px' }}>
        {items.map(({ to, icon: Icon, end, label }) => (
          <NavLink key={to} to={to} end={end} aria-label={label} className={({ isActive }) => `mobile-nav-link${isActive ? ' active' : ''}`}>
            <Icon size={22} />
            <span>{label.split(' ')[0]}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function StaffApp() {
  const { user, logout, restoring } = useAuth();

  if (restoring) return <div className="splash">Gani da Ido…</div>;
  // Signed out: /login and any staff link show sign-in, keeping the address.
  if (!user) return <LoginScreen />;

  return (
    <div className="app-shell">
      <Sidebar onLogout={logout} />
      <main className="main-content">
        <div className="topbar">
          <div className="topbar-brand" style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15, flex: 1 }}>Gani da Ido</div>
          <div style={{ flex: 1 }} />
          <ThemeToggle compact />
        </div>
        <DataStatus />
        <Routes>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/lga-dashboard" element={<LgaDashboard />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/updates" element={<Updates />} />
          <Route path="/verification" element={<VerificationList />} />
          <Route path="/feedback" element={<FeedbackList />} />
          <Route path="/commitments" element={<CommitmentsList />} />
          <Route path="/review" element={<ReviewQueue />} />
          <Route path="/referrals/report" element={<RequirePermission action="view:referral-reports"><ReferralReportPage /></RequirePermission>} />
          <Route path="/referrals" element={<RequirePermission action="manage:referrals"><ReferralRegister /></RequirePermission>} />
          <Route path="/safeguarding" element={<RequirePermission action="view:safeguarding-admin"><SafeguardingRegister /></RequirePermission>} />
          <Route path="/audit" element={<RequirePermission action="view:audit"><AuditLog /></RequirePermission>} />
          <Route path="/admin" element={<RequirePermission action="manage:users"><AdminSettings /></RequirePermission>} />
          <Route path="/mobile" element={<RequirePermission action={['create:update', 'manage:referrals']}><MobileAppDemo /></RequirePermission>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
      <MobileNav />
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <DataStoreProvider>
            <BrowserRouter>
              <Routes>
                {/* Public site — no sign-in, published data only */}
                <Route path="/public" element={<PublicLayout />}>
                  <Route index element={<PublicDashboard />} />
                  <Route path="lga-dashboard" element={<PublicLgaDashboard />} />
                  <Route path="feedback" element={<PublicFeedback />} />
                  <Route path="projects/:id" element={<PublicProjectDetail />} />
                </Route>
                <Route path="/" element={<LandingPage />} />
                <Route path="/*" element={<StaffApp />} />
              </Routes>
            </BrowserRouter>
          </DataStoreProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
