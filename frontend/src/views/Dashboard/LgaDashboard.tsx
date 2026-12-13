import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, TrendingUp, MapPin, ChevronDown, ChevronUp } from 'lucide-react';
import { useDataStore } from '../../store/DataStore';
import { Currency, fmt } from '../../components/ui/Currency';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ProjectStatusBadge } from '../../components/ui/StatusBadge';
import { isCommitmentOverdue } from '../../utils/format';
import { STATUS_COLORS } from './index';

const ALL_LGAS = [
  'Birnin Gwari', 'Chikun', 'Giwa', 'Igabi', 'Ikara', 'Jaba', "Jema'a", 'Kachia',
  'Kaduna North', 'Kaduna South', 'Kagarko', 'Kajuru', 'Kaura', 'Kauru', 'Kubau',
  'Kudan', 'Lere', 'Makarfi', 'Sabon Gari', 'Sanga', 'Soba', 'Zangon Kataf', 'Zaria',
];

type SortKey = 'lga' | 'projects' | 'budget' | 'progress' | 'verified' | 'feedback' | 'overdue';

function HealthDot({ score }: { score: number }) {
  const color = score >= 75 ? 'var(--green-500)' : score >= 45 ? 'var(--amber-500)' : 'var(--red-500)';
  const title = score >= 75 ? 'On track' : score >= 45 ? 'Needs attention' : 'At risk';
  return <span title={title} style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: color, flexShrink: 0 }} />;
}

export function LgaDashboard() {
  const { state } = useDataStore();
  const [sort, setSort] = useState<SortKey>('projects');
  const [asc, setAsc] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const projects = state.projects;
  const verifications = state.verifications;
  const feedback = state.feedback.filter(f => !f.isSafeguarding);
  const commitments = state.commitments;

  function lgaStats(lga: string) {
    const ps = projects.filter(p => p.lga === lga);
    const pIds = new Set(ps.map(p => p.id));
    const vs = verifications.filter(v => pIds.has(v.projectId));
    const fb = feedback.filter(f => pIds.has(f.projectId));
    const cs = commitments.filter(c => pIds.has(c.projectId));

    const count = ps.length;
    const budget = ps.reduce((s, p) => s + p.estimatedCost, 0);
    const released = ps.reduce((s, p) => s + p.amountReleased, 0);
    const spent = ps.reduce((s, p) => s + p.amountSpent, 0);
    const avgProgress = count ? Math.round(ps.reduce((s, p) => s + p.progressPercent, 0) / count) : 0;
    const verifiedCount = new Set(vs.filter(v => v.result === 'Verified').map(v => v.projectId)).size;
    const openFeedback = fb.filter(f => f.caseStatus !== 'Closed').length;
    const overdueCount = cs.filter(isCommitmentOverdue).length;
    const troubled = ps.filter(p => ['Delayed', 'Stalled', 'Abandoned'].includes(p.currentStatus)).length;

    // health score: 0–100
    const verifiedRatio = count ? (verifiedCount / count) * 40 : 0;
    const progressScore = (avgProgress / 100) * 30;
    const penalise = (troubled * 10) + (overdueCount * 5) + (openFeedback * 3);
    const score = Math.max(0, Math.min(100, Math.round(verifiedRatio + progressScore + 30 - penalise)));

    return { lga, count, budget, released, spent, avgProgress, verifiedCount, openFeedback, overdueCount, troubled, score, projects: ps, vs, fb, cs };
  }

  const rows = ALL_LGAS.map(lgaStats);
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

  const toggleSort = (key: SortKey) => {
    if (sort === key) setAsc(a => !a);
    else { setSort(key); setAsc(false); }
  };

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
    <div>
      <div className="page-header">
        <h1 className="page-title">LGA Performance Dashboard</h1>
        <p className="page-subtitle">Project delivery across Kaduna's 23 local government areas</p>
      </div>

      {/* Summary tiles */}
      <div className="stat-grid">
        <div className="stat-tile">
          <div className="stat-tile-label">LGAs with projects</div>
          <div className="stat-tile-value">{active.length} <span style={{ fontSize: 18, fontWeight: 400, color: 'var(--text-secondary)' }}>/ 23</span></div>
          <div className="stat-tile-sub">{inactive.length} not yet covered</div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-label">Total projects tracked</div>
          <div className="stat-tile-value">{projects.length}</div>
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

      {/* Health grid — quick overview of all LGAs */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">Coverage map — all 23 LGAs</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {ALL_LGAS.map(l => {
            const r = rows.find(x => x.lga === l)!;
            const bg = r.count === 0 ? 'var(--n-100)' : r.score >= 75 ? 'var(--green-500)' : r.score >= 45 ? 'var(--amber-500)' : 'var(--red-500)';
            const textColor = r.count === 0 ? 'var(--text-muted)' : '#fff';
            return (
              <div
                key={l}
                title={r.count === 0 ? `${l}: no projects` : `${l}: ${r.count} project${r.count > 1 ? 's' : ''}, health ${r.score}`}
                style={{ background: bg, color: textColor, borderRadius: 6, padding: '4px 10px', fontSize: 12, fontWeight: 500, cursor: r.count > 0 ? 'pointer' : 'default' }}
                onClick={() => r.count > 0 && setExpanded(e => e === l ? null : l)}
              >
                {l}{r.count > 0 ? ` (${r.count})` : ''}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: 12, color: 'var(--text-secondary)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--green-500)', display: 'inline-block' }} /> On track (≥75)</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--amber-500)', display: 'inline-block' }} /> Attention (45–74)</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--red-500)', display: 'inline-block' }} /> At risk (&lt;45)</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--n-100)', display: 'inline-block' }} /> No projects</span>
        </div>
      </div>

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
                      <tr style={{ cursor: 'pointer' }} onClick={() => setExpanded(e => e === r.lga ? null : r.lga)}>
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
                                      <td><Link to={`/projects/${p.id}`} className="td-mono">{p.id}</Link></td>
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
            No projects registered for these LGAs. Consider whether interventions exist and have not been entered, or whether coverage is genuinely absent.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {inactive.map(r => (
              <span key={r.lga} style={{ background: 'var(--n-100)', color: 'var(--text-muted)', borderRadius: 6, padding: '3px 10px', fontSize: 12 }}>{r.lga}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
