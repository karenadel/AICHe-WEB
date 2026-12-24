import { COMMITTEES } from './membershipRecords';

export const COLUMN_TYPES = ['Text', 'Number', 'Date', 'Checkbox', 'Single Select', 'URL'];
export const SHARE_PERMISSION_KEYS = ['view', 'add', 'edit', 'delete', 'export'];

const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function validateValue(column, value) {
  if (value === '' || value == null) return '';
  if (column.type === 'Text') return typeof value === 'string' ? '' : 'Enter valid text.';
  if (column.type === 'Checkbox') return typeof value === 'boolean' ? '' : 'Choose a checkbox value.';
  if (column.type === 'Number') {
    if (typeof value === 'boolean' || (typeof value === 'string' && !value.trim()) || !Number.isFinite(Number(value))) {
      return 'Enter a valid number.';
    }
    return '';
  }
  if (column.type === 'Date') {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) return 'Enter a valid date.';
  }
  if (column.type === 'Single Select' && (typeof value !== 'string' || !(column.options || []).includes(value))) {
    return 'Choose an available option.';
  }
  if (column.type === 'URL') {
    if (typeof value !== 'string') return 'Enter a valid URL.';
    try { if (!['http:', 'https:'].includes(new URL(value).protocol)) return 'Enter an HTTP or HTTPS URL.'; }
    catch { return 'Enter a valid URL.'; }
  }
  return '';
}

export function normalizeColumnTransitionValue(previousColumn, nextColumn, value) {
  if (
    nextColumn?.type === 'Text' &&
    typeof value === 'boolean' &&
    (!previousColumn || previousColumn.type === 'Checkbox')
  ) {
    return value ? 'Yes' : 'No';
  }
  return value;
}

export function validateShareGrant(share, tableCommitteeId) {
  if (!object(share) || typeof share.id !== 'string' || !share.id.trim()) {
    throw new Error('A sharing grant needs an ID.');
  }
  if (!['committee', 'user'].includes(share.recipientType) || typeof share.recipientId !== 'string' || !share.recipientId.trim()) {
    throw new Error('A sharing grant needs a valid recipient.');
  }
  if (share.recipientType === 'committee') {
    const match = COMMITTEES.find((c) => c.id === share.recipientId);
    if (!match || match.id === 'general' || match.id === tableCommitteeId) {
      throw new Error('A sharing grant references an invalid recipient committee.');
    }
  }
  if (!['active', 'revoked'].includes(share.status)) {
    throw new Error('A sharing grant needs a valid status.');
  }
  if (!object(share.permissions) || !SHARE_PERMISSION_KEYS.every((k) => typeof share.permissions[k] === 'boolean')) {
    throw new Error('A sharing grant needs explicit permission flags.');
  }
}

