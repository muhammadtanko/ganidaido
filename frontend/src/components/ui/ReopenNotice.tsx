import { Info } from 'lucide-react';
import type { PublicationStatus } from '../../types';

/** Shown on edit forms: saving changes to an approved or published record sends it back to Review. */
export function ReopenNotice({ status }: { status?: PublicationStatus }) {
  if (status !== 'Approved' && status !== 'Published') return null;
  return (
    <div className="alert alert-info" style={{ marginBottom: 16 }}>
      <Info size={15} />
      <span>
        This record is <strong>{status}</strong>. Saving changes sends it back to <strong>Review</strong>
        {status === 'Published' ? ' and removes it from the public site until it is approved and published again.' : ' for re-approval.'}
      </span>
    </div>
  );
}
