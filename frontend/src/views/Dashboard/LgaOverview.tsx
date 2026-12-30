import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, MapPin, ChevronDown, ChevronUp } from 'lucide-react';
import { Currency, fmt } from '../../components/ui/Currency';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ProjectStatusBadge } from '../../components/ui/StatusBadge';
import type { LgaStats } from '../../utils/lgaStats';
import { STATUS_COLORS } from './index';
import { LgaMap } from './LgaMap';

type SortKey = 'lga' | 'projects' | 'budget' | 'progress' | 'verified' | 'feedback' | 'overdue';

function HealthDot({ score }: { score: number }) {
  const color = score >= 75 ? 'var(--green-500)' : score >= 45 ? 'var(--amber-500)' : 'var(--red-500)';
  const title = score >= 75 ? 'On track' : score >= 45 ? 'Needs attention' : 'At risk';
  return <span title={title} style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: color, flexShrink: 0 }} />;
}

/** Summary tiles, map and breakdown table. */
export function LgaOverview({ rows, projectPath, inactiveNote }: { rows: LgaStats[]; projectPath: string; inactiveNote: string }) {
  const [sort, setSort] = useState<SortKey>('projects');
  const [asc, setAsc] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const active = rows.filter(r => r.count > 0);
  const inactive = rows.filter(r => r.count === 0);

  const sorted = [...active].sort((a, b) => {
    const dir = asc ? 1 : -1;
    if (sort === 'lga') return dir * a.lga.localeCompare(b.lga);
    if (sort === 'projects') return dir * (a.count - b.count);
    if (sort === 'budget') return dir * (a.budget - b.budget);
    if (sort === 'progress') return dir * (a.avgProgress - b.avgProgress);
    if (sort === 'verified') return dir * (a.verifiedCount - b.verifiedCount);
    if (sort === 'feedback') return dir * (a.openFeedback - b.openFeedback);
    if (sort === 'overdue') return dir * (a.overdueCount - b.overdueCount);
    return 0;
  });

  const openLga = (lga: string) => {
    if (!rows.find(r => r.lga === lga)?.count) return;
    setExpanded(lga);
    requestAnimationFrame(() => document.getElementById(`lga-row-${lga}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  };

  const toggleSort = (key: SortKey) => {
    if (sort === key) setAsc(a => !a);
    else { setSort(key); setAsc(false); }
  };

  const totalProjects = active.reduce((s, r) => s + r.count, 0);
  const totalBudget = active.reduce((s, r) => s + r.budget, 0);
  const totalReleased = active.reduce((s, r) => s + r.released, 0);
  const avgProgressAll = active.length ? Math.round(active.reduce((s, r) => s + r.avgProgress, 0) / active.length) : 0;
  const atRisk = active.filter(r => r.score < 45).length;

  function Th({ k, label }: { k: SortKey; label: string }) {
    return (
      <th style={{ cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap' }} onClick={() => toggleSort(k)}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          {label}
          {sort === k ? (asc ? <ChevronUp size={12} /> : <ChevronDown size={12} />) : <ChevronDown size={12} style={{ opacity: 0.3 }} />}
        </span>
      </th>
    );
  }

  return (
    <>
      {/* Summary tiles */}
      <div className="stat-grid">
        <div className="stat-tile">
          <div className="stat-tile-label">LGAs with projects</div>
          <div className="stat-tile-value">{active.length} <span style={{ fontSize: 18, fontWeight: 400, color: 'var(--text-secondary)' }}>/ 23</span></div>
          <div className="stat-tile-sub">{inactive.length} not yet covered</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Total projects tracked</div>
          <div className="stat-tile-value">{totalProjects}</div>
          <div className="stat-tile-sub">across {active.length} LGAs</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Portfolio budget</div>
          <div className="stat-tile-value">{fmt(totalBudget, true)}</div>
          <div className="stat-tile-sub">{fmt(totalReleased, true)} released</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Avg. progress</div>
          <div className="stat-tile-value">{avgProgressAll}%</div>
          <div className="stat-tile-sub">across active LGAs</div>
        </div>
        {atRisk > 0 && (
          <div className="stat-tile" style={{ borderColor: 'var(--red-500)' }}>
            <div className="stat-tile-label" style={{ color: 'var(--red-500)' }}>LGAs at risk</div>
            <div className="stat-tile-value" style={{ color: 'var(--red-500)' }}>{atRisk}</div>
            <div className="stat-tile-sub">health score &lt; 45</div>
          </div>
        )}
      </div>

      <LgaMap rows={rows} onSelect={openLga} />

      {/* Sortable table */}
      {active.length > 0 && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-title">LGA breakdown</div>
          <div className="table-wrap" style={{ marginTop: 8 }}>
            <table>
              <thead>
                <tr>
                  <Th k="lga" label="LGA" />
                  <th style={{ width: 32 }} />
                  <Th k="projects" label="Projects" />
                  <Th k="budget" label="Budget (₦)" />
                  <Th k="progress" label="Avg progress" />
                  <Th k="verified" label="Verified" />
                  <Th k="feedback" label="Open issues" />
                  <Th k="overdue" label="Overdue" />
                  <th>Status split</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map(r => {
                  const statusCounts = r.projects.reduce<Record<string, number>>((acc, p) => { acc[p.currentStatus] = (acc[p.currentStatus] ?? 0) + 1; return acc; }, {});
                  const isOpen = expanded === r.lga;
                  return (
                    <Fragment key={r.lga}>
                      <tr id={`lga-row-${r.lga}`} style={{ cursor: 'pointer' }} onClick={() => setExpanded(e => e === r.lga ? null : r.lga)}>
                        <td style={{ fontWeight: 600 }}>{r.lga}</td>
                        <td><HealthDot score={r.score} /></td>
                        <td className="td-mono">{r.count}</td>
                        <td><Currency amount={r.budget} compact /></td>
                        <td style={{ minWidth: 120 }}><ProgressBar value={r.avgProgress} /></td>
                        <td className="td-mono">
                          {r.verifiedCount > 0
                            ? <span style={{ color: 'var(--green-500)', display: 'flex', alignItems: 'center', gap: 4 }}><CheckCircle2 size={13} />{r.verifiedCount}</span>
                            : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                        </td>
                        <td className="td-mono">
                          {r.openFeedback > 0
                            ? <span style={{ color: 'var(--amber-500)' }}>{r.openFeedback}</span>
                            : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                        </td>
                        <td className="td-mono">
                          {r.overdueCount > 0
                            ? <span style={{ color: 'var(--red-500)', display: 'flex', alignItems: 'center', gap: 4 }}><AlertTriangle size={13} />{r.overdueCount}</span>
                            : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {Object.entries(statusCounts).map(([s, n]) => (
                              <span key={s} style={{ background: STATUS_COLORS[s] ?? 'var(--n-300)', color: '#fff', borderRadius: 4, padding: '2px 6px', fontSize: 11, fontWeight: 600 }}>{n} {s}</span>
                            ))}
                          </div>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td colSpan={9} style={{ padding: '0 0 12px 0', background: 'var(--surface-page)' }}>
                            <div style={{ padding: '12px 16px', background: 'var(--bg-card)', borderRadius: 8, margin: '4px 0' }}>
                              <div style={{ display: 'flex', gap: 24, marginBottom: 10, flexWrap: 'wrap' }}>
                                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Released</div><div style={{ fontWeight: 600 }}>{fmt(r.released, true)}</div></div>
                                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Spent</div><div style={{ fontWeight: 600 }}>{fmt(r.spent, true)}</div></div>
                                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Health score</div><div style={{ fontWeight: 600 }}>{r.score} / 100</div></div>
                                <div><div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Troubled</div><div style={{ fontWeight: 600, color: r.troubled > 0 ? 'var(--red-500)' : 'var(--text-secondary)' }}>{r.troubled} project{r.troubled !== 1 ? 's' : ''}</div></div>
                              </div>
                              <table style={{ width: '100%', fontSize: 13 }}>
                                <thead><tr><th>ID</th><th>Project</th><th>Progress</th><th>Status</th></tr></thead>
                                <tbody>
                                  {r.projects.map(p => (
                                    <tr key={p.id}>
                                      <td><Link to={`${projectPath}/${p.id}`} className="td-mono">{p.id}</Link></td>
                                      <td>{p.name}</td>
                                      <td style={{ minWidth: 100 }}><ProgressBar value={p.progressPercent} /></td>
                                      <td><ProjectStatusBadge status={p.currentStatus} /></td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LGAs with no projects */}
      {inactive.length > 0 && (
        <div className="card">
          <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MapPin size={15} style={{ color: 'var(--text-muted)' }} /> LGAs not yet covered ({inactive.length})
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '4px 0 10px' }}>
            {inactiveNote}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {inactive.map(r => (
              <span key={r.lga} style={{ background: 'var(--n-100)', color: 'var(--text-muted)', borderRadius: 6, padding: '3px 10px', fontSize: 12 }}>{r.lga}</span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
