import { useRef, useState } from 'react';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'video/mp4'];
const MAX_MB = 10;

interface Props {
  refId: string;
  label?: string;
}

export function EvidenceUpload({ refId, label = 'Evidence files' }: Props) {
  const { state, dispatch } = useDataStore();
  const { user } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const files = state.evidence[refId] ?? [];

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || !user) return;
    setError('');
    Array.from(fileList).forEach(file => {
      if (!ALLOWED_TYPES.includes(file.type)) {
        setError(`${file.name}: unsupported file type (allow: JPG, PNG, WebP, PDF, MP4)`);
        return;
      }
      if (file.size > MAX_MB * 1024 * 1024) {
        setError(`${file.name}: file exceeds ${MAX_MB} MB limit`);
        return;
      }
      const reader = new FileReader();
      reader.onload = e => {
        dispatch({
          type: 'ADD_EVIDENCE',
          refId,
          file: { name: file.name, size: file.size, type: file.type, dataUrl: e.target?.result as string },
          audit: { createdBy: user.name, createdAt: new Date().toISOString() },
        });
      };
      reader.readAsDataURL(file);
    });
  };

  return (
    <div>
      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6, color: 'var(--text-secondary)' }}>
        {label}
      </label>
      <div
        onClick={() => inputRef.current?.click()}
        onDrop={e => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
        onDragOver={e => e.preventDefault()}
        style={{
          border: '2px dashed var(--border-subtle)', borderRadius: 'var(--radius-md)',
          padding: '16px', textAlign: 'center', cursor: 'pointer',
          color: 'var(--text-tertiary)', fontSize: 13,
          transition: 'border-color 0.15s',
        }}
      >
        Click or drag files here · JPG, PNG, PDF, MP4 · max {MAX_MB} MB
        <input ref={inputRef} type="file" multiple accept={ALLOWED_TYPES.join(',')} style={{ display: 'none' }} onChange={e => handleFiles(e.target.files)} />
      </div>
      {error && <p style={{ color: 'var(--color-error)', fontSize: 12, marginTop: 4 }}>{error}</p>}
      {files.length > 0 && (
        <ul style={{ margin: '8px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {files.map((f, i) => (
            <li key={i} style={{ fontSize: 12, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>📎</span>
              <span>{f.name}</span>
              <span style={{ color: 'var(--text-tertiary)' }}>({(f.size / 1024).toFixed(0)} KB)</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
