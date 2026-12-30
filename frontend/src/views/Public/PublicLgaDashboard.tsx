import { useEffect, useState } from 'react';
import { api, errorMessage } from '../../services';
import type { LgaStats } from '../../utils/lgaStats';
import { LgaOverview } from '../Dashboard/LgaOverview';

/** The LGA dashboard for visitors: published records only. */
export function PublicLgaDashboard() {
  const [rows, setRows] = useState<LgaStats[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.public.lgaSummary().then(setRows).catch(e => setError(errorMessage(e)));
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">LGA Performance Dashboard</h1>
        <p className="page-subtitle">How Kaduna State’s 23 local government areas are doing, based on published records only.</p>
      </div>
      {error && <div className="alert alert-error">Could not load LGA performance: {error}</div>}
      {!error && !rows && <p>Loading…</p>}
      {rows && <LgaOverview rows={rows} projectPath="/public/projects" inactiveNote="No published projects for these LGAs yet." />}
    </div>
  );
}
