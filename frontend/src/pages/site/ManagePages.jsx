import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Page, useStored } from './kit';
import { useAuth } from '../../context/AuthContext';
import { MOCK_USERS } from '../../services/mockUsers';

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
      description="View chapter accounts and their roles and committees."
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
  if (!hasFullAccess()) return <Navigate to="/admin/dashboard" replace />;
  const toggle = (section, c) => {
    const list = grants[section] || [];
    setGrants({ ...grants, [section]: list.includes(c) ? list.filter((x) => x !== c) : [...list, c] });
  };
  return (
    <Page
      title="Access Control"
      eyebrow="CHAPTER MANAGEMENT"
      description="Choose which other committees can edit each database."
    >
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
    </Page>
  );
}
