import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield } from 'lucide-react';
import { api, errorMessage } from '../../services';
import { Currency, fmt } from '../../components/ui/Currency';
import { ProjectStatusBadge, VerificationBadge } from '../../components/ui/StatusBadge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ExportMenu } from '../../components/ui/ExportMenu';
import { SelectFilter, SearchFilter, ClearFilters, matches } from '../../components/ui/Filters';
import { BreakdownBar, SECTOR_COLORS, TYPE_COLORS } from './index';
import { publicProjectExport } from '../../utils/export';
import { SECTORS, PROJECT_TYPES, PROJECT_STATUSES } from '../../types';
import type { PublicProject } from '../../types';

/** Citizen-facing dashboard. Reads only from the public endpoints, so it can only ever show published data. */
export function PublicDashboard() {
  const [projects, setProjects] = useState<PublicProject[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [sector, setSector] = useState('');
  const [type, setType] = useState('');
  const [lga, setLga] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    api.public.projects().then(setProjects).catch(e => setError(errorMessage(e)));
  }, []);

  const all = projects ?? [];
  const lgas = [...new Set(all.map(p => p.lga))].sort();
  const filtered = all.filter(p =>
    (!sector || p.sector === sector) && (!type || p.projectType === type) && (!lga || p.lga === lga)
    && (!status || p.currentStatus === status) && matches(q, p.name, p.id, p.leadInstitution, p.ward));

  const cost = filtered.reduce((s, p) => s + p.estimatedCost, 0);
  const released = filtered.reduce((s, p) => s + p.amountReleased, 0);
  const spent = filtered.reduce((s, p) => s + p.amountSpent, 0);
  const verified = filtered.filter(p => p.latestVerification === 'Verified').length;
  const byType = PROJECT_TYPES.map(t => ({
    label: t, count: filtered.filter(p => p.projectType === t).length, color: TYPE_COLORS[t],
    money: filtered.filter(p => p.projectType === t).reduce((s, p) => s + p.estimatedCost, 0),
  }));
  const anyFilter = !!(q || sector || type || lga || status);

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Kaduna Public Project Tracker</h1>
          <p className="page-subtitle">What was budgeted, what was released and spent, and what was delivered — for government and donor-funded projects.</p>
        </div>
        <div className="page-actions">
          <ExportMenu spec={publicProjectExport} rows={filtered} label="Download summary"
            subtitle={`Published data · Gani da Ido · ${new Date().toLocaleDateString('en-GB')} · ${filtered.length} projects`} />
        </div>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>Could not load projects: {error}</div>}

      <div className="stat-grid">
        <div className="stat-tile stat-accent" style={{ borderTopColor: 'var(--a-500)' }}>
          <div className="stat-tile-label">Projects tracked</div><div className="stat-tile-value">{projects ? filtered.length : '…'}</div>
          <div className="stat-tile-sub">{verified} field-verified</div>
        </div>
        <div className="stat-tile stat-accent" style={{ borderTopColor: '#6366f1' }}>
          <div className="stat-tile-label">Total budget</div><div className="stat-tile-value">{fmt(cost, true)}</div><div className="stat-tile-sub">Estimated cost</div>
        </div>
        <div className="stat-tile stat-accent" style={{ borderTopColor: 'var(--green-500)' }}>
          <div className="stat-tile-label">Released</div><div className="stat-tile-value">{fmt(released, true)}</div>
          <div className="stat-tile-sub">{cost ? Math.round((released / cost) * 100) : 0}% of budget</div>
        </div>
        <div className="stat-tile stat-accent" style={{ borderTopColor: 'var(--amber-500)' }}>
          <div className="stat-tile-label">Spent to date</div><div className="stat-tile-value">{fmt(spent, true)}</div>
          <div className="stat-tile-sub">{released ? Math.round((spent / released) * 100) : 0}% of released</div>
        </div>
      </div>

      <div className="dash-grid dash-grid-2">
        <div className="card">
          <div className="card-title">Public budget vs. donor and community funding</div>
          <BreakdownBar data={byType} />
          <table className="mini-table" style={{ marginTop: 12 }}>
            <tbody>{byType.map(t => <tr key={t.label}><td>{t.label}</td><td className="td-mono">{t.count}</td><td><Currency amount={t.money} compact /></td></tr>)}</tbody>
          </table>
        </div>
        <div className="card">
          <div className="card-title">By sector</div>
          <BreakdownBar data={SECTORS.map(s => ({ label: s, count: filtered.filter(p => p.sector === s).length, color: SECTOR_COLORS[s] }))} />
          <div className="alert alert-info" style={{ marginTop: 16 }}>
            <Shield size={15} />
            <span><strong>Verified</strong> means an independent e-CAPH field verifier checked the work against evidence. Other figures are <em>self-reported</em> by the responsible office.</span>
          </div>
        </div>
      </div>

      <div className="filter-bar">
        <SearchFilter value={q} onChange={setQ} placeholder="Search projects, wards…" />
        <SelectFilter label="All sectors" value={sector} onChange={setSector} options={SECTORS} />
        <SelectFilter label="All funding types" value={type} onChange={setType} options={PROJECT_TYPES} />
        <SelectFilter label="All LGAs" value={lga} onChange={setLga} options={lgas} />
        <SelectFilter label="All statuses" value={status} onChange={setStatus} options={PROJECT_STATUSES} />
        <ClearFilters show={anyFilter} onClear={() => { setQ(''); setSector(''); setType(''); setLga(''); setStatus(''); }} />
      </div>

      <div className="card-grid">
        {filtered.map(p => {
          const relPct = p.estimatedCost > 0 ? Math.round((p.amountReleased / p.estimatedCost) * 100) : 0;
          return (
            <Link key={p.id} to={`/public/projects/${p.id}`} className="card public-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span className="td-mono text-secondary" style={{ fontSize: 12 }}>{p.id}</span>
                <ProjectStatusBadge status={p.currentStatus} />
              </div>
              <div style={{ fontWeight: 600, fontSize: 15 }}>{p.name}</div>
              <div className="td-sub">{p.sector} · {p.lga} · {p.projectType}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div><div className="mini-label">Budget</div><Currency amount={p.estimatedCost} compact /></div>
                <div><div className="mini-label">Released ({relPct}%)</div><Currency amount={p.amountReleased} compact /></div>
              </div>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span className="text-secondary">Delivery progress</span><span style={{ fontWeight: 500 }}>{p.progressPercent}%</span>
                </div>
                <ProgressBar value={p.progressPercent} showLabel={false} />
              </div>
              <div>{p.latestVerification ? <VerificationBadge result={p.latestVerification} /> : <span className="td-sub" style={{ fontStyle: 'italic' }}>Not yet verified</span>}</div>
            </Link>
          );
        })}
      </div>
      {projects && filtered.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-title">{all.length ? 'No projects match these filters' : 'No projects have been published yet'}</div>
        </div>
      )}
    </div>
  );
}
