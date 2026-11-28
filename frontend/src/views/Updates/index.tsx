import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import { ProjectStatusBadge, PublicationBadge } from '../../components/ui/StatusBadge';
import { Currency } from '../../components/ui/Currency';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ExportMenu } from '../../components/ui/ExportMenu';
import { SelectFilter, PeriodFilter, ClearFilters } from '../../components/ui/Filters';
import { UpdateDetail } from '../../components/records/RecordDetails';
import { UpdateForm } from './UpdateForm';
import { updateExport } from '../../utils/export';
import { formatMonth, inRange } from '../../utils/format';
import { PUBLICATION_STATUSES } from '../../types';

export function Updates() {
  const { state } = useDataStore();
  const { can } = useAuth();
  const { updates, projects } = state;

  const [projectFilter, setProjectFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [verified, setVerified] = useState('');
  const [pub, setPub] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = updates.filter(u =>
    (!projectFilter || u.projectId === projectFilter) && inRange(u.reportingMonth, from, to)
    && (!verified || (verified === 'yes') === u.isVerified) && (!pub || u.publicationStatus === pub),
  ).sort((a, b) => b.reportingMonth.localeCompare(a.reportingMonth) || a.projectId.localeCompare(b.projectId));

  const projectName = (id: string) => projects.find(p => p.id === id)?.name ?? id;
  const anyFilter = !!(projectFilter || from || to || verified || pub);

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Monthly Updates</h1>
          <p className="page-subtitle">{filtered.length} shown · {updates.length} total · one per project per month</p>
        </div>
        <div className="page-actions">
          {can('export:data') && <ExportMenu spec={updateExport} rows={filtered} />}
          {can('create:update') && <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Submit update</button>}
        </div>
      </div>

      <div className="filter-bar">
        <SelectFilter label="All projects" value={projectFilter} onChange={setProjectFilter} options={projects.map(p => ({ value: p.id, label: `${p.id} – ${p.name}` }))} />
        <PeriodFilter from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t); }} />
        <SelectFilter label="Verified or not" value={verified} onChange={setVerified} options={[{ value: 'yes', label: 'Verified' }, { value: 'no', label: 'Self-reported' }]} />
        <SelectFilter label="Any publication" value={pub} onChange={setPub} options={PUBLICATION_STATUSES} />
        <ClearFilters show={anyFilter} onClear={() => { setProjectFilter(''); setFrom(''); setTo(''); setVerified(''); setPub(''); }} />
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Month</th><th>Project</th><th>Officer</th><th>Progress</th><th>Spent to date</th><th>People</th><th>Status</th><th>Verified</th><th>Publication</th></tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={9} className="td-empty">No updates match the current filters.</td></tr>
            ) : filtered.map(u => (
              <tr key={u.id} className="tr-click" onClick={() => setOpenId(u.id)}>
                <td className="td-mono">{formatMonth(u.reportingMonth, 'short')}</td>
                <td>
                  <Link to={`/projects/${u.projectId}`} onClick={e => e.stopPropagation()} style={{ fontWeight: 500 }}>{u.projectId}</Link>
                  <div className="td-sub">{projectName(u.projectId)}</div>
                </td>
                <td>{u.officer}</td>
                <td style={{ minWidth: 120 }}><ProgressBar value={u.progressPercent} /></td>
                <td><Currency amount={u.amountSpentToDate} compact /></td>
                <td className="td-mono">{u.peopleReached.toLocaleString()}</td>
                <td><ProjectStatusBadge status={u.currentStatus} /></td>
                <td>{u.isVerified ? <span className="badge badge-green">✓ Verified</span> : <span className="badge badge-gray">Self-reported</span>}</td>
                <td><PublicationBadge status={u.publicationStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && <UpdateForm onClose={() => setShowForm(false)} />}
      {openId && <UpdateDetail id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
