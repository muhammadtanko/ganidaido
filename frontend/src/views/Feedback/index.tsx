import { PublicMessages } from './PublicMessages';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Lock } from 'lucide-react';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import { PriorityBadge, CaseStatusBadge, PublicationBadge } from '../../components/ui/StatusBadge';
import { ExportMenu } from '../../components/ui/ExportMenu';
import { SelectFilter, PeriodFilter, SearchFilter, ClearFilters, matches } from '../../components/ui/Filters';
import { FeedbackDetail } from '../../components/records/RecordDetails';
import { FeedbackForm } from './FeedbackForm';
import { feedbackExport } from '../../utils/export';
import { formatDate, inRange } from '../../utils/format';
import { ALL_LGAS } from '../../utils/lgaStats';
import { FEEDBACK_CATEGORIES, FEEDBACK_PRIORITIES, CASE_STATUSES } from '../../types';
import type { FeedbackCategory } from '../../types';

export const categoryBadge: Record<FeedbackCategory, string> = {
  Complaint: 'badge-red',
  'Information Request': 'badge-blue',
  Suggestion: 'badge-blue',
  'Safeguarding Concern': 'badge-red',
  'Service Gap': 'badge-amber',
  'Positive Feedback': 'badge-green',
};

export function FeedbackList() {
  const { state } = useDataStore();
  const { can } = useAuth();
  // The service never returns safeguarding cases here; filter again as a second line of defence.
  const feedback = state.feedback.filter(f => !f.isSafeguarding);
  const { projects } = state;

  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [lga, setLga] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = feedback.filter(f =>
    (!category || f.category === category) && (!status || f.caseStatus === status) && (!priority || f.priority === priority)
    && (!lga || f.lga === lga) && inRange(f.dateReceived, from, to) && matches(q, f.id, f.summary, f.community, f.lga, f.assignedTo, projects.find(p => p.id === f.projectId)?.name),
  ).sort((a, b) => b.dateReceived.localeCompare(a.dateReceived));

  const open = feedback.filter(f => f.caseStatus !== 'Closed').length;
  const projectName = (id: string) => projects.find(p => p.id === id)?.name ?? id;
  const anyFilter = !!(q || category || status || priority || lga || from || to);

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Community Feedback</h1>
          <p className="page-subtitle">{filtered.length} shown · {open} open cases</p>
        </div>
        <div className="page-actions">
          {can('export:data') && <ExportMenu spec={feedbackExport} rows={filtered} />}
          {can('create:feedback') && <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> Log feedback</button>}
        </div>
      </div>

      <div className="filter-bar">
        <SearchFilter value={q} onChange={setQ} placeholder="Search text, name, project…" />
        <SelectFilter label="All categories" value={category} onChange={setCategory} options={FEEDBACK_CATEGORIES.filter(c => c !== 'Safeguarding Concern')} />
        <SelectFilter label="All case statuses" value={status} onChange={setStatus} options={CASE_STATUSES} />
        <SelectFilter label="All priorities" value={priority} onChange={setPriority} options={FEEDBACK_PRIORITIES} />
        <SelectFilter label="All LGAs" value={lga} onChange={setLga} options={ALL_LGAS} />
        <PeriodFilter from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t); }} />
        <ClearFilters show={anyFilter} onClear={() => { setQ(''); setCategory(''); setStatus(''); setPriority(''); setLga(''); setFrom(''); setTo(''); }} />
      </div>

      {can('edit:feedback') && (
        <PublicMessages
          hidden={!!(category || status || priority)}
          filter={m => (!lga || m.lga === lga) && inRange(m.createdAt.slice(0, 10), from, to)
            && matches(q, m.name, m.phone, m.email, m.lga, m.message, m.projectName, m.otherProject)}
        />
      )}

      <div className="alert alert-error" style={{ marginBottom: 20 }}>
        <Lock size={15} />
        <span>
          <strong>Safeguarding cases are never listed here.</strong> Log them with the category "Safeguarding Concern" and they go straight to the restricted register
          {can('view:safeguarding-admin') ? <> — <Link to="/safeguarding">open the safeguarding register</Link>.</> : ', which only Administrators can open.'}
        </span>
      </div>

      <div className="section-header">
        <div className="section-title">Feedback cases</div>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Date</th><th>Project</th><th>Community</th><th>Category</th><th>Summary</th><th>Priority</th><th>Assigned to</th><th>Case</th><th>Public</th></tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={9} className="td-empty">No feedback matches the current filters.</td></tr>
            ) : filtered.map(f => (
              <tr key={f.id} className="tr-click" onClick={() => setOpenId(f.id)}>
                <td className="td-mono">{formatDate(f.dateReceived)}</td>
                <td>
                  <Link to={`/projects/${f.projectId}`} onClick={e => e.stopPropagation()} style={{ fontWeight: 500 }}>{f.projectId}</Link>
                  <div className="td-sub">{projectName(f.projectId)}</div>
                </td>
                <td>{f.community}, {f.lga}</td>
                <td><span className={`badge ${categoryBadge[f.category]}`}>{f.category}</span></td>
                <td style={{ maxWidth: 300 }}>
                  <div className="clamp-2" style={{ fontSize: 13 }}>{f.summary}</div>
                  {f.consentToUseAnonymously && <div className="td-sub">Consent to use anonymously</div>}
                </td>
                <td><PriorityBadge priority={f.priority} /></td>
                <td>{f.assignedTo || '—'}</td>
                <td><CaseStatusBadge status={f.caseStatus} /></td>
                <td><PublicationBadge status={f.publicationStatus ?? 'Draft'} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && <FeedbackForm onClose={() => setShowForm(false)} />}
      {openId && <FeedbackDetail id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}
