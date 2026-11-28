import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Plus, X, RotateCcw } from 'lucide-react';
import { api, errorMessage, isApiError, IS_MOCK, resetDemoData } from '../../services';
import { useDataStore } from '../../store/DataStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { Field, FormGrid, FormFooter } from '../../components/ui/FormField';
import { PERMISSIONS } from '../../auth/permissions';
import { formatDateTime } from '../../utils/format';
import { STAFF_ROLES } from '../../types';
import type { User, UserRole } from '../../types';

type Tab = 'users' | 'lgas' | 'roles' | 'demo';

export function AdminSettings() {
  const { can } = useAuth();
  const [tab, setTab] = useState<Tab>('users');
  const tabs: { key: Tab; label: string; show: boolean }[] = [
    { key: 'users', label: 'Users', show: can('manage:users') },
    { key: 'lgas', label: 'LGA list', show: can('manage:reference') },
    { key: 'roles', label: 'Role permissions', show: true },
    { key: 'demo', label: 'Demo data', show: IS_MOCK && can('manage:reference') },
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Administration</h1>
        <p className="page-subtitle">Users, roles and reference lists</p>
      </div>
      <div className="tabs" role="tablist">
        {tabs.filter(t => t.show).map(t => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} className={`tab-btn${tab === t.key ? ' active' : ''}`} onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>
      {tab === 'users' && <UsersTab />}
      {tab === 'lgas' && <LgaTab />}
      {tab === 'roles' && <RolesTab />}
      {tab === 'demo' && <DemoTab />}
    </div>
  );
}

// ── Users ─────────────────────────────────────────────────────────────────────

function UsersTab() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState<User[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try { setUsers(await api.users.list()); } catch (e) { setError(errorMessage(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const change = async (u: User, patch: Partial<Pick<User, 'role' | 'active'>>) => {
    setBusyId(u.id);
    try {
      const saved = await api.users.update(u.id, patch);
      setUsers(list => list?.map(x => (x.id === u.id ? saved : x)) ?? null);
      toast(`Updated ${saved.name}`);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 12, flexWrap: 'wrap' }}>
        <p className="form-helper" style={{ margin: 0 }}>
          {IS_MOCK ? 'Demo mode: new accounts sign in with the password "demo".' : 'New users receive an invitation email to set their password.'}
        </p>
        <button className="btn btn-primary btn-sm" onClick={() => setAdding(true)}><UserPlus size={14} /> Add user</button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Last sign-in</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {!users ? <tr><td colSpan={6} className="td-empty">Loading…</td></tr> : users.map(u => (
              <tr key={u.id} style={u.active ? undefined : { opacity: 0.6 }}>
                <td style={{ fontWeight: 500 }}>{u.name}{u.id === me?.id && <span className="td-sub"> (you)</span>}</td>
                <td>{u.email}</td>
                <td>
                  <select className="filter-select" value={u.role} disabled={busyId === u.id} aria-label={`Role for ${u.name}`}
                    onChange={e => change(u, { role: e.target.value as UserRole })}>
                    {STAFF_ROLES.map(r => <option key={r}>{r}</option>)}
                  </select>
                </td>
                <td className="td-mono">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never'}</td>
                <td>{u.active ? <span className="badge badge-green">Active</span> : <span className="badge badge-gray">Deactivated</span>}</td>
                <td>
                  {u.id !== me?.id && (
                    <button className="btn btn-ghost btn-sm" disabled={busyId === u.id} onClick={() => change(u, { active: !u.active })}>
                      {u.active ? 'Deactivate' : 'Reactivate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {adding && <AddUser onClose={() => setAdding(false)} onAdded={u => { setUsers(list => [...(list ?? []), u]); toast(`Added ${u.name}`); }} />}
    </div>
  );
}

function AddUser({ onClose, onAdded }: { onClose: () => void; onAdded: (u: User) => void }) {
  const [form, setForm] = useState({ name: '', email: '', role: 'Data Entry' as UserRole });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      onAdded(await api.users.create(form));
      onClose();
    } catch (err) {
      if (isApiError(err) && err.fieldErrors) setErrors(err.fieldErrors);
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Add user" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <FormGrid>
          <Field label="Full name" required error={errors.name} full>
            <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} autoFocus />
          </Field>
          <Field label="Email" required error={errors.email} full>
            <input className="form-input" type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
          </Field>
          <Field label="Role" required full>
            <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as UserRole }))}>
              {STAFF_ROLES.map(r => <option key={r}>{r}</option>)}
            </select>
          </Field>
        </FormGrid>
        <FormFooter onCancel={onClose} saving={saving} formError={formError} submitLabel="Add user" />
      </form>
    </Modal>
  );
}

// ── LGA reference list ────────────────────────────────────────────────────────

function LgaTab() {
  const { state, actions } = useDataStore();
  const toast = useToast();
  const [list, setList] = useState<string[]>(state.lgas);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const inUse = new Set(state.projects.map(p => p.lga));
  const dirty = JSON.stringify(list) !== JSON.stringify(state.lgas);

  useEffect(() => { setList(state.lgas); }, [state.lgas]);

  const add = () => {
    const v = draft.trim();
    if (v && !list.includes(v)) setList([...list, v]);
    setDraft('');
  };

  const save = async () => {
    setSaving(true);
    try { await actions.saveLgas(list); toast('LGA list saved'); }
    catch (e) { toast(errorMessage(e), 'error'); }
    finally { setSaving(false); }
  };

  return (
    <div className="card" style={{ maxWidth: 640 }}>
      <p className="form-helper" style={{ marginTop: 0 }}>The approved geographic list used by project and feedback forms. LGAs that projects still use cannot be removed.</p>
      <div className="chip-list">
        {list.map(l => (
          <span key={l} className="chip">
            {l}
            {!inUse.has(l) && <button type="button" aria-label={`Remove ${l}`} onClick={() => setList(list.filter(x => x !== l))}><X size={12} /></button>}
          </span>
        ))}
      </div>
      <form onSubmit={e => { e.preventDefault(); add(); }} style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <input className="form-input" value={draft} onChange={e => setDraft(e.target.value)} placeholder="Add an LGA or level" />
        <button type="submit" className="btn btn-secondary" disabled={!draft.trim()}><Plus size={14} /> Add</button>
      </form>
      <div className="form-footer-actions" style={{ marginTop: 16 }}>
        <button className="btn btn-ghost" disabled={!dirty || saving} onClick={() => setList(state.lgas)}>Discard</button>
        <button className="btn btn-primary" disabled={!dirty || saving} onClick={save}>{saving ? 'Saving…' : 'Save list'}</button>
      </div>
    </div>
  );
}

// ── Roles (read-only reference) ───────────────────────────────────────────────

function RolesTab() {
  const groups: { label: string; prefix: string }[] = [
    { label: 'Create', prefix: 'create:' }, { label: 'Edit', prefix: 'edit:' }, { label: 'Workflow', prefix: 'workflow:' },
    { label: 'View', prefix: 'view:' }, { label: 'Manage', prefix: 'manage:' }, { label: 'Export', prefix: 'export:' },
  ];
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Role</th>{groups.map(g => <th key={g.label}>{g.label}</th>)}</tr></thead>
        <tbody>
          {STAFF_ROLES.map(role => (
            <tr key={role}>
              <td style={{ fontWeight: 500 }}>{role}</td>
              {groups.map(g => (
                <td key={g.label} style={{ fontSize: 12 }}>
                  {PERMISSIONS[role].filter(a => a.startsWith(g.prefix)).map(a => a.slice(g.prefix.length)).join(', ') || <span className="text-muted">—</span>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Demo reset (mock mode only) ───────────────────────────────────────────────

function DemoTab() {
  const { actions } = useDataStore();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const reset = async () => {
    setBusy(true);
    try {
      await resetDemoData();
      await actions.refresh();
      toast('Demo data reset to the original sample records');
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: 640 }}>
      <p style={{ marginTop: 0, fontSize: 14 }}>
        The app is running against the in-browser mock backend. Everything you create is saved in this browser only.
      </p>
      <button className="btn btn-danger" onClick={() => setConfirm(true)}><RotateCcw size={14} /> Reset demo data</button>
      {confirm && (
        <ConfirmDialog title="Reset demo data?" danger confirmLabel="Reset" busy={busy}
          message="All records, users, uploads and audit entries created in this browser are deleted and the sample data is restored."
          onConfirm={reset} onCancel={() => setConfirm(false)} />
      )}
    </div>
  );
}
