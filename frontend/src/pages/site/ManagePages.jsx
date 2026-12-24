import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Page, useStored } from './kit';
import { useAuth } from '../../context/AuthContext';
import { MOCK_USERS } from '../../services/mockUsers';
import { listAccessPermissions, setAccessPermission } from '../../services/accessService';

const COMMITTEES = ['Web Development', 'QC', 'OC', 'Marketing', 'PR', 'Technical'];

export function DatabasePage() {
  const { currentUser, hasFullAccess } = useAuth();
  const full = hasFullAccess();
  const [db, setDb] = useStored('aiche.databases.v1', {});
  const [grants] = useStored('aiche.access.v1', {});
  const [tab, setTab] = useState(currentUser.committee || 'OC');
  const columns = tab === 'OC' ? ['Place', 'Services', 'Address', 'Phone', 'Price', 'Last Price Update', 'Notes'] : ['Name', 'Details', 'Notes'];
  const rows = db[tab] || [];
  const canEdit = full || (currentUser.role === 'committee_admin' && (currentUser.committee === tab || (grants[tab] || []).includes(currentUser.committee)));
  const setRows = (next) => setDb({ ...db, [tab]: next });
  return (
    <Page
      title="Database"
      eyebrow="CHAPTER MANAGEMENT"
      description="Browse and manage committee databases and shared records."
    >
      <div className="site-tabs" role="tablist" aria-label="Committee databases">
        {[...COMMITTEES, ...(full ? ['General Committee'] : [])].map((c) => (
          <button
            key={c}
            type="button"
            role="tab"
            aria-selected={c === tab}
            className={c === tab ? 'on' : ''}
            onClick={() => setTab(c)}
          >
            {c}
          </button>
        ))}
      </div>
      <section className="site-panel">
        {!canEdit && (
          <p className="site-notice site-notice--info">
            <i className="fa-solid fa-lock"></i> View only.
          </p>
        )}
        <div className="site-table-wrap scroll">
          <table className="site-table">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  {columns.map((c) => (
                    <td key={c}>
                      <input
                        className="site-table-input"
                        aria-label={c}
                        readOnly={!canEdit}
                        value={row[c] || ''}
                        onChange={(e) =>
                          setRows(rows.map((r, j) => (j === i ? { ...r, [c]: e.target.value } : r)))
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && (
          <p className="site-empty">
            <i className="fa-regular fa-folder-open"></i> No rows yet.
          </p>
        )}
        {canEdit && (
          <div className="site-panel__actions">
            <button type="button" className="site-btn site-btn--primary" onClick={() => setRows([...rows, {}])}>
              <i className="fa-solid fa-plus"></i> Add row
            </button>
          </div>
        )}
      </section>
    </Page>
  );
}

export function UsersPage() {
  const { can } = useAuth();
  if (!can('view_users')) return <Navigate to="/admin/dashboard" replace />;
  return (
    <Page
      title="Users"
      eyebrow="CHAPTER MANAGEMENT"
      description="View chapter accounts and their roles and committees. Local seed directory only; the backend has no users list endpoint."
    >
      <section className="site-panel">
        <div className="site-table-wrap scroll">
          <table className="site-table site-table--users">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Committee</th>
              </tr>
            </thead>
            <tbody>
              {MOCK_USERS.map((u) => (
                <tr key={u.id}>
                  <td>
                    <span className="site-user-cell">
                      <span className="site-avatar" aria-hidden="true">
                        <i className="fa-solid fa-user"></i>
                      </span>
                      {u.name}
                    </span>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className="site-badge site-badge--role">{u.role}</span>
                  </td>
                  <td>{u.committee || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </Page>
  );
}

export function AccessPage() {
  const { hasFullAccess } = useAuth();
  const [grants, setGrants] = useStored('aiche.access.v1', {});
  const [backendPerms, setBackendPerms] = useState({ loading: true, error: '', items: [] });
  const [permForm, setPermForm] = useState({ section_name: 'courses', committee_id: '', can_edit: true });
  const [permPending, setPermPending] = useState(false);
  const [permStatus, setPermStatus] = useState(null);
  const fullAccess = hasFullAccess();

  const loadPermissions = useCallback(async () => {
    setBackendPerms((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const items = await listAccessPermissions();
      setBackendPerms({ loading: false, error: '', items });
    } catch (error) {
      setBackendPerms({
        loading: false,
        error:
          error?.status === 403
            ? 'The backend only allows President, VP, and Secretary to view access permissions.'
            : error?.message || 'Could not load backend access permissions.',
        items: [],
      });
    }
  }, []);

  useEffect(() => {
    if (!fullAccess) return;
    loadPermissions();
  }, [fullAccess, loadPermissions]);

  if (!fullAccess) return <Navigate to="/admin/dashboard" replace />;

  const toggle = (section, c) => {
    const list = grants[section] || [];
    setGrants({ ...grants, [section]: list.includes(c) ? list.filter((x) => x !== c) : [...list, c] });
  };

  const handlePermissionSubmit = async (event) => {
    event.preventDefault();
    if (permPending) return;
    setPermStatus(null);
    const committeeId = Number(permForm.committee_id);
    if (!Number.isInteger(committeeId) || committeeId <= 0) {
      setPermStatus({ type: 'error', message: 'Committee ID must be a positive integer.' });
      return;
    }
    if (!permForm.section_name.trim()) {
      setPermStatus({ type: 'error', message: 'Section name is required.' });
      return;
    }
    setPermPending(true);
    try {
      const saved = await setAccessPermission({
        section_name: permForm.section_name.trim(),
        committee_id: committeeId,
        can_edit: permForm.can_edit,
      });
      setBackendPerms((prev) => ({
        loading: false,
        error: '',
        items: [...prev.items.filter((item) => item.id !== saved.id), saved],
      }));
      setPermForm((prev) => ({ ...prev, committee_id: '' }));
      setPermStatus({
        type: 'success',
        message: `Backend permission saved for section "${saved.sectionName}" and committee #${saved.committeeId}.`,
      });
    } catch (error) {
      setPermStatus({
        type: 'error',
        message:
          error?.status === 403
            ? 'Only President, VP, and Secretary can change backend access permissions.'
            : error?.message || 'Could not save the backend access permission.',
      });
    } finally {
      setPermPending(false);
    }
  };

  return (
    <Page
      title="Access Control"
      eyebrow="CHAPTER MANAGEMENT"
      description="Choose which other committees can edit each database. This local matrix is separate from the backend access-permissions API (which uses numeric committee IDs and has no committees list endpoint)."
    >
      <p className="api-status api-status--local">
        Local committee-name matrix (saved in this browser). It is not sent to the backend.
      </p>
      <div className="site-access-grid">
        {COMMITTEES.map((section) => (
          <fieldset key={section} className="site-access-card">
            <legend>
              <span className="site-access-icon" aria-hidden="true">
                <i className="fa-solid fa-database"></i>
              </span>
              {section} database
            </legend>
            <div className="site-access-options">
              {COMMITTEES.filter((c) => c !== section).map((c) => {
                const checked = (grants[section] || []).includes(c);
                return (
                  <label key={c} className={`site-access-option${checked ? ' is-checked' : ''}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggle(section, c)} /> {c}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <section className="site-panel feedback-panel" style={{ marginTop: 22 }}>
        <h2>
          Backend access permissions{' '}
          <span className="api-badge api-badge--backend">Backend</span>
        </h2>
        <p className="api-status api-status--info">
          Live grants from GET /api/access-permissions/. Committee IDs are numeric and there is
          currently no committees list endpoint to resolve names.
        </p>
        {backendPerms.loading && (
          <p className="api-status api-status--loading" role="status">
            Loading backend permissions…
          </p>
        )}
        {backendPerms.error && (
          <p className="api-status api-status--error" role="alert">
            {backendPerms.error}
          </p>
        )}
        {!backendPerms.loading && !backendPerms.error && backendPerms.items.length === 0 && (
          <p className="site-empty">No backend access permissions have been set yet.</p>
        )}
        {backendPerms.items.length > 0 && (
          <div className="site-table-wrap scroll">
            <table className="site-table">
              <thead>
                <tr>
                  <th>Section</th>
                  <th>Committee ID</th>
                  <th>Can edit</th>
                  <th>Granted by</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {backendPerms.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.sectionName}</td>
                    <td>#{item.committeeId}</td>
                    <td>{item.canEdit ? 'Yes' : 'No'}</td>
                    <td>#{item.grantedBy}</td>
                    <td>{String(item.updatedAt || '').slice(0, 10) || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <form className="feedback-form" style={{ marginTop: 16 }} onSubmit={handlePermissionSubmit}>
          <label className="site-field">
            <span>Section name</span>
            <input
              type="text"
              required
              placeholder="e.g. courses"
              value={permForm.section_name}
              onChange={(e) => setPermForm((prev) => ({ ...prev, section_name: e.target.value }))}
            />
          </label>
          <label className="site-field">
            <span>Committee ID</span>
            <input
              type="number"
              min="1"
              step="1"
              required
              placeholder="Numeric ID"
              value={permForm.committee_id}
              onChange={(e) => setPermForm((prev) => ({ ...prev, committee_id: e.target.value }))}
            />
          </label>
          <label className="site-field">
            <span>Can edit</span>
            <select
              value={permForm.can_edit ? 'true' : 'false'}
              onChange={(e) =>
                setPermForm((prev) => ({ ...prev, can_edit: e.target.value === 'true' }))
              }
            >
              <option value="true">Yes — allow editing</option>
              <option value="false">No — view only</option>
            </select>
          </label>
          <button className="site-btn site-btn--primary" type="submit" disabled={permPending}>
            <i className="fa-solid fa-shield-halved"></i> {permPending ? 'Saving…' : 'Save permission'}
          </button>
        </form>
        {permStatus && (
          <p className={`api-status api-status--${permStatus.type}`} role="status">
            {permStatus.message}
          </p>
        )}
      </section>
    </Page>
  );
}
