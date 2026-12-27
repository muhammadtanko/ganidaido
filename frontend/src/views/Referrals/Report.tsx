import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api, errorMessage } from '../../services';
import type { ReferralReport } from '../../services/contract';
import { MIN_CELL, type Count } from '../../services/suppress';
import { ExportMenu } from '../../components/ui/ExportMenu';
import { periods, reportRows, reportSpec } from './reportData';

const show = (n: Count) => n ?? <span className="text-muted">Hidden</span>;

/** Totals only: no case rows ever reach this page. */
export function ReferralReportPage() {
  const [period, setPeriod] = useState('all');
  const [report, setReport] = useState<ReferralReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    setReport(null);
    setError(null);
    api.referrals.report(period)
      .then(r => { if (!stale) setReport(r); })
      .catch(e => { if (!stale) setError(errorMessage(e)); });
    return () => { stale = true; };
  }, [period]);

  const label = periods().find(p => p.value === period)!.label;
  const rows = reportRows(report);

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <Link to="/referrals" className="btn btn-ghost btn-sm"><ArrowLeft size={13} /> Referral Register</Link>
          <h1 className="page-title">Referral Report</h1>
          <p className="page-subtitle">Totals for cases reported: {label}</p>
        </div>
        <div className="page-actions">
          <select className="form-select" style={{ width: 'auto' }} aria-label="Reporting period" value={period} onChange={e => setPeriod(e.target.value)}>
            {periods().map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
          <ExportMenu spec={reportSpec} rows={rows} subtitle={`Demo data · cases reported: ${label} · numbers under ${MIN_CELL} are hidden`} />
        </div>
      </div>

      <div className="alert alert-error" style={{ marginBottom: 20 }}>
        <span>
          Numbers under {MIN_CELL} are hidden, along with any others needed to stop them being worked out.
          Check that a report is approved for sharing before you export it.
        </span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {!report && !error && <p className="text-muted">Loading…</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16, alignItems: 'start' }}>
        {report?.sections.map(s => (
          <div key={s.title} className="table-wrap">
            <table>
              <thead><tr><th>{s.title}</th><th style={{ textAlign: 'right' }}>Number</th></tr></thead>
              <tbody>
                {s.total === null ? (
                  <tr><td colSpan={2} className="td-empty">Fewer than {MIN_CELL}. Hidden.</td></tr>
                ) : <>
                  {s.rows.filter(r => r.count !== 0).map(r => (
                    <tr key={r.label}><td>{r.label}</td><td style={{ textAlign: 'right' }}>{show(r.count)}</td></tr>
                  ))}
                  <tr><td><strong>Total</strong></td><td style={{ textAlign: 'right' }}><strong>{s.total}</strong></td></tr>
                </>}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}
