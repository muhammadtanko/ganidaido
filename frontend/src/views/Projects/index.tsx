import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import { SECTORS, PROJECT_TYPES, PROJECT_STATUSES, PUBLICATION_STATUSES } from '../../types';
import { ProjectStatusBadge, PublicationBadge } from '../../components/ui/StatusBadge';
import { Currency } from '../../components/ui/Currency';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { ExportMenu } from '../../components/ui/ExportMenu';
import { SelectFilter, SearchFilter, ClearFilters, matches } from '../../components/ui/Filters';
import { ProjectForm } from './ProjectForm';
import { projectExport } from '../../utils/export';

export function Projects() {
  const { state } = useDataStore();
  const { can } = useAuth();
  const navigate = useNavigate();
  const { projects } = state;

  const [q, setQ] = useState('');
  const [sector, setSector] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [lga, setLga] = useState('');
  const [pub, setPub] = useState('');
  const [showForm, setShowForm] = useState(false);

  const lgas = [...new Set(projects.map(p => p.lga))].sort();
  const filtered = projects.filter(p =>
    (!sector || p.sector === sector) && (!type || p.projectType === type) && (!status || p.currentStatus === status)
    && (!lga || p.lga === lga) && (!pub || p.publicationStatus === pub)
    && matches(q, p.id, p.name, p.leadInstitution, p.funder, p.ward),
  ).sort((a, b) => a.id.localeCompare(b.id));

  const anyFilter = !!(q || sector || type || status || lga || pub);
  const clear = () => { setQ(''); setSector(''); setType(''); setStatus(''); setLga(''); setPub(''); };

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h1 className="page-title">Project Register</h1>
          <p className="page-subtitle">{filtered.length} shown · {projects.length} registered</p>
        </div>
        <div className="page-actions">
          {can('export:data') && <ExportMenu spec={projectExport} rows={filtered} />}
          {can('create:project') && (
            <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={16} /> New project</button>
          )}
        </div>
      </div>

      <div className="filter-bar">
        <SearchFilter value={q} onChange={setQ} placeholder="Search ID, name, institution…" />
        <SelectFilter label="All sectors" value={sector} onChange={setSector} options={SECTORS} />
        <SelectFilter label="All types" value={type} onChange={setType} options={PROJECT_TYPES} />
        <SelectFilter label="All statuses" value={status} onChange={setStatus} options={PROJECT_STATUSES} />
        <SelectFilter label="All LGAs" value={lga} onChange={setLga} options={lgas} />
        <SelectFilter label="Any publication" value={pub} onChange={setPub} options={PUBLICATION_STATUSES} />
        <ClearFilters show={anyFilter} onClear={clear} />
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Project</th><th>Sector</th><th>Type</th><th>LGA</th>
              <th>Budget</th><th>Released</th><th>Progress</th><th>Status</th><th>Publication</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={10} className="td-empty">{projects.length ? 'No projects match the current filters.' : 'No projects registered yet.'}</td></tr>
            ) : filtered.map(p => (
              <tr key={p.id} className="tr-click" onClick={() => navigate(`/projects/${p.id}`)}>
                <td><Link to={`/projects/${p.id}`} className="td-mono" onClick={e => e.stopPropagation()}>{p.id}</Link></td>
                <td>
                  <div style={{ fontWeight: 500, maxWidth: 240 }}>{p.name}</div>
                  <div className="td-sub">{p.leadInstitution}</div>
                </td>
                <td>{p.sector}</td>
                <td style={{ maxWidth: 140 }}>{p.projectType}</td>
                <td>{p.lga}</td>
                <td><Currency amount={p.estimatedCost} compact /></td>
                <td><Currency amount={p.amountReleased} compact /></td>
                <td style={{ minWidth: 120 }}><ProgressBar value={p.progressPercent} /></td>
                <td><ProjectStatusBadge status={p.currentStatus} /></td>
                <td><PublicationBadge status={p.publicationStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && <ProjectForm onClose={() => setShowForm(false)} onSaved={p => navigate(`/projects/${p.id}`)} />}
    </div>
  );
}
