import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import Footer from '../../components/footer/Footer';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { readChapterStore } from '../../services/chapterStore';
import { COMMITTEES, getMemberships, updateMemberships } from '../../services/membershipService';
import { MOCK_USERS } from '../../services/mockUsers';
import BackendDatabaseRowsPanel from './BackendDatabaseRowsPanel';
import {
  COLUMN_TYPES,
  COMMITTEE_NAMES,
  REPORTED_ACCOUNTS_SYSTEM_ID,
  SHARE_PERMISSION_KEYS,
  canAccessGeneralCommitteeDatabase,
  canAccessReportedAccounts,
  canConfirmAccountDeletion,
  canManageCommitteeTables,
  canManageMemberships,
  canViewCommitteeWorkspace,
  committeeByName,
  createDatabaseService,
  getEligibleShareRecipients,
  isCentralLeadership,
  resolveActivityCommitteeId,
  resolveCommitteeId,
  resolveTablePermissions,
  selectRows,
  validateValue,
} from '../../services/databaseService';
import '../../styles/pages/database.css';

const tones = ['blue', 'purple', 'orange', 'teal', 'gold', 'blue', 'purple'];
const icons = ['fa-code', 'fa-clipboard-check', 'fa-calendar-check', 'fa-bullhorn', 'fa-handshake', 'fa-flask', 'fa-people-group'];
const PERM_LABELS = { view: 'View', add: 'Add', edit: 'Edit', delete: 'Delete', export: 'Export' };

const icon = (name) => <i className={`fa-solid ${name}`} aria-hidden="true" />;
const committeeUrl = (name, table = '') => `/database?${new URLSearchParams({ committee: name, ...(table ? { table } : {}) })}`;
const sharedUrl = (tableId) => `/database?${new URLSearchParams({ shared: tableId })}`;

function actorLabel(actorId) {
  if (!actorId) return '';
  const user = MOCK_USERS.find((u) => u.id === actorId);
  return user ? `${user.name} (${user.username})` : actorId;
}

function formatMeta(entry) {
  const parts = [];
  if (entry.actorId) parts.push(`by ${actorLabel(entry.actorId)}`);
  if (entry.recordId) parts.push(`record ${entry.recordId}`);
  if (entry.columnId) parts.push(`column ${entry.columnId}`);
  if (entry.metadata?.recipientName) parts.push(`recipient: ${entry.metadata.recipientName}`);
  if (entry.metadata?.permissions) {
    const enabled = SHARE_PERMISSION_KEYS.filter((k) => entry.metadata.permissions[k]).map((k) => PERM_LABELS[k]);
    parts.push(`permissions: ${enabled.join(', ') || 'none'}`);
  }
  if (entry.metadata?.format) parts.push(`${entry.metadata.format.toUpperCase()} (${entry.metadata.rowCount ?? 0} rows)`);
  if (entry.metadata?.clearedRecords) parts.push(`cleared ${entry.metadata.clearedRecords} incompatible value(s)`);
  return parts.join(' · ');
}

function Dialog({ title, wide = false, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`db-dialog${wide ? ' db-dialog--wide' : ''}`}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
    >
      <div className="db-dialog-head">
        <h2>{title}</h2>
        <button type="button" className="db-icon-button" onClick={onClose} aria-label="Close dialog">
          {icon('fa-xmark')}
        </button>
      </div>
      {children}
    </dialog>
  );
}

function TableForm({ table, onSave, onClose }) {
  const [name, setName] = useState(table?.name || '');
  const [description, setDescription] = useState(table?.description || '');
  return (
    <Dialog title={table ? 'Edit table' : 'Create table'} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) onSave({ name: name.trim(), description: description.trim() }); }}>
        <label>
          Table name
          <input required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </label>
        <label>
          Description
          <textarea maxLength={500} value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <div className="db-dialog-actions">
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="db-primary" disabled={!name.trim()}>Save table</button>
        </div>
      </form>
    </Dialog>
  );
}

