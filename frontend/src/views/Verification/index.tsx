import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import { VerificationBadge, PublicationBadge } from '../../components/ui/StatusBadge';
import { ExportMenu } from '../../components/ui/ExportMenu';
import { SelectFilter, PeriodFilter, ClearFilters } from '../../components/ui/Filters';
import { VerificationDetail } from '../../components/records/RecordDetails';
import { VerificationForm } from './VerificationForm';
import { verificationExport } from '../../utils/export';
import { formatDate, inRange } from '../../utils/format';
import { VERIFICATION_RESULTS, VERIFICATION_METHODS, PUBLICATION_STATUSES } from '../../types';

export function VerificationList() {
  const { state } = useDataStore();
  const { can } = useAuth();
  const { verifications, projects } = state;

  const [projectFilter, setProjectFilter] = useState('');
  const [resultFilter, setResultFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [pub, setPub] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = verifications.filter(v =>
    (!projectFilter || v.projectId === projectFilter) && (!resultFilter || v.result === resultFilter)
    && (!methodFilter || v.method === methodFilter) && (!pub || v.publicationStatus === pub)
    && inRange(v.verificationDate, from, to),
  ).sort((a, b) => b.verificationDate.localeCompare(a.verificationDate));

  const projectName = (id: string) => projects.find(p => p.id === id)?.name ?? id;
  const count = (r: string) => verifications.filter(v => v.result === r).length;
  const unverifiedProjects = projects.filter(p => !verifications.some(v => v.projectId === p.id)).length;
  const anyFilter = !!(projectFilter || resultFilter || methodFilter || pub || from || to);

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Field Verification</h1>
          <p className="page-subtitle">{filtered.length} shown · {verifications.length} total</p>
        </div>
        <div className="page-actions">
          {can('export:data') && <ExportMenu spec={verificationExport} rows={filtered} />}
          {can('create:verification') && <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> New verification</button>}
        </div>
      </div>

      <div className="stat-grid mb-24">
        <div className="stat-tile"><div className="stat-tile-label">Verified</div><div className="stat-tile-value" style={{ color: 'var(--green-500)' }}>{count('Verified')}</div></div>
        <div className="stat-tile"><div className="stat-tile-label">Partly verified</div><div className="stat-tile-value" style={{ color: 'var(--amber-500)' }}>{count('Partly Verified')}</div></div>
        <div className="stat-tile"><div className="stat-tile-label">Not verified</div><div className="stat-tile-value" style={{ color: 'var(--red-500)' }}>{count('Not Verified')}</div></div>
        <div className="stat-tile"><div className="stat-tile-label">Projects never verified</div><div className="stat-tile-value">{unverifiedProjects}</div></div>
      </div>

      <div className="filter-bar">
        <SelectFilter label="All projects" value={projectFilter} onChange={setProjectFilter} options={projects.map(p => ({ value: p.id, label: `${p.id} – ${p.name}` }))} />
        <SelectFilter label="All results" value={resultFilter} onChange={setResultFilter} options={VERIFICATION_RESULTS} />
        <SelectFilter label="All methods" value={methodFilter} onChange={setMethodFilter} options={VERIFICATION_METHODS} />
        <SelectFilter label="Any publication" value={pub} onChange={setPub} options={PUBLICATION_STATUSES} />
        <PeriodFilter from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t); }} />
        <ClearFilters show={anyFilter} onClear={() => { setProjectFilter(''); setResultFilter(''); setMethodFilter(''); setPub(''); setFrom(''); setTo(''); }} />
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Date</th><th>Project</th><th>Verifier</th><th>Method</th><th>Physical %</th><th>Fin. sighted</th><th>Quality OK</th><th>Evidence</th><th>Result</th><th>Publication</th></tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={10} className="td-empty">No verifications match the current filters.</td></tr>
            ) : filtered.map(v => (
              <tr key={v.id} className="tr-click" onClick={() => setOpenId(v.id)}>
                <td className="td-mono">{formatDate(v.verificationDate)}</td>
                <td>
                  <Link to={`/projects/${v.projectId}`} onClick={e => e.stopPropagation()} style={{ fontWeight: 500 }}>{v.projectId}</Link>
                  <div className="td-sub">{projectName(v.projectId)}</div>
                </td>
                <td>{v.verifierName}</td>
                <td>{v.method}</td>
                <td className="td-mono">{v.physicalProgressPercent}%</td>
                <td>{v.financialInfoSighted ? <span className="badge badge-green">Yes</span> : <span className="badge badge-red">No</span>}</td>
                <td>{v.qualityAcceptable ? <span className="badge badge-green">Yes</span> : <span className="badge badge-amber">No</span>}</td>
                <td className="td-mono">{(v.evidenceFiles?.length ?? 0) + (v.evidenceReference ? 1 : 0) || '—'}</td>
                <td><VerificationBadge result={v.result} /></td>
                <td><PublicationBadge status={v.publicationStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && <VerificationForm onClose={() => setShowForm(false)} />}
      {openId && <VerificationDetail id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
