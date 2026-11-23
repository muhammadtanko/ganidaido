import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types';

const DEMO_USERS: { name: string; role: UserRole; email: string; description: string }[] = [
  { name: 'Amina Ibrahim', role: 'Administrator', email: 'admin@ecaph.org', description: 'Full access — all modules, approve & publish' },
  { name: 'Bello Musa', role: 'Data Entry', email: 'data@ecaph.org', description: 'Enter & edit projects, updates, feedback, commitments' },
  { name: 'Fatima Yusuf', role: 'Verifier', email: 'verifier@ecaph.org', description: 'Create & edit field verification records' },
  { name: 'Garba Aliyu', role: 'Approver', email: 'approver@ecaph.org', description: 'Approve, reject, and publish records' },
  { name: 'Hauwa Sani', role: 'Community Focal', email: 'focal@ecaph.org', description: 'Log community feedback only' },
  { name: 'Idris Kabir', role: 'Advocacy Lead', email: 'advocacy@ecaph.org', description: 'Manage stakeholder commitments' },
];

export default function LoginScreen() {
  const { login } = useAuth();
  const [selected, setSelected] = useState<string | null>(null);

  const handleLogin = () => {
    const user = DEMO_USERS.find(u => u.email === selected);
    if (user) login(user);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--surface-page)', padding: '24px' }}>
      <div style={{ width: '100%', maxWidth: '480px' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '8px' }}>
            <span style={{ fontSize: '24px' }}>👁️</span>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '22px', color: 'var(--accent-default)', letterSpacing: '-0.3px' }}>Gani da Ido</span>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: 0 }}>
            e-CAPH / PAF-GSE Kaduna Project — Internal Portal
          </p>
        </div>

        <div className="card" style={{ padding: '24px' }}>
          <h2 style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: 600 }}>Sign in to continue</h2>
          <p style={{ margin: '0 0 20px', color: 'var(--text-secondary)', fontSize: '13px' }}>
            Demo mode — select your role to access the internal dashboard.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
            {DEMO_USERS.map(u => (
              <button
                key={u.email}
                onClick={() => setSelected(u.email)}
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: '12px', textAlign: 'left',
                  padding: '12px 14px', borderRadius: 'var(--radius-md)',
                  border: selected === u.email ? '2px solid var(--accent-default)' : '1px solid var(--border-subtle)',
                  background: selected === u.email ? 'var(--accent-tint)' : 'var(--surface-card)',
                  cursor: 'pointer', transition: 'all 0.15s',
                }}
              >
                <div style={{
                  width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
                  background: 'var(--accent-default)', color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 700, fontSize: '14px',
                }}>
                  {u.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)' }}>{u.name}</div>
                  <div style={{ fontSize: '12px', color: 'var(--accent-default)', fontWeight: 500 }}>{u.role}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>{u.description}</div>
                </div>
              </button>
            ))}
          </div>

          <button
            className="btn btn-primary"
            style={{ width: '100%', padding: '10px', fontSize: '15px' }}
            disabled={!selected}
            onClick={handleLogin}
          >
            Enter Portal
          </button>
        </div>

        <p style={{ textAlign: 'center', fontSize: '12px', color: 'var(--text-tertiary)', marginTop: '16px' }}>
          Funded by Malala Fund · Kaduna State, Nigeria
        </p>
      </div>
    </div>
  );
}
