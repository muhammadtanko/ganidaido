import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicNav } from '../../components/layout/PublicNav';
import { useAuth } from '../../context/AuthContext';
import { IS_MOCK, errorMessage } from '../../services';
import type { UserRole } from '../../types';

/** Demo accounts for quick sign-in in mock mode. Shown only when VITE_USE_MOCK is on. */
const DEMO_ACCOUNTS: { name: string; role: UserRole; email: string; description: string }[] = [
  { name: 'Amina Ibrahim', role: 'Administrator', email: 'admin@ecaph.org', description: 'Everything, incl. users, audit log, safeguarding' },
  { name: 'Bello Musa', role: 'Data Entry', email: 'data@ecaph.org', description: 'Projects, monthly updates, feedback, commitments' },
  { name: 'Fatima Yusuf', role: 'Verifier', email: 'verifier@ecaph.org', description: 'Field verification records' },
  { name: 'Garba Aliyu', role: 'Approver', email: 'approver@ecaph.org', description: 'Approve, reject and publish' },
  { name: 'Hauwa Sani', role: 'Community Focal', email: 'focal@ecaph.org', description: 'Community feedback and referrals' },
  { name: 'Idris Kabir', role: 'Advocacy Lead', email: 'advocacy@ecaph.org', description: 'Stakeholder commitments' },
];

/** Staff sign-in page (and demo accounts in mock mode). */
export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signIn = async (e?: React.FormEvent, override?: { email: string; password: string }) => {
    e?.preventDefault();
    const creds = override ?? { email, password };
    if (!creds.email.trim() || !creds.password) { setError('Enter your email and password.'); return; }
    setBusy(true);
    setError(null);
    try { await login(creds.email, creds.password); }
    catch (err) { setError(errorMessage(err)); setBusy(false); }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-page)' }}>
    <PublicNav />
    <div className="login-page" style={{ flex: 1, minHeight: 0 }}>
    <div className="login-col">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Link to="/"><img src="/e-CAPH%20%20Logo(Transparent).png" alt="e-CAPH" style={{ width: 84, height: 84, background: '#fff', borderRadius: 16 }} /></Link>
          <div className="login-brand">Gani da Ido</div>
          <p className="text-secondary" style={{ fontSize: 14, margin: '4px 0 0' }}>e-CAPH · PAF-GSE Kaduna Project — staff portal</p>
        </div>
        <form className="card" style={{ padding: 24 }} onSubmit={signIn} noValidate>
          <h2 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 600 }}>Staff sign in</h2>
          <div className="form-group">
            <label className="form-label" htmlFor="email">Email</label>
            <input id="email" className="form-input" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <input id="password" className="form-input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          {error && <div className="alert alert-error" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', minHeight: 44 }} disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {IS_MOCK && (
          <div className="card" style={{ padding: 16, marginTop: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Demo accounts</div>
            <p className="form-helper" style={{ margin: '0 0 10px' }}>Mock backend — every account uses the password <code>demo</code>. Pick a role to sign in.</p>
            <div className="demo-accounts">
              {DEMO_ACCOUNTS.map(u => (
                <button key={u.email} type="button" className="demo-account" disabled={busy}
                  onClick={() => { setEmail(u.email); setPassword('demo'); signIn(undefined, { email: u.email, password: 'demo' }); }}>
                  <span className="demo-avatar">{u.name.split(' ').map(n => n[0]).join('')}</span>
                  <span>
                    <span className="demo-role">{u.role}</span>
                    <span className="demo-desc">{u.description}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
    </div>
    </div>
    </div>
  );
}
