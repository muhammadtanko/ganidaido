import { Field } from '../../components/ui/FormField';

export function Select({ label, value, options, onChange, error, blank }: {
  label: string; value: string; options: readonly string[]; onChange: (v: string) => void; error?: string; blank?: string;
}) {
  return (
    <Field label={label} error={error}>
      <select className="form-select" aria-label={label} value={value} onChange={e => onChange(e.target.value)}>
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
      <input className="form-input" aria-label={label} type={type} value={value} placeholder={placeholder} maxLength={maxLength} autoComplete="off" onChange={e => onChange(e.target.value)} />
    </Field>
  );
}
