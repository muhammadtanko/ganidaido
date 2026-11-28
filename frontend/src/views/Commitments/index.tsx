import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, AlertCircle } from 'lucide-react';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import { CommitmentStatusBadge, PublicationBadge } from '../../components/ui/StatusBadge';
import { ExportMenu } from '../../components/ui/ExportMenu';
import { SelectFilter, PeriodFilter, SearchFilter, ClearFilters, matches } from '../../components/ui/Filters';
import { CommitmentDetail } from '../../components/records/RecordDetails';
import { CommitmentForm } from './CommitmentForm';
import { commitmentExport } from '../../utils/export';
import { formatDate, inRange, isCommitmentOverdue, todayIso } from '../../utils/format';
import { COMMITMENT_STATUSES } from '../../types';

export function CommitmentsList() {
  const { state } = useDataStore();
  const { can } = useAuth();
  const { commitments, projects } = state;

  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [institution, setInstitution] = useState('');
  const [dueFilter, setDueFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const today = todayIso();
  const in14 = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const institutions = [...new Set(commitments.map(c => c.institution))].sort();

  const filtered = commitments.filter(c =>
    (!statusFilter || c.status === statusFilter) && (!institution || c.institution === institution)
    && (!dueFilter || (dueFilter === 'overdue' ? isCommitmentOverdue(c)
      : dueFilter === 'followup' ? !!c.nextFollowUp && c.nextFollowUp <= in14 && c.status !== 'Completed' && c.status !== 'Cancelled'
      : true))
    && inRange(c.dateMade, from, to) && matches(q, c.id, c.commitmentMade, c.institution, c.responsiblePerson),
  ).sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const overdue = commitments.filter(isCommitmentOverdue);
  const projectName = (id: string) => projects.find(p => p.id === id)?.name ?? id;
  const anyFilter = !!(q || statusFilter || institution || dueFilter || from || to);

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Commitment Tracker</h1>
          <p className="page-subtitle">{filtered.length} shown · {overdue.length} overdue</p>
        </div>
        <div className="page-actions">
          {can('export:data') && <ExportMenu spec={commitmentExport} rows={filtered} />}
          {can('create:commitment') && <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Record commitment</button>}
        </div>
      </div>

      {overdue.length > 0 && (
        <div className="alert alert-warn" style={{ marginBottom: 20 }}>
          <AlertCircle size={15} />
          <span>
            <strong>{overdue.length} commitment{overdue.length > 1 ? 's are' : ' is'} past due.</strong>{' '}
            <button className="link-btn" onClick={() => setDueFilter('overdue')}>Show them</button>. A commitment can only be closed as Completed with closure evidence.
          </span>
        </div>
      )}

      <div className="filter-bar">
        <SearchFilter value={q} onChange={setQ} placeholder="Search commitment, institution…" />
        <SelectFilter label="All statuses" value={statusFilter} onChange={setStatusFilter} options={COMMITMENT_STATUSES} />
        <SelectFilter label="All institutions" value={institution} onChange={setInstitution} options={institutions} />
        <SelectFilter label="Any due date" value={dueFilter} onChange={setDueFilter} options={[{ value: 'overdue', label: 'Past due' }, { value: 'followup', label: 'Follow-up due in 14 days' }]} />
        <PeriodFilter from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t); }} />
        <ClearFilters show={anyFilter} onClear={() => { setQ(''); setStatusFilter(''); setInstitution(''); setDueFilter(''); setFrom(''); setTo(''); }} />
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Made</th><th>Project</th><th>Institution</th><th>Commitment</th><th>Due</th><th>Next follow-up</th><th>Status</th><th>Closure</th><th>Public</th></tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={9} className="td-empty">No commitments match the current filters.</td></tr>
            ) : filtered.map(c => {
              const late = isCommitmentOverdue(c);
              const hasClosure = !!c.closureEvidence || (c.evidenceFiles?.length ?? 0) > 0;
              return (
                <tr key={c.id} className="tr-click" onClick={() => setOpenId(c.id)}>
                  <td className="td-mono">{formatDate(c.dateMade)}</td>
                  <td>
                    <Link to={`/projects/${c.projectId}`} onClick={e => e.stopPropagation()} style={{ fontWeight: 500 }}>{c.projectId}</Link>
                    <div className="td-sub">{projectName(c.projectId)}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{c.institution}</div>
                    <div className="td-sub">{c.responsiblePerson}</div>
                  </td>
                  <td style={{ maxWidth: 260 }}><div className="clamp-2" style={{ fontSize: 13 }}>{c.commitmentMade}</div></td>
                  <td className="td-mono" style={{ color: late ? 'var(--red-500)' : undefined }}>{formatDate(c.dueDate)}</td>
                  <td className="td-mono" style={{ color: c.nextFollowUp && c.nextFollowUp < today && !['Completed', 'Cancelled'].includes(c.status) ? 'var(--amber-700)' : undefined }}>
                    {c.nextFollowUp ? formatDate(c.nextFollowUp) : '—'}
                  </td>
                  <td>
                    <CommitmentStatusBadge status={c.status} />
                    {late && c.status !== 'Overdue' && <div className="td-sub" style={{ color: 'var(--red-500)' }}>past due</div>}
                  </td>
                  <td>{hasClosure ? <span className="badge badge-green">✓ Evidence</span> : <span className="text-muted">—</span>}</td>
                  <td><PublicationBadge status={c.publicationStatus ?? 'Draft'} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showForm && <CommitmentForm onClose={() => setShowForm(false)} />}
      {openId && <CommitmentDetail id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
