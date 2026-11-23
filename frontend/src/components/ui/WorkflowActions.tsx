import { useAuth } from '../../context/AuthContext';
import { useDataStore } from '../../store/DataStore';
import type { PublicationStatus } from '../../types';
import { PublicationBadge } from './StatusBadge';

interface Props {
  entity: 'project' | 'update' | 'verification';
  id: string;
  current: PublicationStatus;
}

const TRANSITIONS: Record<PublicationStatus, { next: PublicationStatus; label: string; requiredAction: string }[]> = {
  Draft: [{ next: 'Review', label: 'Submit for Review', requiredAction: 'workflow:submit-review' }],
  Review: [
    { next: 'Approved', label: 'Approve', requiredAction: 'workflow:approve' },
    { next: 'Rejected', label: 'Reject', requiredAction: 'workflow:reject' },
  ],
  Approved: [{ next: 'Published', label: 'Publish', requiredAction: 'workflow:publish' }],
  Rejected: [{ next: 'Draft', label: 'Return to Draft', requiredAction: 'workflow:submit-review' }],
  Published: [],
};

export function WorkflowActions({ entity, id, current }: Props) {
  const { can, user } = useAuth();
  const { dispatch } = useDataStore();

  const transitions = TRANSITIONS[current] ?? [];
  const available = transitions.filter(t => can(t.requiredAction as Parameters<typeof can>[0]));

  if (available.length === 0) return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <PublicationBadge status={current} />
      {current !== 'Published' && <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>No workflow actions available for your role</span>}
    </div>
  );

  const handleTransition = (next: PublicationStatus) => {
    const now = new Date().toISOString();
    dispatch({
      type: 'SET_PUBLICATION_STATUS',
      entity, id, status: next,
      audit: { createdBy: user!.name, createdAt: now, updatedAt: now },
    });
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <PublicationBadge status={current} />
      {available.map(t => (
        <button
          key={t.next}
          className={`btn ${t.next === 'Rejected' ? 'btn-secondary' : 'btn-primary'}`}
          style={{ fontSize: 13, padding: '5px 12px' }}
          onClick={() => handleTransition(t.next)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
