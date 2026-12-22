import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Clock, Inbox, ShieldQuestion } from 'lucide-react';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import { Currency, fmt } from '../../components/ui/Currency';
import { ProjectStatusBadge } from '../../components/ui/StatusBadge';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { SelectFilter, ClearFilters } from '../../components/ui/Filters';
import { isCommitmentOverdue } from '../../utils/format';
import { SECTORS, PROJECT_TYPES, PROJECT_STATUSES } from '../../types';

export function StatTile({ label, value, sub, to }: { label: string; value: string; sub?: string; to?: string }) {
  const body = (
    <>
      <div className="stat-tile-label">{label}</div>
      <div className="stat-tile-value">{value}</div>
      {sub && <div className="stat-tile-sub">{sub}</div>}
    </>
  );
  return to ? <Link to={to} className="stat-tile stat-tile-link">{body}</Link> : <div className="stat-tile">{body}</div>;
}

export function BreakdownBar({ data }: { data: { label: string; count: number; color: string }[] }) {
  const total = data.reduce((s, d) => s + d.count, 0) || 1;
  return (
    <div>
      <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2, background: 'var(--n-100)' }}>
        {data.map(d => <div key={d.label} title={`${d.label}: ${d.count}`} style={{ flex: d.count / total, background: d.color, minWidth: d.count ? 4 : 0 }} />)}
      </div>
      <div className="flex flex-wrap gap-12 mt-8">
        {data.map(d => (
          <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
            <div style={{ width: 8, height: 8, borderRadius: 2, background: d.color, flexShrink: 0 }} />
            {d.label} ({d.count})
          </div>
        ))}
      </div>
    </div>
  );
}

export const STATUS_COLORS: Record<string, string> = {
  Completed: 'var(--green-500)', Ongoing: 'var(--a-500)', Delayed: 'var(--amber-500)',
  'Not Started': 'var(--n-400)', Abandoned: 'var(--red-700)', Stalled: 'var(--red-500)',
};
export const SECTOR_COLORS: Record<string, string> = {
  Education: '#6366f1', Health: '#06b6d4', Environment: '#10b981', 'Social Protection': '#f59e0b',
};
export const TYPE_COLORS: Record<string, string> = {
  'Capital Project': 'var(--a-500)', 'Donor-Funded Project': '#6366f1', 'Counterpart-Funded Project': '#f59e0b', 'Community-Supported Project': '#10b981',
};

const countBy = <T,>(rows: T[], key: (r: T) => string) =>
  rows.reduce<Record<string, number>>((acc, r) => { const k = key(r); acc[k] = (acc[k] ?? 0) + 1; return acc; }, {});

