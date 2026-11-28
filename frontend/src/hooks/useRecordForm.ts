import { useState } from 'react';
import { isApiError, errorMessage } from '../services';
import type { FieldErrors, ValidationResult } from '../validation';

/**
 * Form state + validation + submit handling shared by every record form.
 * Errors appear after the first submit attempt and then update live;
 * warnings show immediately. Field errors returned by the server (422)
 * are shown against the matching fields.
 */
export function useRecordForm<T extends object>(initial: T, validate: (value: T) => ValidationResult) {
  const [form, setForm] = useState<T>(initial);
  const [attempted, setAttempted] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const result = validate(form);
  const errors: FieldErrors = { ...(attempted ? result.errors : {}), ...serverErrors };

  const set = <K extends keyof T>(key: K, value: T[K]) => {
    setForm(f => ({ ...f, [key]: value }));
    setFormError(null);
    if (serverErrors[key as string]) {
      setServerErrors(prev => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  };

  const submit = async (save: (value: T) => Promise<unknown>): Promise<boolean> => {
    setAttempted(true);
    setFormError(null);
    if (Object.keys(result.errors).length) {
      setFormError('Please fix the highlighted fields.');
      return false;
    }
    setSaving(true);
    try {
      await save(form);
      return true;
    } catch (e) {
      if (isApiError(e) && e.fieldErrors) setServerErrors(e.fieldErrors);
      setFormError(errorMessage(e));
      return false;
    } finally {
      setSaving(false);
    }
  };

  return { form, set, setForm, errors, warnings: result.warnings, saving, formError, submit };
}
