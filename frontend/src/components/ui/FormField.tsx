/**
 * Form building blocks. These live at module level on purpose: a field
 * component declared inside a form's render function is a new component
 * type on every keystroke, which remounts the input and drops focus.
 */
import { AlertTriangle } from 'lucide-react';

interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  warning?: string;
  hint?: string;
  /** Span both columns of a FormGrid. */
  full?: boolean;
  htmlFor?: string;
  children: React.ReactNode;
}

export function Field({ label, required, error, warning, hint, full, htmlFor, children }: FieldProps) {
  return (
    <div className={`form-group${full ? ' form-full' : ''}`}>
      <label className="form-label" htmlFor={htmlFor}>
        {label}{required && <span className="form-required" aria-hidden> *</span>}
      </label>
      {children}
      {error ? <div className="field-error" role="alert">{error}</div>
        : warning ? <div className="field-warning"><AlertTriangle size={12} /> {warning}</div>
        : hint ? <div className="form-helper">{hint}</div> : null}
    </div>
  );
}

export function FormGrid({ children }: { children: React.ReactNode }) {
  return <div className="form-grid">{children}</div>;
}

export function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="form-section">
      <legend>{title}</legend>
      <div className="form-grid">{children}</div>
    </fieldset>
  );
}

interface FooterProps {
  onCancel: () => void;
  submitLabel: string;
  saving?: boolean;
  formError?: string | null;
  disabled?: boolean;
}

export function FormFooter({ onCancel, submitLabel, saving, formError, disabled }: FooterProps) {
  return (
    <div className="form-footer">
      {formError && <div className="alert alert-error" role="alert">{formError}</div>}
      <div className="form-footer-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={saving}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving || disabled}>
          {saving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </div>
  );
}

/** Number input that keeps an empty box empty instead of forcing 0 while typing. */
export function NumberInput({ value, onChange, min = 0, max, step, id }: {
  value: number | undefined; onChange: (v: number) => void; min?: number; max?: number; step?: number; id?: string;
}) {
  return (
    <input
      id={id}
      className="form-input"
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      step={step}
      value={value === undefined || Number.isNaN(value) ? '' : value}
      onChange={e => onChange(e.target.value === '' ? 0 : Number(e.target.value))}
    />
  );
}
