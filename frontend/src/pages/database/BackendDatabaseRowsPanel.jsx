import { useState } from 'react';
import {
  createDatabaseRowRequest,
  deleteDatabaseRowRequest,
  listCommitteeDatabaseRequest,
  updateDatabaseRowRequest,
} from '../../services/databaseApi';
import '../../styles/components/admin-layout.css';

function parseRowJson(raw) {
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Row data must be valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Row data must be a JSON object (for example {"name":"value"}).');
  }
  return parsed;
}

export default function BackendDatabaseRowsPanel() {
  const [committeeId, setCommitteeId] = useState('1');
  const [rows, setRows] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState(null);
  const [rawJson, setRawJson] = useState('{\n  "name": ""\n}');
  const [pending, setPending] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingJson, setEditingJson] = useState('');
  const [busyId, setBusyId] = useState(null);

  const numericCommittee = Number(committeeId);

  const loadRows = async () => {
    setError('');
    setStatus(null);
    if (!Number.isInteger(numericCommittee) || numericCommittee <= 0) {
      setError('Committee ID must be a positive integer.');
      return;
    }
    setLoading(true);
    try {
      const data = await listCommitteeDatabaseRequest(numericCommittee, { skip: 0, limit: 50 });
      setRows(Array.isArray(data) ? data : []);
      setLoaded(true);
    } catch (err) {
      setRows([]);
      setLoaded(true);
      setError(
        err?.status === 403
          ? 'You do not have edit/view access to this backend committee database.'
          : err?.message || 'Could not load backend database rows.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async (event) => {
    event.preventDefault();
    if (pending) return;
    setStatus(null);
    if (!Number.isInteger(numericCommittee) || numericCommittee <= 0) {
      setStatus({ type: 'error', message: 'Load a valid committee ID first.' });
      return;
    }
    let rowData;
    try {
      rowData = parseRowJson(rawJson);
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
      return;
    }
    setPending(true);
    try {
      const created = await createDatabaseRowRequest(numericCommittee, { row_data: rowData });
      setRows((prev) => [created, ...prev]);
      setLoaded(true);
      setStatus({ type: 'success', message: `Row #${created.id} added to backend.` });
    } catch (err) {
      setStatus({ type: 'error', message: err?.message || 'Could not add the backend row.' });
    } finally {
      setPending(false);
    }
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setEditingJson(JSON.stringify(row.row_data, null, 2));
    setStatus(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingJson('');
  };

  const handleSaveEdit = async (rowId) => {
    if (busyId !== null) return;
    setStatus(null);
    let rowData;
    try {
      rowData = parseRowJson(editingJson);
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
      return;
    }
    setBusyId(rowId);
    try {
      const updated = await updateDatabaseRowRequest(numericCommittee, rowId, { row_data: rowData });
      setRows((prev) => prev.map((row) => (row.id === rowId ? updated : row)));
      cancelEdit();
      setStatus({ type: 'success', message: `Row #${rowId} updated.` });
    } catch (err) {
      setStatus({ type: 'error', message: err?.message || 'Could not update the backend row.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (rowId) => {
    if (busyId !== null) return;
    if (!window.confirm(`Delete backend row #${rowId}? This cannot be undone.`)) return;
    setStatus(null);
    setBusyId(rowId);
    try {
      await deleteDatabaseRowRequest(numericCommittee, rowId);
      setRows((prev) => prev.filter((row) => row.id !== rowId));
      if (editingId === rowId) cancelEdit();
      setStatus({ type: 'success', message: `Row #${rowId} deleted.` });
    } catch (err) {
      setStatus({ type: 'error', message: err?.message || 'Could not delete the backend row.' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="db-backend-panel api-panel" style={{ margin: '24px 0', padding: 20, border: '1px solid #e2e8f0', borderRadius: 14, background: '#fff' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0 }}>
          Backend committee rows{' '}
          <span className="api-badge api-badge--backend">Backend</span>
        </h2>
        <span className="api-badge api-badge--local">Local workspace below stays separate</span>
      </div>
      <p className="api-status api-status--info">
        The backend stores flat JSON rows per numeric committee ID. It does not expose tables,
        columns, shares, audit history, or membership workspaces, so those remain in the local
        workspace below.
      </p>

      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <label>
          Committee ID
          <input
            type="number"
            min="1"
            step="1"
            value={committeeId}
            onChange={(e) => setCommitteeId(e.target.value)}
            style={{ display: 'block', marginTop: 4, padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 8 }}
          />
        </label>
        <button
          type="button"
          className="db-primary"
          onClick={loadRows}
          disabled={loading}
          style={{ padding: '9px 14px', borderRadius: 8, cursor: 'pointer' }}
        >
          {loading ? 'Loading…' : 'Load backend rows'}
        </button>
      </div>

      {error && (
        <p className="api-status api-status--error" role="alert">
          {error}
        </p>
      )}

      {loaded && !error && rows.length === 0 && (
        <p className="site-empty" style={{ marginTop: 12 }}>
          No backend rows for committee #{numericCommittee}.
        </p>
      )}

      {rows.length > 0 && (
        <div className="table-wrap" style={{ marginTop: 14, overflowX: 'auto' }}>
          <table className="site-table">
            <thead>
              <tr>
                <th>Row ID</th>
                <th>row_data</th>
                <th>Created by</th>
                <th>Updated</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>#{row.id}</td>
                  <td style={{ minWidth: 260 }}>
                    {editingId === row.id ? (
                      <textarea
                        rows="5"
                        value={editingJson}
                        onChange={(e) => setEditingJson(e.target.value)}
                        aria-label={`Edit JSON for row ${row.id}`}
                        style={{ width: '100%', fontFamily: 'monospace', fontSize: 12 }}
                      />
                    ) : (
                      <code style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>
                        {JSON.stringify(row.row_data)}
                      </code>
                    )}
                  </td>
                  <td>#{row.created_by}</td>
                  <td>{String(row.updated_at || '').slice(0, 10) || '—'}</td>
                  <td>
                    {editingId === row.id ? (
                      <>
                        <button
                          type="button"
                          className="db-primary"
                          disabled={busyId !== null}
                          onClick={() => handleSaveEdit(row.id)}
                        >
                          Save
                        </button>{' '}
                        <button type="button" onClick={cancelEdit}>
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button type="button" onClick={() => startEdit(row)}>
                          Edit
                        </button>{' '}
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleDelete(row.id)}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form onSubmit={handleAdd} style={{ marginTop: 16 }}>
        <label style={{ display: 'block', fontWeight: 600 }}>
          Add backend row (JSON object for committee #{committeeId})
          <textarea
            rows="4"
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            style={{ display: 'block', width: '100%', marginTop: 6, fontFamily: 'monospace', fontSize: 12, padding: 10 }}
          />
        </label>
        <button
          type="submit"
          className="db-primary"
          disabled={pending || !loaded}
          style={{ marginTop: 8, padding: '9px 14px', borderRadius: 8, cursor: 'pointer' }}
        >
          {pending ? 'Adding…' : 'Add backend row'}
        </button>
        {!loaded && (
          <span style={{ marginLeft: 10, fontSize: 12, color: '#64748b' }}>
            Load the committee first.
          </span>
        )}
      </form>

      {status && (
        <p className={`api-status api-status--${status.type}`} role="status">
          {status.message}
        </p>
      )}
    </section>
  );
}
