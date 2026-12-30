import { Check, ShieldAlert } from 'lucide-react';
import { MobileBtn } from './ui';

export const screenStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', height: '100%', background: 'var(--bg-page)' };
export const bodyStyle: React.CSSProperties = { flex: 1, overflowY: 'auto', padding: '16px' };
export const footerStyle: React.CSSProperties = { padding: '12px 16px', borderTop: '1px solid var(--border)', background: 'var(--bg-card)' };
export const cardStyle: React.CSSProperties = {
  width: '100%', textAlign: 'left', padding: 14, border: '1.5px solid var(--border)', borderRadius: 10,
  background: 'var(--bg-card)', color: 'var(--text-primary)', fontFamily: 'var(--font-ui)', cursor: 'pointer',
};
export const mutedStyle: React.CSSProperties = { fontSize: 12, color: 'var(--text-secondary)' };

export function DemoNotice() {
  return (
    <div style={{ display: 'flex', gap: 8, padding: '10px 12px', background: 'var(--amber-100)', borderRadius: 8, fontSize: 12, marginBottom: 14 }}>
      <ShieldAlert size={15} style={{ flexShrink: 0, marginTop: 1 }} />
      <span>Demo only: use fictional records. Never enter names, contacts, addresses or what happened.</span>
    </div>
  );
}

export function ErrorBox({ children }: { children: React.ReactNode }) {
  return <div role="alert" style={{ padding: '10px 12px', background: 'var(--red-100)', color: 'var(--red-700)', borderRadius: 8, fontSize: 13, marginBottom: 8 }}>{children}</div>;
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label style={{ display: 'block', marginBottom: 14 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</div>
      {children}
      {error && <div style={{ fontSize: 12, color: 'var(--red-500)', marginTop: 4 }}>{error}</div>}
    </label>
  );
}

const controlStyle: React.CSSProperties = { minHeight: 48, fontSize: 15 };

export function Select({ label, value, options, onChange, error, blank }: {
  label: string; value: string; options: readonly string[]; onChange: (v: string) => void; error?: string; blank?: string;
}) {
  return (
    <Field label={label} error={error}>
      <select className="form-select" style={controlStyle} value={value} onChange={e => onChange(e.target.value)}>
        {blank !== undefined && <option value="">{blank}</option>}
        {options.map(o => <option key={o}>{o}</option>)}
      </select>
    </Field>
  );
}

export function Input({ label, value, onChange, error, type = 'text', placeholder, maxLength }: {
  label: string; value: string; onChange: (v: string) => void; error?: string; type?: string; placeholder?: string; maxLength?: number;
}) {
  return (
    <Field label={label} error={error}>
      <input className="form-input" style={controlStyle} type={type} value={value} placeholder={placeholder} maxLength={maxLength} autoComplete="off" onChange={e => onChange(e.target.value)} />
    </Field>
  );
}

export function FormFooter({ errors, failure, saving, onSubmit, label }: {
  errors: Record<string, string>; failure: string | null; saving: boolean; onSubmit: () => void; label: string;
}) {
  return (
    <div style={footerStyle}>
      {failure && <ErrorBox>{failure}</ErrorBox>}
      {Object.keys(errors).length > 0 && <ErrorBox>Please fix the highlighted fields.</ErrorBox>}
      <MobileBtn onClick={onSubmit} disabled={saving}><Check size={18} /> {saving ? 'Saving…' : label}</MobileBtn>
    </div>
  );
}

export function CheckList({ label, values, options, onChange, error }: {
  label: string; values: readonly string[]; options: readonly string[]; onChange: (v: string[]) => void; error?: string;
}) {
  const toggle = (o: string) => onChange(options.filter(x => (x === o) !== values.includes(x)));
  return (
    <fieldset style={{ border: 0, padding: 0, margin: '0 0 14px' }}>
      <legend style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</legend>
      {options.map(o => (
        <label key={o} style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 40, fontSize: 15 }}>
          <input type="checkbox" style={{ width: 20, height: 20 }} checked={values.includes(o)} onChange={() => toggle(o)} /> {o}
        </label>
      ))}
      {error && <div style={{ fontSize: 12, color: 'var(--red-500)', marginTop: 4 }}>{error}</div>}
    </fieldset>
  );
}