function ColumnForm({ column, onSave, onClose }) {
  const [label, setLabel] = useState(column?.label || '');
  const [type, setType] = useState(column?.type || 'Text');
  const [options, setOptions] = useState((column?.options || []).join(', '));
  const choices = [...new Set(options.split(',').map((x) => x.trim()).filter(Boolean))];
  return (
    <Dialog title={column ? 'Edit column' : 'Add column'} onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        if (label.trim() && (type !== 'Single Select' || choices.length)) {
          onSave({ label: label.trim(), type, options: choices });
        }
      }}>
        <label>
          Column name
          <input required value={label} onChange={(e) => setLabel(e.target.value)} autoFocus />
        </label>
        <label>
          Type
          <select value={type} onChange={(e) => setType(e.target.value)}>
            {COLUMN_TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        {type === 'Single Select' && (
          <label>
            Options, separated by commas
            <input required value={options} onChange={(e) => setOptions(e.target.value)} />
          </label>
        )}
        {column && (type !== column.type || type === 'Single Select') && (
          <p className="db-note">Incompatible values in existing records will require confirmation before clearing.</p>
        )}
        <div className="db-dialog-actions">
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="db-primary" disabled={!label.trim() || (type === 'Single Select' && !choices.length)}>
            Save column
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function ValueInput({ column, value, onChange }) {
  if (column.type === 'Checkbox') {
    return (
      <input
        aria-label={column.label}
        type="checkbox"
        checked={value === true}
        onChange={(e) => onChange(e.target.checked)}
      />
    );
  }
  if (column.type === 'Single Select') {
    const selectVal = typeof value === 'boolean' ? (value ? 'Yes' : 'No') : (value || '');
    return (
      <select aria-label={column.label} value={selectVal} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select an option</option>
        {column.options.map((o) => <option key={o}>{o}</option>)}
      </select>
    );
  }
  const textVal = typeof value === 'boolean' ? (value ? 'Yes' : 'No') : (value ?? '');
  return (
    <input
      aria-label={column.label}
      type={{ Number: 'number', Date: 'date', URL: 'url' }[column.type] || 'text'}
      step={column.type === 'Number' ? 'any' : undefined}
      value={textVal}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function RowForm({ columns, row, onSave, onClose }) {
  const [values, setValues] = useState(row?.values || {});
  const [error, setError] = useState('');
  return (
    <Dialog title={row ? 'Edit record' : 'Add record'} onClose={onClose}>
      <form onSubmit={(e) => {
        e.preventDefault();
        const invalid = columns.map((c) => [c, validateValue(c, values[c.id])]).find(([, message]) => message);
        if (invalid) { setError(`${invalid[0].label} — ${invalid[1]}`); return; }
        onSave(values);
      }}>
        {columns.map((c) => (
          <label key={c.id}>
            {c.label}
            <ValueInput column={c} value={values[c.id]} onChange={(v) => setValues((old) => ({ ...old, [c.id]: v }))} />
          </label>
        ))}
        {error && <p role="alert" className="db-error">{error}</p>}
        <div className="db-dialog-actions">
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="db-primary">Save record</button>
        </div>
      </form>
    </Dialog>
  );
}

function PermissionCheckboxes({ permissions, onChange, prefix = 'perm' }) {
  return (
    <div className="db-perm-checks">
      {SHARE_PERMISSION_KEYS.map((key) => (
        <label key={`${prefix}-${key}`} className="db-perm-check">
          <input
            type="checkbox"
            checked={Boolean(permissions[key])}
            onChange={(e) => onChange({ ...permissions, [key]: e.target.checked })}
          />
          <span>{PERM_LABELS[key]}</span>
        </label>
      ))}
    </div>
  );
}

function ShareDialog({ table, shares, onGrant, onUpdate, onRevoke, onClose }) {
  const { committees, users } = useMemo(() => getEligibleShareRecipients(table), [table]);
  const [recipientType, setRecipientType] = useState('committee');
  const [recipientId, setRecipientId] = useState(() => committees[0]?.id || '');
  const [permissions, setPermissions] = useState({ view: true, add: false, edit: false, delete: false, export: false });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [edits, setEdits] = useState({});

  const activeShares = shares.filter((s) => s.status === 'active');
  const revokedShares = shares.filter((s) => s.status === 'revoked');

  const handleTypeChange = (nextType) => {
    setRecipientType(nextType);
    setRecipientId(nextType === 'committee' ? committees[0]?.id || '' : users[0]?.id || '');
    setFormError('');
  };

  const handleGrantSubmit = (e) => {
    e.preventDefault();
    if (submitting) return;
    setFormError('');
    setSubmitting(true);
    try {
      onGrant({ recipientType, recipientId, permissions });
    } catch (err) {
      setFormError(err.message || 'Could not grant access.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateGrant = (share) => {
    if (submitting) return;
    setFormError('');
    setSubmitting(true);
    try {
      onUpdate(share.id, edits[share.id] || share.permissions);
    } catch (err) {
      setFormError(err.message || 'Could not update sharing permissions.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevokeGrant = (share) => {
    if (submitting) return;
    if (!window.confirm(`Revoke access for ${share.recipientName || share.recipientId}?`)) return;
    setFormError('');
    setSubmitting(true);
    try {
      onRevoke(share.id);
    } catch (err) {
      setFormError(err.message || 'Could not revoke access.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog title={`Share "${table.name}"`} wide onClose={onClose}>
      <p className="db-note">
        Grant independent table-level access to specific committees or users. Sharing this table never exposes other tables or original modules.
      </p>

      <form onSubmit={handleGrantSubmit} className="db-share-form">
        <div className="db-share-row">
          <label>
            Recipient type
            <select value={recipientType} onChange={(e) => handleTypeChange(e.target.value)}>
              <option value="committee">Committee</option>
              <option value="user">User</option>
            </select>
          </label>
          <label>
            Recipient
            <select value={recipientId} onChange={(e) => setRecipientId(e.target.value)}>
              {recipientType === 'committee'
                ? committees.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)
                : users.map((u) => <option key={u.id} value={u.id}>{u.name} · {u.role}{u.committee ? ` (${u.committee})` : ''}</option>)}
            </select>
          </label>
        </div>

        <div>
          <span className="db-field-label">Permissions</span>
          <PermissionCheckboxes permissions={permissions} onChange={setPermissions} prefix="new" />
        </div>

        {formError && <p role="alert" className="db-error">{formError}</p>}

        <div className="db-dialog-actions">
          <button type="submit" className="db-primary" disabled={!recipientId || submitting}>
            {submitting ? 'Granting…' : 'Grant access'}
          </button>
        </div>
      </form>

      <div className="db-share-section">
        <h3>Active grants ({activeShares.length})</h3>
        {!activeShares.length ? (
          <p className="db-note">No active grants yet.</p>
        ) : (
          <div className="db-share-list">
            {activeShares.map((share) => {
              const draft = edits[share.id] || share.permissions;
              return (
                <div key={share.id} className="db-share-item">
                  <div className="db-share-item-head">
                    <div>
                      <strong>{share.recipientName || share.recipientId}</strong>{' '}
                      <span className="db-pill db-pill--active">Active</span>
                      <p className="db-note">
                        {share.recipientType === 'committee' ? 'Committee' : 'User'} · Granted by {share.grantedByName || share.grantedBy}
                      </p>
                    </div>
                    <div className="db-share-item-actions">
                      <button type="button" disabled={submitting} onClick={() => handleUpdateGrant(share)}>Save</button>
                      <button
                        type="button"
                        className="db-danger-btn"
                        disabled={submitting}
                        onClick={() => handleRevokeGrant(share)}
                      >
                        Revoke
                      </button>
                    </div>
                  </div>
                  <PermissionCheckboxes
                    permissions={draft}
                    onChange={(next) => setEdits((old) => ({ ...old, [share.id]: next }))}
                    prefix={share.id}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {revokedShares.length > 0 && (
        <div className="db-share-section">
          <h3>Revoked grants ({revokedShares.length})</h3>
          <div className="db-share-list">
            {revokedShares.map((share) => (
              <div key={share.id} className="db-share-item db-share-item--revoked">
                <div className="db-share-item-head">
                  <div>
                    <strong>{share.recipientName || share.recipientId}</strong>{' '}
                    <span className="db-pill db-pill--revoked">Revoked</span>
                    <p className="db-note">
                      Revoked by {share.revokedByName || share.revokedBy || 'Admin'}
                      {share.revokedAt ? ` · ${new Date(share.revokedAt).toLocaleString()}` : ''}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="db-dialog-actions">
        <button type="button" onClick={onClose}>Done</button>
      </div>
    </Dialog>
  );
}

function ConfirmReportDeletionDialog({ report, onConfirm, onClose }) {
  const [acknowledged, setAcknowledged] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!acknowledged || submitting) return;
    setFormError('');
    setSubmitting(true);
    try {
      onConfirm(report.id);
    } catch (err) {
      setFormError(err.message || 'Could not confirm deletion.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog title="Confirm reported account deletion" onClose={onClose}>
      <p>
        Review this reported account carefully before confirming deletion. Confirming records your central leadership
        decision and timestamp in audit history.
      </p>
      <div className="db-membership-list">
        <div className="db-membership-item">
          <strong>{report.name || report.username || report.accountId || report.id}</strong>
          <p className="db-note">
            Report ID: {report.id} · Account ID: {report.accountId || report.memberId || '—'} · Role: {report.role || '—'}
          </p>
          <p className="db-note">Reason: {report.reason || report.details || 'Not specified'}</p>
        </div>
      </div>
      <p className="db-note">
        Backend dependency: this frontend preserves the confirmation and audit trail locally; permanent account removal
        executes through the separate backend user-management service.
      </p>
      <form onSubmit={handleSubmit}>
        <label className="db-perm-check">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
          />
          <span>I confirm deletion review for this reported account as Central Leadership.</span>
        </label>
        {formError && <p role="alert" className="db-error">{formError}</p>}
        <div className="db-dialog-actions">
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" className="db-danger" disabled={!acknowledged || submitting}>
            {submitting ? 'Confirming…' : 'Confirm deletion'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function MembershipDialog({ chapter, committee, onClose, onChange, canManage, actor }) {
  const memberships = getMemberships(chapter);
  const members = chapter.members || [];
  const [memberId, setMemberId] = useState('');
  const [position, setPosition] = useState('Member');
  const [error, setError] = useState('');
  const selected = memberships.filter((m) => m.memberId === memberId);
  const apply = (change) => {
    if (!canManage) {
      setError('You do not have permission to manage memberships.');
      return;
    }
    try {
      const next = updateMemberships(change, actor);
      onChange(next);
      setError('');
    } catch (err) { setError(err.message); }
  };
  return (
    <Dialog title="Committee memberships" onClose={onClose}>
      <label>
        Member
        <select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
          <option value="">Choose a member</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.username}</option>)}
        </select>
      </label>
      <div className="db-membership-list">
        {selected.map((m) => (
          <div key={m.id} className="db-membership-item">
            <strong>{m.committee}</strong> <small>· {m.status}</small>
            <p>{m.position}</p>
          </div>
        ))}
        {memberId && !selected.length && <p>No memberships recorded.</p>}
      </div>
      {canManage && memberId && (
        <>
          <label>
            Position
            <input value={position} onChange={(e) => setPosition(e.target.value)} />
          </label>
          <button
            type="button"
            disabled={!position.trim() || selected.some((m) => m.committee === committee && m.status === 'Active')}
            onClick={() => apply({ kind: 'add', memberId, committeeId: COMMITTEES.find((c) => c.name === committee)?.id, position })}
          >
            Add to {committee}
          </button>
          {selected.filter((m) => m.committee === committee && m.status === 'Active').map((m) => (
            <button
              type="button"
              key={m.id}
              onClick={() => {
                if (window.confirm('End this membership? Historical records will be retained.')) apply({ kind: 'end', id: m.id });
              }}
            >
              End {committee} membership
            </button>
          ))}
        </>
      )}
      {error && <p role="alert" className="db-error">{error}</p>}
      <div className="db-dialog-actions"><button type="button" onClick={onClose}>Done</button></div>
    </Dialog>
  );
}

function renderCellValue(col, val) {
  if (col.type === 'Checkbox' || typeof val === 'boolean') {
    return val === true ? 'Yes' : 'No';
  }
  const str = String(val ?? '');
  if (col.type === 'URL' && str) {
    try {
      const parsed = new URL(str);
      if (['http:', 'https:'].includes(parsed.protocol)) {
        return <a href={str} target="_blank" rel="noopener noreferrer">{str}</a>;
      }
    } catch { /* fall through */ }
  }
  return str;
}

export default function DatabaseWorkspacePage() {
  useDocumentTitle('Database — AIChE Cairo');
  const { currentUser } = useAuth();
  const [params, setParams] = useSearchParams();
  const service = useMemo(() => createDatabaseService(), []);

  const [chapter, setChapter] = useState(() => readChapterStore());
  const [initial] = useState(() => {
    try { return { data: service.loadWorkspace(currentUser, chapter) }; }
    catch (err) { return { error: err.message || 'Unable to read the saved workspace. Existing data has been left untouched.' }; }
  });
  const [data, setData] = useState(initial.data);
  const [error, setError] = useState(initial.error || '');
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState(null);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ id: '', direction: 1 });
  const [filter, setFilter] = useState({ column: '', value: '' });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overviewQuery, setOverviewQuery] = useState('');

  const requestedCommittee = params.get('committee') || '';
  const sharedParam = params.get('shared') || '';
  const tableId = params.get('table') || '';

  const matchedCommittee = requestedCommittee ? committeeByName(requestedCommittee) : null;
  const reportedUnauthorized = Boolean(
    tableId === REPORTED_ACCOUNTS_SYSTEM_ID && !canAccessReportedAccounts(currentUser),
  );
  const committeeAllowed = matchedCommittee
    ? canViewCommitteeWorkspace(currentUser, matchedCommittee.id, chapter)
    : false;
  const committee = committeeAllowed ? matchedCommittee.name : '';
  const committeeUnauthorized = Boolean(
    reportedUnauthorized || (requestedCommittee && (!matchedCommittee || !committeeAllowed)),
  );

  const accessibleCommittees = useMemo(() => {
    try { return service.listAccessibleCommittees(currentUser, chapter); }
    catch { return []; }
  }, [service, currentUser, chapter]);

  const sharedItems = useMemo(() => {
    if (!data) return [];
    try { return service.listSharedWithMe(currentUser, chapter); }
    catch { return []; }
  }, [service, currentUser, chapter, data]);

  const sharedEntry = sharedParam ? sharedItems.find((s) => s.tableId === sharedParam) : null;
  const sharedUnauthorized = Boolean(sharedParam && !sharedEntry);

  const custom = committee
    ? (data?.tables || []).filter(
        (t) => (t.committeeId || resolveCommitteeId(t.committee)) === resolveCommitteeId(committee),
      )
    : [];
  const systems = useMemo(() => {
    if (!committee) return [];
    try { return service.getSystemViews(currentUser, committee, chapter); }
    catch { return []; }
  }, [service, currentUser, committee, chapter, data]);

  const system = systems.find((t) => t.id === tableId);
  const table = sharedEntry ? sharedEntry.table : custom.find((t) => t.id === tableId);

  const tablePermissions = useMemo(
    () => (table ? resolveTablePermissions(currentUser, table, chapter) : null),
    [currentUser, table, chapter],
  );

  const canManageWorkspace = committee ? canManageCommitteeTables(currentUser, committee) : false;
  const centralLeadership = isCentralLeadership(currentUser);
  const canManageMembershipRecords = canManageMemberships(currentUser);

  const reportedAccountsData = useMemo(() => {
    if (!canAccessReportedAccounts(currentUser) || !data) return null;
    try { return service.getReportedAccounts(currentUser, chapter); }
    catch { return null; }
  }, [service, currentUser, chapter, data]);

  const reloadWorkspace = () => {
    try {
      const nextChapter = readChapterStore();
      const fresh = service.loadWorkspace(currentUser, nextChapter);
      setChapter(nextChapter);
      setData(fresh);
      setError('');
      setNotice('Workspace reloaded.');
    } catch (err) {
      setError(err.message || 'Unable to reload workspace.');
    }
  };

  const navigate = (name = '', id = '') => {
    if (name === 'shared' && id) {
      setParams({ shared: id });
    } else {
      setParams(name ? { committee: name, ...(id ? { table: id } : {}) } : {});
    }
    setQuery('');
    setFilter({ column: '', value: '' });
    setSort({ id: '', direction: 1 });
    setSidebarOpen(false);
    setDialog(null);
    setNotice('');
    if (id && data) {
      try {
        const next = service.recordRecentTable(currentUser, `${name}:${id}`, chapter);
        setData(next);
      } catch {
        // Non-fatal if recent tracking fails
      }
    }
  };

  const runAction = (fn, successMessage) => {
    try {
      const result = fn();
      if (result?.data) setData(result.data);
      setError('');
      if (successMessage) setNotice(successMessage);
      return result;
    } catch (err) {
      setError(err.message || 'Action could not be completed.');
      return null;
    }
  };

  const runDialogAction = (fn, successMessage) => {
    const result = fn();
    if (result?.data) setData(result.data);
    setError('');
    if (successMessage) setNotice(successMessage);
    return result;
  };

  const confirmReportedDeletion = (reportId) => {
    const res = runDialogAction(
      () => service.confirmReportedAccountDeletion(currentUser, reportId, { confirmed: true }, chapter),
      'Reported account deletion confirmed and logged',
    );
    if (res) setDialog(null);
    return res;
  };

  const createOrEditTable = (fields) => {
    if (dialog?.edit && table) {
      const res = runAction(
        () => service.updateCustomTable(currentUser, table.id, fields, chapter),
        'Table updated',
      );
      if (res) setDialog(null);
      return;
    }
    const res = runAction(
      () => service.createCustomTable(currentUser, { committee, name: fields.name, description: fields.description }, chapter),
      'Table created',
    );
    if (res) {
      setDialog(null);
      setParams({ committee, table: res.table.id });
      setQuery('');
    }
  };

  const confirmAction = () => {
    if (!table || !dialog) return;
    if (dialog.kind === 'deleteTable') {
      const res = runAction(() => service.deleteCustomTable(currentUser, table.id, chapter), 'Table deleted');
      if (res) {
        setDialog(null);
        setParams({ committee });
      }
    } else if (dialog.kind === 'deleteRow') {
      const res = runAction(() => service.deleteTableRow(currentUser, table.id, dialog.id, chapter), 'Record deleted');
      if (res) setDialog(null);
    } else if (dialog.kind === 'deleteColumn') {
      const res = runAction(() => service.deleteTableColumn(currentUser, table.id, dialog.id, chapter), 'Column deleted');
      if (res) setDialog(null);
    }
  };

  const saveColumn = (fields) => {
    const columnInput = dialog.column ? { ...dialog.column, ...fields } : fields;
    try {
      const res = service.saveTableColumn(
        currentUser,
        table.id,
        columnInput,
        { clearIncompatible: false },
        chapter,
      );
      setData(res.data);
      setError('');
      setNotice(dialog.column ? 'Column updated' : 'Column added');
      setDialog(null);
    } catch (err) {
      if (err.code === 'CONFIRM_COLUMN_CHANGE') {
        if (!window.confirm(`${err.message} Continue and clear incompatible values?`)) return;
        const confirmed = runAction(
          () => service.saveTableColumn(currentUser, table.id, columnInput, { clearIncompatible: true }, chapter),
          dialog.column ? 'Column updated' : 'Column added',
        );
        if (confirmed) setDialog(null);
        return;
      }
      setError(err.message || 'Could not save column.');
    }
  };

  const moveColumn = (index, delta) => {
    runAction(() => service.reorderTableColumns(currentUser, table.id, index, delta, chapter), 'Columns reordered');
  };

  const saveRow = (values) => {
    const res = dialog.row
      ? runAction(() => service.updateTableRow(currentUser, table.id, dialog.row.id, values, chapter), 'Record updated')
      : runAction(() => service.addTableRow(currentUser, table.id, values, chapter), 'Record added');
    if (res) setDialog(null);
  };

  const handleExport = () => {
    const res = runAction(() => service.exportTableData(currentUser, table.id, chapter), 'Table exported');
    if (!res) return;
    if (typeof window !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' });
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = res.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(href);
    }
  };

  const columns =
    table?.columns ||
    system?.columns?.map((label, index) => ({ id: String(index), label, type: 'Text' })) ||
    [];
  const rawRows =
    table && !tablePermissions?.view
      ? []
      : (table?.rows || system?.rows || []).map((r) => ({
          ...r,
          values: Array.isArray(r.values)
            ? Object.fromEntries(r.values.map((v, i) => [String(i), v]))
            : r.values,
        }));
  const shown = selectRows(rawRows, query, filter, sort);

  const recent = (data?.recent || [])
    .map((key) => {
      const [scope, id] = key.split(':');
      if (scope === 'shared') {
        const match = sharedItems.find((s) => s.tableId === id);
        return match ? { kind: 'shared', name: match.ownerCommittee, id, title: match.tableName } : null;
      }
      if (!canViewCommitteeWorkspace(currentUser, scope, chapter)) return null;
      const sys = service.getSystemViews(currentUser, scope, chapter).find((s) => s.id === id);
      if (sys) return { kind: 'committee', name: scope, id, title: sys.name };
      const tbl = data?.tables.find((t) => t.id === id && t.committee === scope);
      return tbl && resolveTablePermissions(currentUser, tbl, chapter).view
        ? { kind: 'committee', name: scope, id, title: tbl.name }
        : null;
    })
    .filter(Boolean);

  const filteredCommittees = accessibleCommittees.filter((c) => {
    const owned = (data?.tables || []).filter(
      (t) => (t.committeeId || resolveCommitteeId(t.committee)) === c.id,
    );
    const sys = service.getSystemViews(currentUser, c.id, chapter);
    return [c.name, ...owned.map((t) => t.name), ...sys.map((s) => s.name)].some((label) =>
      label.toLowerCase().includes(overviewQuery.toLowerCase()),
    );
  });

  const isReportedAccountsView = Boolean(
    system?.id === REPORTED_ACCOUNTS_SYSTEM_ID && canAccessReportedAccounts(currentUser),
  );
  const reportedById = useMemo(
    () => new Map((reportedAccountsData?.reports || []).map((r) => [r.id, r])),
    [reportedAccountsData],
  );
  const standardSystems = useMemo(
    () => systems.filter((s) => s.id !== REPORTED_ACCOUNTS_SYSTEM_ID),
    [systems],
  );
  const standardCommittees = useMemo(
    () => filteredCommittees.filter((c) => c.id !== 'general'),
    [filteredCommittees],
  );
  const generalCustomCount = (data?.tables || []).filter(
    (t) => (t.committeeId || resolveCommitteeId(t.committee)) === 'general',
  ).length;
  const generalSystemCount = centralLeadership
    ? service.getSystemViews(currentUser, 'general', chapter).filter((s) => s.id !== REPORTED_ACCOUNTS_SYSTEM_ID).length
    : 0;
  const pendingReportsCount = (reportedAccountsData?.reports || []).filter(
    (r) => !r.deletionConfirmed,
  ).length;
  const committeeActivityEntries = useMemo(() => {
    const cid = resolveCommitteeId(committee);
    return (data?.activity || []).filter(
      (a) =>
        a.tableId !== REPORTED_ACCOUNTS_SYSTEM_ID &&
        cid &&
        resolveActivityCommitteeId(a, data?.tables || [], data?.activity || []) === cid,
    );
  }, [committee, data]);

  return (
    <>
      <Navbar />
      <main className="db-page">
        <div className="db-crumb">
          <button type="button" onClick={() => navigate()}>Database</button>
          {committee && (
            <>
              <span>›</span>
              <button type="button" onClick={() => navigate(committee)}>{committee}</button>
            </>
          )}
          {sharedEntry && (
            <>
              <span>›</span>
              <span>Shared With Me</span>
            </>
          )}
          {(table || system) && (
            <>
              <span>›</span>
              <span>{(table || system).name}</span>
            </>
          )}
        </div>

        {error && (
          <div className="db-error-banner" role="alert">
            <span>{error}</span>
            <button type="button" onClick={reloadWorkspace}>Reload</button>
          </div>
        )}

        {notice && (
          <div className="db-toast" role="status">
            {icon('fa-circle-check')} {notice}
            <button type="button" onClick={() => setNotice('')} aria-label="Dismiss notification">×</button>
          </div>
        )}

        {(committeeUnauthorized || sharedUnauthorized) && (
          <section className="db-workspace">
            <h2>Access restricted</h2>
            <p className="db-error" role="alert">
              {committeeUnauthorized
                ? `You do not have permission to open the ${requestedCommittee} database workspace.`
                : 'This shared table is unavailable or your access was revoked.'}
            </p>
            <button type="button" className="db-primary" onClick={() => navigate()}>
              Return to Database directory
            </button>
          </section>
        )}

        {!committee && !sharedEntry && !committeeUnauthorized && !sharedUnauthorized && (
          <>
            <header className="db-hero">
              <div>
                <p className="db-kicker">CHAPTER WORKSPACE</p>
                <h1>
                  Database <span className="api-badge api-badge--local">Local workspace</span>
                </h1>
                <p>Explore committee records and manage your custom tables in one workspace.</p>
              </div>
              <div className="db-hero-icon">{icon('fa-database')}</div>
            </header>

            <BackendDatabaseRowsPanel />

            {centralLeadership && (
              <section className="db-leadership-section" aria-labelledby="central-leadership-heading">
                <div className="db-section-head">
                  <div>
                    <p className="db-kicker">CENTRAL LEADERSHIP · PRESIDENT, VP &amp; SECRETARY</p>
                    <h2 id="central-leadership-heading">Central Leadership Workspace</h2>
                  </div>
                </div>
                <div className="db-cards">
                  <Link
                    to={committeeUrl('General Committee', REPORTED_ACCOUNTS_SYSTEM_ID)}
                    className="db-card db-card--protected"
                  >
                    <div className="db-card-top">
                      <span className="db-badge-icon">{icon('fa-user-shield')}</span>
                      <span className="db-pill db-pill--protected">Protected System View</span>
                    </div>
                    <h3>Reported Accounts</h3>
                    <p>
                      {reportedAccountsData?.reports.length || 0} reported accounts · {pendingReportsCount} pending review
                    </p>
                  </Link>
                  <Link
                    to={committeeUrl('General Committee')}
                    className="db-card db-tone-purple"
                  >
                    <div className="db-card-top">
                      <span className="db-badge-icon">{icon('fa-people-group')}</span>
                      <span className="db-arrow">↗</span>
                    </div>
                    <h3>General Committee</h3>
                    <p>{generalCustomCount} custom tables · {generalSystemCount} system views</p>
                  </Link>
                </div>
              </section>
            )}

            <div className="db-section-head">
              <div>
                <p className="db-kicker">DIRECTORY</p>
                <h2>Committee workspaces</h2>
              </div>
              <input
                className="db-search"
                aria-label="Search committees and tables"
                placeholder="Search committees or tables…"
                value={overviewQuery}
                onChange={(e) => setOverviewQuery(e.target.value)}
              />
            </div>

            <div className="db-cards">
              {standardCommittees.map((c) => {
                const idx = COMMITTEE_NAMES.indexOf(c.name);
                const count = (data?.tables || []).filter(
                  (t) => (t.committeeId || resolveCommitteeId(t.committee)) === c.id,
                );
                const sysCount = service.getSystemViews(currentUser, c.id, chapter).length;
                return (
                  <Link
                    key={c.id}
                    to={committeeUrl(c.name)}
                    className={`db-card db-tone-${tones[idx >= 0 ? idx : 0]}`}
                  >
                    <div className="db-card-top">
                      <span className="db-badge-icon">{icon(icons[idx >= 0 ? idx : 0])}</span>
                      <span className="db-arrow">↗</span>
                    </div>
                    <h3>{c.name}</h3>
                    <p>{sysCount} system views · {count.length} owned tables</p>
                  </Link>
                );
              })}
            </div>
            {overviewQuery && !standardCommittees.length && (
              <p className="db-empty">No matching workspaces.</p>
            )}

            <section className="db-shelf">
              <h2>Recently accessed</h2>
              {recent.length ? (
                recent.map((r) => (
                  <Link
                    key={`${r.kind}:${r.name}:${r.id}`}
                    to={r.kind === 'shared' ? sharedUrl(r.id) : committeeUrl(r.name, r.id)}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(r.kind === 'shared' ? 'shared' : r.name, r.id);
                    }}
                  >
                    {r.title} <small>· {r.kind === 'shared' ? `Shared (${r.name})` : r.name}</small>
                  </Link>
                ))
              ) : (
                <p>Tables you open will appear here.</p>
              )}
            </section>

            <section className="db-shelf" aria-labelledby="shared-with-me-heading">
              <div className="db-section-head">
                <div>
                  <p className="db-kicker">CROSS-COMMITTEE ACCESS</p>
                  <h2 id="shared-with-me-heading">Shared With Me</h2>
                </div>
              </div>
              {sharedItems.length ? (
                <div className="db-shared-grid">
                  {sharedItems.map((item) => {
                    const granted = SHARE_PERMISSION_KEYS.filter((k) => item.permissions[k]);
                    return (
                      <article key={item.tableId} className="db-shared-card">
                        <div className="db-shared-head">
                          <div>
                            <span className="db-pill db-pill--owner">Owned by {item.ownerCommittee}</span>
                            <span className="db-pill db-pill--active">{item.status}</span>
                          </div>
                        </div>
                        <h3>{item.tableName}</h3>
                        <p>{item.description || 'No description provided.'}</p>
                        <p className="db-note">Context: {item.contexts.join(' · ')}</p>
                        <div className="db-perm-badges">
                          {granted.length ? (
                            granted.map((k) => (
                              <span key={k} className="db-perm-badge">{PERM_LABELS[k]}</span>
                            ))
                          ) : (
                            <span className="db-note">No active permissions</span>
                          )}
                        </div>
                        <button
                          type="button"
                          className="db-primary"
                          onClick={() => navigate('shared', item.tableId)}
                        >
                          Open shared table →
                        </button>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p>No tables have been shared with you yet.</p>
              )}
            </section>
          </>
        )}

        {(committee || sharedEntry) && !committeeUnauthorized && !sharedUnauthorized && (
          <>
            <header className="db-hero">
              <div>
                <p className="db-kicker">
                  {sharedEntry ? `SHARED TABLE · OWNED BY ${sharedEntry.ownerCommittee}` : 'COMMITTEE WORKSPACE'}
                </p>
                <h1>{sharedEntry ? sharedEntry.tableName : committee}</h1>
                <p>
                  {sharedEntry
                    ? sharedEntry.description || 'Shared table accessed via explicit grant.'
                    : 'System views and custom records for this committee.'}
                </p>
              </div>
            </header>

            {!sharedEntry && (
              <button
                type="button"
                className="db-mobile-toggle"
                onClick={() => setSidebarOpen(!sidebarOpen)}
                aria-expanded={sidebarOpen}
              >
                Tables {sidebarOpen ? '▴' : '▾'}
              </button>
            )}

            <div className={sharedEntry ? 'db-layout db-layout--single' : 'db-layout'}>
              {!sharedEntry && (
                <aside className={`db-sidebar ${sidebarOpen ? 'db-sidebar-open' : ''}`}>
                  {committee === 'General Committee' && canAccessReportedAccounts(currentUser) && (
                    <>
                      <p className="db-kicker">PROTECTED SYSTEM VIEW</p>
                      <button
                        type="button"
                        className={`db-protected-btn${tableId === REPORTED_ACCOUNTS_SYSTEM_ID ? ' active' : ''}`}
                        onClick={() => navigate(committee, REPORTED_ACCOUNTS_SYSTEM_ID)}
                      >
                        {icon('fa-user-shield')} Reported Accounts
                      </button>
                    </>
                  )}
                  <p className="db-kicker">SYSTEM VIEWS</p>
                  {standardSystems.map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      className={tableId === s.id ? 'active' : ''}
                      onClick={() => navigate(committee, s.id)}
                    >
                      {icon('fa-table-list')} {s.name}
                    </button>
                  ))}
                  <p className="db-kicker">
                    {committee === 'General Committee' ? 'GENERAL COMMITTEE CUSTOM TABLES' : 'OWNED TABLES'}
                  </p>
                  {custom.map((t) => (
                    <button
                      type="button"
                      key={t.id}
                      className={tableId === t.id ? 'active' : ''}
                      onClick={() => navigate(committee, t.id)}
                    >
                      {icon('fa-table')} {t.name}
                    </button>
                  ))}
                  {canManageWorkspace && (
                    <button type="button" disabled={!data} onClick={() => setDialog({ kind: 'table' })}>
                      ＋ New table
                    </button>
                  )}
                </aside>
              )}

              <section className="db-workspace">
                {!table && !system ? (
                  <>
                    <h2>Workspace tables</h2>
                    <p>Select a table to explore its records.</p>
                    {committee === 'General Committee' && canAccessReportedAccounts(currentUser) && (
                      <div className="db-protected-callout">
                        <span className="db-pill db-pill--protected">Protected System View</span>
                        <button
                          type="button"
                          onClick={() => navigate(committee, REPORTED_ACCOUNTS_SYSTEM_ID)}
                        >
                          {icon('fa-user-shield')} Open Reported Accounts ({reportedAccountsData?.reports.length || 0}) →
                        </button>
                      </div>
                    )}
                    <div className="db-table-links">
                      {[...standardSystems, ...custom].map((t) => (
                        <button type="button" key={t.id} onClick={() => navigate(committee, t.id)}>
                          {icon('fa-table')} {t.name} →
                        </button>
                      ))}
                    </div>
                    {committeeActivityEntries.length > 0 && (
                      <details className="db-history">
                        <summary>Committee activity history</summary>
                        {committeeActivityEntries
                          .slice(0, 30)
                          .map((a) => {
                            const meta = formatMeta(a);
                            return (
                              <p key={a.id}>
                                <strong>{a.action}</strong>
                                {a.metadata?.name || a.metadata?.tableName
                                  ? ` (${a.metadata.name || a.metadata.tableName})`
                                  : ''}
                                {meta ? ` · ${meta}` : ''} · {new Date(a.timestamp).toLocaleString()}
                              </p>
                            );
                          })}
                      </details>
                    )}
                  </>
                ) : (
                  <>
                    <div className="db-section-head">
                      <div>
                        <p className="db-kicker">
                          {isReportedAccountsView
                            ? 'PROTECTED SYSTEM VIEW · CENTRAL LEADERSHIP ONLY'
                            : system
                              ? 'SYSTEM VIEW · READ ONLY'
                              : tablePermissions?.accessSource === 'shared'
                                ? `SHARED TABLE · OWNED BY ${table.committee}`
                                : `OWNED TABLE · ${table.committee}`}
                        </p>
                        <h2>{(table || system).name}</h2>
                        <p>
                          {isReportedAccountsView
                            ? 'Accounts submitted for leadership review. Deletion requires explicit confirmation from President, VP, or Secretary and records an audit entry.'
                            : table?.description || (system ? 'Read-only projection from the chapter store.' : '')}
                        </p>
                        {table && tablePermissions?.accessSource === 'shared' && (
                          <div className="db-perm-badges">
                            {SHARE_PERMISSION_KEYS.filter((k) => tablePermissions[k]).map((k) => (
                              <span key={k} className="db-perm-badge">{PERM_LABELS[k]}</span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="db-toolbar">
                      {(system || tablePermissions?.view) && (
                        <>
                          <input
                            className="db-search"
                            aria-label="Search records"
                            placeholder="Search records…"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                          />
                          <select
                            aria-label="Filter column"
                            value={filter.column}
                            onChange={(e) => setFilter({ column: e.target.value, value: '' })}
                          >
                            <option value="">Filter column</option>
                            {columns.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                          </select>
                          {filter.column && (
                            <input
                              aria-label="Filter value"
                              placeholder="Contains…"
                              value={filter.value}
                              onChange={(e) => setFilter({ ...filter, value: e.target.value })}
                            />
                          )}
                        </>
                      )}

                      {table && tablePermissions?.manageStructure && (
                        <button type="button" onClick={() => setDialog({ kind: 'columns' })}>Columns</button>
                      )}
                      {table && tablePermissions?.add && (
                        <button type="button" className="db-primary" onClick={() => setDialog({ kind: 'row' })}>
                          ＋ Record
                        </button>
                      )}
                      {table && tablePermissions?.export && (
                        <button type="button" onClick={handleExport}>
                          {icon('fa-download')} Export CSV
                        </button>
                      )}
                      {table && tablePermissions?.manageSharing && (
                        <button type="button" onClick={() => setDialog({ kind: 'share' })}>
                          {icon('fa-share-nodes')} Share
                        </button>
                      )}
                      {table && tablePermissions?.manageTable && (
                        <>
                          <button type="button" onClick={() => setDialog({ kind: 'table', edit: true })}>
                            Edit table
                          </button>
                          <button type="button" onClick={() => setDialog({ kind: 'deleteTable' })}>
                            Delete table
                          </button>
                        </>
                      )}
                      {system?.id === 'members' && (
                        <button type="button" onClick={() => setDialog({ kind: 'memberships' })}>
                          Memberships
                        </button>
                      )}
                      {system && !isReportedAccountsView && (
                        <Link className="db-primary" to={system.link}>Open source page ↗</Link>
                      )}
                    </div>

                    {isReportedAccountsView && (
                      <p className="db-note">
                        Protected workflow: Reported accounts are retained until explicitly confirmed here.
                        Permanent deletion executes only via the separate backend account service.
                      </p>
                    )}

                    {table && !tablePermissions?.view ? (
                      <p className="db-empty" role="status">
                        View permission is not granted on this table. You can still perform any explicitly granted actions above.
                      </p>
                    ) : (
                      <>
                        <div className="db-grid-wrap">
                          <table className="db-grid">
                            <thead>
                              <tr>
                                {columns.map((c) => (
                                  <th
                                    key={c.id}
                                    aria-sort={
                                      sort.id === c.id
                                        ? sort.direction === 1
                                          ? 'ascending'
                                          : 'descending'
                                        : 'none'
                                    }
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSort({
                                          id: c.id,
                                          direction: sort.id === c.id ? -sort.direction : 1,
                                        })
                                      }
                                    >
                                      {c.label} {sort.id === c.id ? (sort.direction === 1 ? '↑' : '↓') : '↕'}
                                    </button>
                                  </th>
                                ))}
                                {(table && (tablePermissions?.edit || tablePermissions?.delete)) ||
                                (isReportedAccountsView && canConfirmAccountDeletion(currentUser)) ? (
                                  <th>Actions</th>
                                ) : null}
                              </tr>
                            </thead>
                            <tbody>
                              {shown.map((r) => {
                                const reportItem = isReportedAccountsView ? reportedById.get(r.id) : null;
                                return (
                                  <tr key={r.id}>
                                    {columns.map((c) => (
                                      <td key={c.id}>{renderCellValue(c, r.values[c.id])}</td>
                                    ))}
                                    {table && (tablePermissions?.edit || tablePermissions?.delete) && (
                                      <td>
                                        {tablePermissions.edit && (
                                          <button type="button" onClick={() => setDialog({ kind: 'row', row: r })}>
                                            Edit
                                          </button>
                                        )}{' '}
                                        {tablePermissions.delete && (
                                          <button type="button" onClick={() => setDialog({ kind: 'deleteRow', id: r.id })}>
                                            Delete
                                          </button>
                                        )}
                                      </td>
                                    )}
                                    {isReportedAccountsView && canConfirmAccountDeletion(currentUser) && (
                                      <td>
                                        {reportItem?.deletionConfirmed ? (
                                          <span className="db-pill db-pill--active">Confirmed</span>
                                        ) : (
                                          <button
                                            type="button"
                                            className="db-danger-btn"
                                            disabled={!reportItem}
                                            onClick={() => setDialog({ kind: 'confirmReportDeletion', report: reportItem })}
                                          >
                                            Confirm deletion
                                          </button>
                                        )}
                                      </td>
                                    )}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                          {!shown.length && (
                            <p className="db-empty">
                              {isReportedAccountsView
                                ? 'No reported accounts are currently queued for review.'
                                : rawRows.length
                                  ? 'No records match your search.'
                                  : 'No records yet.'}
                            </p>
                          )}
                        </div>
                        <p className="db-count">
                          {shown.length} of {rawRows.length} records
                        </p>
                      </>
                    )}

                    {isReportedAccountsView && (
                      <details className="db-history">
                        <summary>Reported Accounts confirmation audit</summary>
                        {(data?.activity || [])
                          .filter((a) => a.tableId === REPORTED_ACCOUNTS_SYSTEM_ID)
                          .map((a) => {
                            const meta = formatMeta(a);
                            return (
                              <p key={a.id}>
                                <strong>{a.action}</strong>
                                {meta ? ` · ${meta}` : ''} · {new Date(a.timestamp).toLocaleString()}
                              </p>
                            );
                          })}
                      </details>
                    )}

                    {table && (
                      <details className="db-history">
                        <summary>Activity history</summary>
                        {(data.activity || [])
                          .filter((a) => a.tableId === table.id)
                          .map((a) => {
                            const meta = formatMeta(a);
                            return (
                              <p key={a.id}>
                                <strong>{a.action}</strong>
                                {meta ? ` · ${meta}` : ''} · {new Date(a.timestamp).toLocaleString()}
                              </p>
                            );
                          })}
                      </details>
                    )}
                  </>
                )}
              </section>
            </div>
          </>
        )}

        {dialog?.kind === 'table' && (
          <TableForm table={dialog.edit ? table : null} onSave={createOrEditTable} onClose={() => setDialog(null)} />
        )}
        {dialog?.kind === 'memberships' && (
          <MembershipDialog
            chapter={chapter}
            committee={committee}
            canManage={canManageMembershipRecords}
            actor={currentUser}
            onChange={setChapter}
            onClose={() => setDialog(null)}
          />
        )}
        {dialog?.kind === 'confirmReportDeletion' && dialog.report && (
          <ConfirmReportDeletionDialog
            report={dialog.report}
            onConfirm={confirmReportedDeletion}
            onClose={() => setDialog(null)}
          />
        )}
        {dialog?.kind === 'column' && (
          <ColumnForm column={dialog.column} onSave={saveColumn} onClose={() => setDialog(null)} />
        )}
        {dialog?.kind === 'row' && table && (
          <RowForm columns={table.columns} row={dialog.row} onSave={saveRow} onClose={() => setDialog(null)} />
        )}
        {dialog?.kind === 'share' && table && (
          <ShareDialog
            table={table}
            shares={table.shares || []}
            onGrant={(payload) =>
              runDialogAction(
                () => service.grantTableAccess(currentUser, table.id, payload, chapter),
                'Sharing granted',
              )
            }
            onUpdate={(shareId, perms) =>
              runDialogAction(
                () => service.updateTableShare(currentUser, table.id, shareId, perms, chapter),
                'Permissions updated',
              )
            }
            onRevoke={(shareId) =>
              runDialogAction(
                () => service.revokeTableShare(currentUser, table.id, shareId, chapter),
                'Access revoked',
              )
            }
            onClose={() => setDialog(null)}
          />
        )}
        {dialog?.kind === 'columns' && table && (
          <Dialog title="Manage columns" onClose={() => setDialog(null)}>
            <div className="db-column-list">
              {table.columns.map((c, i) => (
                <div key={c.id}>
                  <span>
                    {c.label} <small>· {c.type}</small>
                  </span>
                  <button
                    type="button"
                    disabled={i === 0}
                    onClick={() => moveColumn(i, -1)}
                    aria-label="Move column left"
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    disabled={i === table.columns.length - 1}
                    onClick={() => moveColumn(i, 1)}
                    aria-label="Move column right"
                  >
                    →
                  </button>
                  <button type="button" onClick={() => setDialog({ kind: 'column', column: c })}>
                    Edit
                  </button>
                  <button type="button" onClick={() => setDialog({ kind: 'deleteColumn', id: c.id })}>
                    Delete
                  </button>
                </div>
              ))}
            </div>
            <div className="db-dialog-actions">
              <button type="button" onClick={() => setDialog({ kind: 'column' })}>Add column</button>
              <button type="button" className="db-primary" onClick={() => setDialog(null)}>Done</button>
            </div>
          </Dialog>
        )}
        {dialog?.kind?.startsWith('delete') && (
          <Dialog title="Confirm deletion" onClose={() => setDialog(null)}>
            <p>
              This will permanently remove the selected{' '}
              {dialog.kind === 'deleteTable'
                ? 'table and its records'
                : dialog.kind === 'deleteColumn'
                  ? 'column and its values'
                  : 'record'}{' '}
              from this browser.
            </p>
            <div className="db-dialog-actions">
              <button type="button" onClick={() => setDialog(null)}>Cancel</button>
              <button type="button" className="db-danger" onClick={confirmAction}>Delete</button>
            </div>
          </Dialog>
        )}
      </main>
      <Footer variant="site" homeTo={currentUser?.homeRoute || '/guest'} />
    </>
  );
}
