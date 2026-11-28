import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useDataStore } from '../../store/DataStore';
import { allowedTransitions, type Transition } from '../../auth/permissions';
import { errorMessage } from '../../services';
import type { EntityKind, PublicationStatus } from '../../types';
import { PublicationBadge } from './StatusBadge';
import { Modal } from './Modal';
import { useToast } from './Toast';

interface Props {
  entity: EntityKind;
  id: string;
  current: PublicationStatus;
  /** Hide the "no actions for your role" hint (e.g. in dense lists). */
  compact?: boolean;
  /** Reason the record can never be published (e.g. safeguarding). */
  lockedReason?: string;
}

export function WorkflowActions({ entity, id, current, compact, lockedReason }: Props) {
  const { user } = useAuth();
  const { actions } = useDataStore();
  const toast = useToast();
  const [busy, setBusy] = useState<PublicationStatus | null>(null);
  const [asking, setAsking] = useState<Transition | null>(null);
  const [note, setNote] = useState('');

  if (lockedReason) {
    return <div className="workflow-row"><span className="text-muted" style={{ fontSize: 12 }}>{lockedReason}</span></div>;
  }

  const available = allowedTransitions(user?.role, current);

  const run = async (t: Transition, reason?: string) => {
    setBusy(t.next);
    try {
      await actions.setPublicationStatus(entity, id, t.next, reason);
      toast(`${id}: ${current} → ${t.next}`);
      setAsking(null);
      setNote('');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(null);
    }
  };

  // Rejecting and unpublishing ask for a reason; it goes in the audit log.
  const needsNote = (t: Transition) => t.next === 'Rejected' || (current === 'Published' && t.next === 'Review');

  return (
    <div className="workflow-row">
      <PublicationBadge status={current} />
      {available.map(t => (
        <button
          key={t.next}
          type="button"
          className={`btn btn-sm ${t.next === 'Rejected' || needsNote(t) ? 'btn-ghost' : 'btn-primary'}`}
          disabled={!!busy}
          onClick={() => (needsNote(t) ? setAsking(t) : run(t))}
        >
          {busy === t.next ? 'Saving…' : t.label}
        </button>
      ))}
      {!available.length && !compact && current !== 'Published' && (
        <span className="text-muted" style={{ fontSize: 12 }}>Waiting on another role</span>
      )}

      {asking && (
        <Modal title={`${asking.label} ${id}`} onClose={() => setAsking(null)}>
          <form onSubmit={e => { e.preventDefault(); if (note.trim()) run(asking, note); }}>
            <label className="form-label" htmlFor="wf-note">Reason (saved in the audit log)</label>
            <textarea id="wf-note" className="form-textarea" rows={3} value={note} onChange={e => setNote(e.target.value)} autoFocus
              placeholder={asking.next === 'Rejected' ? 'What needs to change before this can be approved?' : 'Why is this being taken off the public site?'} />
            <div className="form-footer-actions" style={{ marginTop: 16 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setAsking(null)}>Cancel</button>
              <button type="submit" className="btn btn-danger" disabled={!note.trim() || !!busy}>
                {busy ? 'Saving…' : asking.label}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