export function validateWorkspace(data) {
  if (!object(data) || data.version !== 2 || !Array.isArray(data.tables) || !Array.isArray(data.activity) ||
      (data.recent !== undefined && !Array.isArray(data.recent))) throw new Error('The workspace format needs review.');
  const tableIds = new Set();
  for (const table of data.tables) {
    if (!object(table) || typeof table.id !== 'string' || !table.id || tableIds.has(table.id) ||
        typeof table.name !== 'string' || typeof table.committee !== 'string' ||
        !Array.isArray(table.columns) || !Array.isArray(table.rows)) throw new Error('A table needs review.');
    const matchedCommittee = COMMITTEES.find((c) => c.name === table.committee);
    if (!matchedCommittee) throw new Error('A table committee needs review.');
    if (table.committeeId !== undefined && table.committeeId !== matchedCommittee.id) {
      throw new Error('A table committee ID needs review.');
    }
    if (table.shares !== undefined) {
      if (!Array.isArray(table.shares)) throw new Error('Table sharing settings need review.');
      const shareIds = new Set();
      const activeRecipients = new Set();
      for (const share of table.shares) {
        validateShareGrant(share, matchedCommittee.id);
        if (shareIds.has(share.id)) throw new Error('Duplicate sharing grant ID.');
        shareIds.add(share.id);
        if (share.status === 'active') {
          const recipientKey = `${share.recipientType}:${share.recipientId}`;
          if (activeRecipients.has(recipientKey)) throw new Error('Duplicate active sharing grant.');
          activeRecipients.add(recipientKey);
        }
      }
    }
    tableIds.add(table.id);
    const columns = new Set();
    for (const c of table.columns) {
      if (!object(c) || typeof c.id !== 'string' || !c.id || columns.has(c.id) ||
          typeof c.label !== 'string' || !COLUMN_TYPES.includes(c.type) ||
          (c.type === 'Single Select' && (!Array.isArray(c.options) || !c.options.every((v) => typeof v === 'string')))) {
        throw new Error('A column needs review.');
      }
      columns.add(c.id);
    }
    const rows = new Set();
    for (const row of table.rows) {
      if (!object(row) || typeof row.id !== 'string' || !row.id || rows.has(row.id) || !object(row.values)) throw new Error('A record needs review.');
      rows.add(row.id);
    }
  }
  for (const entry of data.activity) {
    if (!object(entry) || typeof entry.id !== 'string' || !entry.id ||
        typeof entry.action !== 'string' || typeof entry.tableId !== 'string' ||
        typeof entry.timestamp !== 'string') {
      throw new Error('An activity entry needs review.');
    }
  }
  if (data.reportedAccountConfirmations !== undefined) {
    if (!object(data.reportedAccountConfirmations)) {
      throw new Error('Reported account confirmations need review.');
    }
    for (const [reportId, entry] of Object.entries(data.reportedAccountConfirmations)) {
      if (!object(entry) || typeof entry.confirmedBy !== 'string' || !entry.confirmedBy ||
          typeof entry.confirmedAt !== 'string' || !entry.confirmedAt ||
          entry.reportId !== reportId) {
        throw new Error('A reported account confirmation needs review.');
      }
    }
  }
  return data;
}

// Keep compatible values. The caller must confirm any listed values before clearing them.
export function planColumnChange(table, column) {
  const previousColumn = (table.columns || []).find((c) => c.id === column.id) || null;
  const incompatible = table.rows
    .filter((row) => {
      const converted = normalizeColumnTransitionValue(previousColumn, column, row.values[column.id]);
      return Boolean(validateValue(column, converted));
    })
    .map((row) => row.id);
  return { incompatible };
}

export function applyColumnChange(table, column, clearIncompatible = false) {
  const previousColumn = (table.columns || []).find((c) => c.id === column.id) || null;
  const { incompatible } = planColumnChange(table, column);
  if (incompatible.length && !clearIncompatible) throw new Error('Existing values are incompatible with this column.');
  const clear = new Set(incompatible);
  const exists = table.columns.some((c) => c.id === column.id);
  return {
    ...table,
    columns: exists ? table.columns.map((c) => (c.id === column.id ? column : c)) : [...table.columns, column],
    rows: table.rows.map((r) => {
      const nextVal = clear.has(r.id)
        ? ''
        : normalizeColumnTransitionValue(previousColumn, column, r.values[column.id]);
      return { ...r, values: { ...r.values, [column.id]: nextVal } };
    }),
  };
}

export function selectRows(rows, query, filter, sort) {
  const needle = query.trim().toLowerCase();
  return rows.filter((r) => !needle || Object.values(r.values).some((v) => String(v ?? '').toLowerCase().includes(needle)))
    .filter((r) => !filter.column || String(r.values[filter.column] ?? '').toLowerCase().includes(filter.value.toLowerCase()))
    .sort((a, b) => sort.id ? String(a.values[sort.id] ?? '').localeCompare(String(b.values[sort.id] ?? ''), undefined, { numeric: true }) * sort.direction : 0);
}
