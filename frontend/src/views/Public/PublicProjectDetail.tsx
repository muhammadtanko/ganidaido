import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api, errorMessage } from '../../services';
import { Currency } from '../../components/ui/Currency';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ProjectStatusBadge, VerificationBadge, CommitmentStatusBadge, CaseStatusBadge } from '../../components/ui/StatusBadge';
import { DetailField } from '../../components/ui/Detail';
import { formatDate, formatMonth } from '../../utils/format';
import type { PublicProjectDetail as Detail } from '../../types';

export function PublicProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    setError(null);
    if (id) api.public.project(id).then(setData).catch(e => setError(errorMessage(e)));
  }, [id]);

  if (error) {
    return (
      <div className="empty-state">
        <div className="empty-state-title">Project not available</div>
        <div className="empty-state-desc">{error}</div>
        <Link to="/public" className="btn btn-secondary btn-sm" style={{ marginTop: 12 }}>All projects</Link>
      </div>
    );
  }
  if (!data) return <div className="text-secondary">Loading…</div>;

  const { project: p, updates, verifications, commitments, feedback } = data;
  const relPct = p.estimatedCost > 0 ? Math.round((p.amountReleased / p.estimatedCost) * 100) : 0;
  const spentPct = p.amountReleased > 0 ? Math.round((p.amountSpent / p.amountReleased) * 100) : 0;

  return (
    <div>
      <Link to="/public" className="btn btn-ghost btn-sm mb-16" style={{ display: 'inline-flex' }}><ArrowLeft size={14} /> All projects</Link>
      <div className="page-header">
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
          <span className="td-mono text-secondary">{p.id}</span>
          <ProjectStatusBadge status={p.currentStatus} />
          {p.latestVerification ? <VerificationBadge result={p.latestVerification} /> : <span className="badge badge-gray">Self-reported</span>}
        </div>
        <h1 className="page-title">{p.name}</h1>
        <p className="page-subtitle">{p.shortDescription}</p>
      </div>

      <div className="stat-grid mb-24">
        <div className="stat-tile"><div className="stat-tile-label">Budget</div><div className="stat-tile-value stat-sm"><Currency amount={p.estimatedCost} /></div></div>
        <div className="stat-tile"><div className="stat-tile-label">Released</div><div className="stat-tile-value stat-sm"><Currency amount={p.amountReleased} /></div><div className="stat-tile-sub">{relPct}% of budget</div></div>
        <div className="stat-tile"><div className="stat-tile-label">Spent</div><div className="stat-tile-value stat-sm"><Currency amount={p.amountSpent} /></div><div className="stat-tile-sub">{spentPct}% of released</div></div>
        <div className="stat-tile"><div className="stat-tile-label">Progress</div><div className="stat-tile-value stat-sm">{p.progressPercent}%</div><div className="mt-8"><ProgressBar value={p.progressPercent} showLabel={false} /></div></div>
      </div>

      <div className="card mb-24">
        <div className="detail-grid">
          <DetailField label="Sector" value={p.sector} />
          <DetailField label="Funding type" value={p.projectType} />
          <DetailField label="Lead institution" value={p.leadInstitution} />
          <DetailField label="Funder" value={p.funder} />
          <DetailField label="LGA" value={p.lga} />
          <DetailField label="Ward / location" value={p.ward} />
          <DetailField label="Start" value={formatDate(p.startDate, 'long')} />
          <DetailField label="Expected completion" value={formatDate(p.expectedEndDate, 'long')} />
          <DetailField label="Who benefits" value={p.primaryBeneficiaries} />
          <DetailField label="Public contact" value={p.publicContact} />
          <DetailField label="Budget / source reference" value={p.sourceReference} full />
        </div>
      </div>

      <h2 className="section-title" style={{ marginBottom: 12 }}>Field verification</h2>
      {verifications.length === 0 ? <p className="text-secondary" style={{ fontSize: 14 }}>No published verification yet. Progress figures are self-reported.</p> : (
        <div className="table-wrap mb-24">
          <table>
            <thead><tr><th>Date</th><th>Method</th><th>Progress seen</th><th>Finance records seen</th><th>Quality acceptable</th><th>Result</th></tr></thead>
            <tbody>{verifications.map(v => (
              <tr key={v.id}>
                <td className="td-mono">{formatDate(v.verificationDate)}</td><td>{v.method}</td><td className="td-mono">{v.physicalProgressPercent}%</td>
                <td>{v.financialInfoSighted ? 'Yes' : 'No'}</td><td>{v.qualityAcceptable ? 'Yes' : 'No'}</td><td><VerificationBadge result={v.result} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}

      <h2 className="section-title" style={{ marginBottom: 12 }}>Monthly progress</h2>
      {updates.length === 0 ? <p className="text-secondary" style={{ fontSize: 14 }}>No published updates yet.</p> : (
        <div className="table-wrap mb-24">
          <table>
            <thead><tr><th>Month</th><th>Status</th><th>Progress</th><th>Released</th><th>Spent</th><th>People reached</th><th>Main result</th><th></th></tr></thead>
            <tbody>{updates.map(u => (
              <tr key={u.id}>
                <td className="td-mono">{formatMonth(u.reportingMonth, 'short')}</td>
                <td><ProjectStatusBadge status={u.currentStatus} /></td>
                <td style={{ minWidth: 110 }}><ProgressBar value={u.progressPercent} /></td>
                <td><Currency amount={u.amountReleasedToDate} compact /></td>
                <td><Currency amount={u.amountSpentToDate} compact /></td>
                <td className="td-mono">{u.peopleReached.toLocaleString()}<div className="td-sub">{u.womenGirlsReached.toLocaleString()} women & girls · {u.pwdReached} PWD</div></td>
                <td style={{ maxWidth: 260, fontSize: 13 }}>{u.mainResult}</td>
                <td>{u.isVerified ? <span className="badge badge-green">Verified</span> : <span className="badge badge-gray">Self-reported</span>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}

      <h2 className="section-title" style={{ marginBottom: 12 }}>Official commitments</h2>
      {commitments.length === 0 ? <p className="text-secondary" style={{ fontSize: 14 }}>No published commitments.</p> : (
        <div className="card-grid mb-24">
          {commitments.map(c => (
            <div key={c.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><strong>{c.institution}</strong><CommitmentStatusBadge status={c.status} /></div>
              <div style={{ fontSize: 14 }}>{c.commitmentMade}</div>
              <div className="td-sub">Made {formatDate(c.dateMade)} · due {formatDate(c.dueDate)}</div>
              {c.publicUpdate && <div style={{ fontSize: 13, marginTop: 4 }}><span className="text-secondary">Update: </span>{c.publicUpdate}</div>}
            </div>
          ))}
        </div>
      )}

      <h2 className="section-title" style={{ marginBottom: 12 }}>Community feedback and responses</h2>
      {feedback.length === 0 ? <p className="text-secondary" style={{ fontSize: 14 }}>No published responses yet.</p> : (
        <div className="card-grid">
          {feedback.map(f => (
            <div key={f.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span className="badge badge-blue">{f.category}</span><CaseStatusBadge status={f.caseStatus} /></div>
              {f.summary && <div style={{ fontSize: 14, fontStyle: 'italic' }}>“{f.summary}”</div>}
              <div style={{ fontSize: 13 }}><span className="text-secondary">Response: </span>{f.publicResponse}</div>
              <div className="td-sub">Received {formatDate(f.dateReceived)}</div>
            </div>
          ))}
        </div>
      )}
      <p className="form-helper" style={{ marginTop: 24 }}>Last updated {formatDate(p.updatedAt, 'long')}.</p>
    </div>
  );
}
