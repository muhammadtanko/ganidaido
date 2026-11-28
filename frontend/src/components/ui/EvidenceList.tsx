import { useState } from 'react';
import { Paperclip, ShieldCheck, AlertTriangle } from 'lucide-react';
import { api, errorMessage } from '../../services';
import type { EvidenceFile } from '../../types';
import { useToast } from './Toast';

/** Read-only list of attached files; clicking one opens it via the evidence service. */
export function EvidenceList({ files, reference }: { files?: EvidenceFile[]; reference?: string }) {
  const toast = useToast();
  const [opening, setOpening] = useState<string | null>(null);
  const list = files ?? [];

  if (!list.length && !reference) return <span className="text-muted">No evidence attached</span>;

  const open = async (f: EvidenceFile) => {
    setOpening(f.id);
    try {
      const url = await api.evidence.url(f.id);
      window.open(url, '_blank', 'noopener');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setOpening(null);
    }
  };

  return (
    <div>
      {reference && <div style={{ fontSize: 13, marginBottom: list.length ? 6 : 0 }}>Reference: <strong>{reference}</strong></div>}
      {list.length > 0 && (
        <ul className="file-list">
          {list.map(f => (
            <li key={f.id}>
              <Paperclip size={13} />
              <button type="button" className="link-btn" onClick={() => open(f)} disabled={opening === f.id}>
                {opening === f.id ? 'Opening…' : f.name}
              </button>
              <span className="file-meta">by {f.uploadedBy}</span>
              {f.metadataStripped
                ? <span className="file-meta" title="Location and camera data removed"><ShieldCheck size={12} /> cleaned</span>
                : f.type.startsWith('image/') ? null
                : <span className="file-meta" title="PDFs and videos are not cleaned automatically — check before publishing"><AlertTriangle size={12} /> check metadata</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
