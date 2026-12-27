import { ChevronLeft } from 'lucide-react';

export function MobileHeader({ title, step, totalSteps, onBack }: { title: string; step?: number; totalSteps?: number; onBack?: () => void }) {
  return (
    <div style={{
      padding: '44px 16px 12px',
      background: 'var(--a-500)',
      color: '#fff',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        {onBack && (
          <button onClick={onBack} style={{ color: '#fff', background: 'rgba(255,255,255,0.15)', border: 'none', borderRadius: '50%', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
            <ChevronLeft size={18} />
          </button>
        )}
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 10, opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 500 }}>Gani da Ido</div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 17 }}>{title}</div>
        </div>
      </div>
      {step !== undefined && totalSteps !== undefined && (
        <div>
          <div style={{ display: 'flex', gap: 4 }}>
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div key={i} style={{
                flex: 1, height: 3, borderRadius: 2,
                background: i <= step ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.3)',
                transition: 'background 0.2s',
              }} />
            ))}
          </div>
          <div style={{ fontSize: 11, opacity: 0.75, marginTop: 4 }}>Step {step + 1} of {totalSteps}</div>
        </div>
      )}
    </div>
  );
}

export function MobileBtn({ children, onClick, variant = 'primary', disabled = false }: {
  children: React.ReactNode; onClick?: () => void; variant?: 'primary' | 'ghost'; disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        width: '100%', minHeight: 52, borderRadius: 12,
        fontSize: 15, fontWeight: 600, fontFamily: 'var(--font-ui)',
        cursor: disabled ? 'default' : 'pointer',
        background: variant === 'primary' ? (disabled ? 'var(--n-300)' : 'var(--a-500)') : 'transparent',
        color: variant === 'primary' ? '#fff' : 'var(--a-500)',
        border: variant === 'ghost' ? '2px solid var(--a-500)' : 'none',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        transition: 'background 0.12s',
      }}
    >
      {children}
    </button>
  );
}