export function Dashboard() {
  const { state } = useDataStore();
  const { can } = useAuth();
  const [sector, setSector] = useState('');
  const [type, setType] = useState('');
  const [lga, setLga] = useState('');
  const [status, setStatus] = useState('');

  const projects = state.projects.filter(p =>
    (!sector || p.sector === sector) && (!type || p.projectType === type) && (!lga || p.lga === lga) && (!status || p.currentStatus === status));
  const ids = new Set(projects.map(p => p.id));
  const inScope = <T extends { projectId: string }>(rows: T[]) => rows.filter(r => ids.has(r.projectId));
  const verifications = inScope(state.verifications);
  const feedback = inScope(state.feedback).filter(f => !f.isSafeguarding);
  const commitments = inScope(state.commitments);
  const updates = inScope(state.updates);

  const totalCost = projects.reduce((s, p) => s + p.estimatedCost, 0);
  const totalReleased = projects.reduce((s, p) => s + p.amountReleased, 0);
  const totalSpent = projects.reduce((s, p) => s + p.amountSpent, 0);
  const avgProgress = projects.length ? Math.round(projects.reduce((s, p) => s + p.progressPercent, 0) / projects.length) : 0;
  const verifiedProjectIds = new Set(verifications.filter(v => v.result === 'Verified').map(v => v.projectId));
  const neverVerified = projects.filter(p => !verifications.some(v => v.projectId === p.id));
  const openFeedback = feedback.filter(f => f.caseStatus !== 'Closed');
  const overdue = commitments.filter(isCommitmentOverdue);
  const awaitingReview = [...state.projects, ...state.updates, ...state.verifications, ...state.feedback, ...state.commitments]
    .filter(r => r.publicationStatus === 'Review').length;
  const troubled = projects.filter(p => ['Delayed', 'Stalled', 'Abandoned'].includes(p.currentStatus));
  const selfReportedGap = projects.filter(p => {
    const latest = updates.filter(u => u.projectId === p.id).sort((a, b) => b.reportingMonth.localeCompare(a.reportingMonth))[0];
    return latest && !latest.isVerified && latest.progressPercent >= 50;
  });

  const lgaRows = Object.entries(countBy(projects, p => p.lga)).sort((a, b) => b[1] - a[1]);
  const lgaMoney = (l: string) => projects.filter(p => p.lga === l).reduce((s, p) => s + p.estimatedCost, 0);
  const lgas = [...new Set(state.projects.map(p => p.lga))].sort();
  const anyFilter = !!(sector || type || lga || status);

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Portfolio overview · PAF-GSE Kaduna Project{anyFilter ? ' · filtered' : ''}</p>
        </div>
      </div>

      <div className="filter-bar">
        <SelectFilter label="All sectors" value={sector} onChange={setSector} options={SECTORS} />
        <SelectFilter label="All types" value={type} onChange={setType} options={PROJECT_TYPES} />
        <SelectFilter label="All LGAs" value={lga} onChange={setLga} options={lgas} />
        <SelectFilter label="All statuses" value={status} onChange={setStatus} options={PROJECT_STATUSES} />
        <ClearFilters show={anyFilter} onClear={() => { setSector(''); setType(''); setLga(''); setStatus(''); }} />
      </div>

      <div className="stat-grid">
        <StatTile label="Projects" value={String(projects.length)} sub={`${verifiedProjectIds.size} field-verified`} to="/projects" />
        <StatTile label="Estimated cost" value={fmt(totalCost, true)} sub="Total budget" />
        <StatTile label="Released" value={fmt(totalReleased, true)} sub={`${totalCost ? Math.round((totalReleased / totalCost) * 100) : 0}% of budget`} />
        <StatTile label="Spent" value={fmt(totalSpent, true)} sub={`${totalReleased ? Math.round((totalSpent / totalReleased) * 100) : 0}% of released`} />
        <StatTile label="Average progress" value={`${avgProgress}%`} sub="Reported" />
        <StatTile label="Open community issues" value={String(openFeedback.length)} sub="Feedback not closed" to="/feedback" />
        <StatTile label="Overdue commitments" value={String(overdue.length)} sub="Past due date" to="/commitments" />
        {(can('workflow:approve') || can('workflow:submit-review')) && (
          <StatTile label="Awaiting review" value={String(awaitingReview)} sub="All modules" to="/review" />
        )}
      </div>

      <div className="dash-grid">
        <div className="card"><div className="card-title">By status</div>
          <BreakdownBar data={Object.entries(countBy(projects, p => p.currentStatus)).map(([label, count]) => ({ label, count, color: STATUS_COLORS[label] ?? 'var(--n-400)' }))} />
        </div>
        <div className="card"><div className="card-title">By sector</div>
          <BreakdownBar data={Object.entries(countBy(projects, p => p.sector)).map(([label, count]) => ({ label, count, color: SECTOR_COLORS[label] ?? 'var(--n-400)' }))} />
        </div>
        <div className="card"><div className="card-title">By funding type</div>
          <BreakdownBar data={Object.entries(countBy(projects, p => p.projectType)).map(([label, count]) => ({ label, count, color: TYPE_COLORS[label] ?? 'var(--n-400)' }))} />
        </div>
      </div>

      <div className="dash-grid dash-grid-2">
        <div className="card">
          <div className="card-title">Needs attention</div>
          <ul className="attention-list">
            {troubled.map(p => (
              <li key={p.id}><AlertTriangle size={14} style={{ color: 'var(--amber-500)' }} />
                <Link to={`/projects/${p.id}`}>{p.id}</Link> is <strong>{p.currentStatus.toLowerCase()}</strong></li>
            ))}
            {overdue.slice(0, 5).map(c => (
              <li key={c.id}><Clock size={14} style={{ color: 'var(--red-500)' }} />
                {c.institution}: commitment on <Link to={`/projects/${c.projectId}`}>{c.projectId}</Link> was due {c.dueDate}</li>
            ))}
            {selfReportedGap.map(p => (
              <li key={`v-${p.id}`}><ShieldQuestion size={14} style={{ color: 'var(--a-500)' }} />
                <Link to={`/projects/${p.id}`}>{p.id}</Link> reports {p.progressPercent}% but the latest update is unverified</li>
            ))}
            {neverVerified.length > 0 && (
              <li><ShieldQuestion size={14} style={{ color: 'var(--text-muted)' }} /> {neverVerified.length} project{neverVerified.length > 1 ? 's have' : ' has'} never been field-verified</li>
            )}
            {awaitingReview > 0 && can('workflow:approve') && (
              <li><Inbox size={14} style={{ color: 'var(--a-500)' }} /> <Link to="/review">{awaitingReview} record{awaitingReview > 1 ? 's' : ''} awaiting review</Link></li>
            )}
            {!troubled.length && !overdue.length && !selfReportedGap.length && !neverVerified.length && (
              <li className="text-muted">Nothing needs attention right now.</li>
            )}
          </ul>
        </div>
        <div className="card">
          <div className="card-title">By LGA</div>
          <table className="mini-table">
            <thead><tr><th>LGA</th><th>Projects</th><th>Budget</th></tr></thead>
            <tbody>
              {lgaRows.map(([l, n]) => (
                <tr key={l}><td>{l}</td><td className="td-mono">{n}</td><td><Currency amount={lgaMoney(l)} compact /></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="section-header">
        <div className="section-title">Most recently updated projects</div>
        <Link to="/projects" className="btn btn-secondary btn-sm">View all →</Link>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Project</th><th>Sector</th><th>LGA</th><th>Budget</th><th>Released</th><th>Progress</th><th>Status</th></tr></thead>
          <tbody>
            {[...projects].sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '')).slice(0, 6).map(p => (
              <tr key={p.id}>
                <td><Link to={`/projects/${p.id}`} className="td-mono">{p.id}</Link></td>
                <td><div style={{ fontWeight: 500 }}>{p.name}</div><div className="td-sub">{p.projectType}</div></td>
                <td>{p.sector}</td>
                <td>{p.lga}</td>
                <td><Currency amount={p.estimatedCost} compact /></td>
                <td><Currency amount={p.amountReleased} compact /></td>
                <td style={{ minWidth: 120 }}><ProgressBar value={p.progressPercent} /></td>
                <td><ProjectStatusBadge status={p.currentStatus} /></td>
              </tr>
            ))}
            {projects.length === 0 && <tr><td colSpan={8} className="td-empty">No projects match the filters.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
