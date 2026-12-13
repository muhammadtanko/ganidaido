import { useRef, useState } from 'react';
import { Paperclip, X, ShieldCheck, Upload } from 'lucide-react';
import { api, errorMessage } from '../../services';
import { stripMetadata } from '../../utils/stripMetadata';
import { ALLOWED_EVIDENCE_TYPES, ALLOWED_EVIDENCE_LABEL, MAX_EVIDENCE_MB } from '../../config/evidence';
import type { EvidenceFile } from '../../types';
import { EvidenceList } from './EvidenceList';

interface Props {
  value: EvidenceFile[];
  onChange: (files: EvidenceFile[]) => void;
  label?: string;
  hint?: string;
  error?: string;
  /** Override the globally-allowed MIME types for this specific upload. */
  allowedTypes?: string[];
  /** Human-readable label for the allowed types (shown in the dropzone). */
  allowedLabel?: string;
  /** Lets the parent disable Save while files are still uploading. */
  onBusyChange?: (busy: boolean) => void;
}

const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/**
 * Uploads files through the evidence service as soon as they are picked and
 * reports the resulting metadata to the parent form, which saves it on the record.
 */
export function EvidenceUpload({ value, onChange, label = 'Evidence files', hint, error, allowedTypes, allowedLabel, onBusyChange }: Props) {
  const acceptTypes = allowedTypes ?? ALLOWED_EVIDENCE_TYPES;
  const acceptLabel = allowedLabel ?? ALLOWED_EVIDENCE_LABEL;
  const inputRef = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [uploading, setUploading] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);

  const handleFiles = async (list: FileList | null) => {
    if (!list?.length) return;
    const files = Array.from(list);
    const issues: string[] = [];
    const ok = files.filter(f => {
      if (!acceptTypes.includes(f.type)) { issues.push(`${f.name}: not an allowed type (${acceptLabel})`); return false; }
      if (f.size > MAX_EVIDENCE_MB * 1024 * 1024) { issues.push(`${f.name}: larger than ${MAX_EVIDENCE_MB} MB`); return false; }
      return true;
    });
    setProblems(issues);
    if (!ok.length) return;

    setUploading(ok.map(f => f.name));
    onBusyChange?.(true);
    const added: EvidenceFile[] = [];
    for (const f of ok) {
      try {
        const { file, stripped } = await stripMetadata(f);
        added.push(await api.evidence.upload(file, { metadataStripped: stripped }));
      } catch (e) {
        issues.push(errorMessage(e));
      }
    }
    setUploading([]);
    onBusyChange?.(false);
    setProblems(issues);
    if (added.length) onChange([...value, ...added]);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="form-group form-full">
      <div className="form-label">{label}</div>
      <div
        className={`dropzone${dragging ? ' dropzone-active' : ''}${error ? ' dropzone-error' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
        onDrop={e => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files); }}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
      >
        <Upload size={18} />
        <span>{uploading.length ? `Uploading ${uploading.join(', ')}…` : 'Tap to choose files, or drag them here'}</span>
        <span className="dropzone-sub">{acceptLabel} · up to {MAX_EVIDENCE_MB} MB each · photo location data is removed automatically</span>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={acceptTypes.join(',')}
          hidden
          onChange={e => handleFiles(e.target.files)}
        />
      </div>
      {error && <div className="field-error" role="alert">{error}</div>}
      {!error && hint && <div className="form-helper">{hint}</div>}
      {problems.map(p => <div key={p} className="field-error">{p}</div>)}
      {value.length > 0 && (
        <ul className="file-list">
          {value.map(f => (
            <li key={f.id}>
              <Paperclip size={13} />
              <span className="file-name">{f.name}</span>
              <span className="file-meta">{kb(f.size)}</span>
              {f.metadataStripped && <span className="file-meta" title="Location and camera data removed"><ShieldCheck size={12} /> cleaned</span>}
              <button type="button" className="icon-btn" aria-label={`Remove ${f.name}`} onClick={() => onChange(value.filter(x => x.id !== f.id))}>
                <X size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export { EvidenceList };
