import { STATUS_LABELS } from './chapterStore';
import { getMemberships } from './membershipService';
import { COMMITTEES } from './membershipRecords';
import { MOCK_USERS } from './mockUsers';
import { memberPointScopes, memberProgressScopes, membershipPointHistory } from './membershipPoints';
import { resolveAwardContext } from './activityContext';
import { backupChapterRaw } from './chapterStorage';
import {
  COLUMN_TYPES,
  SHARE_PERMISSION_KEYS,
  applyColumnChange,
  planColumnChange,
  selectRows,
  validateValue,
  validateWorkspace,
} from './databaseTableData';
import {
  DatabasePermissionError,
  assertTablePermission,
  canAccessDatabase,
  canAccessGeneralCommitteeDatabase,
  canAccessReportedAccounts,
  canConfirmAccountDeletion,
  canManageCommitteeTables,
  canManageMemberships,
  canViewCommitteeWorkspace,
  committeeById,
  committeeByName,
  describeShareContext,
  getAccessibleCommitteeIds,
  getEligibleShareRecipients,
  getMatchingActiveShares,
  isCentralLeadership,
  resolveCommitteeId,
  resolveTablePermissions,
} from './databasePermissions';

export {
  COLUMN_TYPES,
  SHARE_PERMISSION_KEYS,
  DatabasePermissionError,
  applyColumnChange,
  planColumnChange,
  selectRows,
  validateValue,
  canAccessDatabase,
  canAccessGeneralCommitteeDatabase,
  canAccessReportedAccounts,
  canConfirmAccountDeletion,
  canManageCommitteeTables,
  canManageMemberships,
  canViewCommitteeWorkspace,
  committeeById,
  committeeByName,
  getAccessibleCommitteeIds,
  getEligibleShareRecipients,
  isCentralLeadership,
  resolveCommitteeId,
  resolveTablePermissions,
};

export const COMMITTEE_NAMES = COMMITTEES.map((c) => c.name);
export const REPORTED_ACCOUNTS_SYSTEM_ID = 'reported-accounts';
const SYSTEM_VIEW_IDS = ['members', 'sessions', 'tasks', 'attendance', 'points', REPORTED_ACCOUNTS_SYSTEM_ID];
const KEY = 'aiche.databaseWorkspace.v2';
const LEGACY_KEY = 'aiche.databases.v1';
const id = () => globalThis.crypto?.randomUUID?.() || `db_${Date.now()}_${Math.random().toString(36).slice(2)}`;
const now = () => new Date().toISOString();

function legacyTables(legacy) {
  if (!legacy || typeof legacy !== 'object' || Array.isArray(legacy)) return [];
  return COMMITTEE_NAMES.flatMap((committee) => {
    const rows = legacy[committee];
    if (!Array.isArray(rows)) return [];
    const committeeId = resolveCommitteeId(committee);
    const labels = [
      ...new Set([
        ...(committee === 'OC'
          ? ['Place', 'Services', 'Address', 'Phone', 'Price', 'Last Price Update', 'Notes']
          : ['Name', 'Details', 'Notes']),
        ...rows.flatMap((row) => (row && typeof row === 'object' ? Object.keys(row) : [])),
      ]),
    ];
    const columns = labels.map((label) => ({ id: id(), label, type: 'Text', options: [] }));
    const timestamp = now();
    return [
      {
        id: id(),
        name: `${committee} records`,
        description: 'Imported from the previous Database workspace.',
        committeeId,
        committee,
        type: 'custom',
        columns,
        shares: [],
        rows: rows.map((row) => ({
          id: id(),
          values: Object.fromEntries(
            columns.map((column) => [column.id, String(row?.[column.label] ?? '')]),
          ),
        })),
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ];
  });
}

function migrateWorkspaceIfNeeded(data) {
  let changed = false;
  const tables = (data.tables || []).map((table) => {
    const matched = committeeById(table.committeeId) || committeeByName(table.committee);
    if (!matched) {
      throw new Error('A table owner committee needs review.');
    }
    const needsId = table.committeeId !== matched.id || table.committee !== matched.name;
    const needsShares = !Array.isArray(table.shares);
    if (!needsId && !needsShares) return table;
    changed = true;
    return {
      ...table,
      committeeId: matched.id,
      committee: matched.name,
      shares: Array.isArray(table.shares) ? table.shares : [],
    };
  });
  return { changed, data: changed ? { ...data, tables } : data };
}

function writeWorkspaceRaw(storage, key, raw) {
  try {
    storage.setItem(key, raw);
  } catch (cause) {
    const quota = cause?.name === 'QuotaExceededError' || cause?.name === 'NS_ERROR_DOM_QUOTA_REACHED';
    throw new Error(
      quota
        ? 'Browser storage is full. Free storage or export a copy before retrying.'
        : 'Could not save workspace changes. Check browser storage settings and retry.',
      { cause },
    );
  }
}

// Keep the original storage untouched. Never overwrite an unreadable workspace.
export function createDatabaseRepository(storage = localStorage) {
  let lastRaw;
  return {
    load() {
      const raw = storage.getItem(KEY);
      if (raw !== null) {
        let parsed;
        try {
          parsed = JSON.parse(raw);
          validateWorkspace(parsed);
        } catch (cause) {
          backupChapterRaw(storage, raw, 'aiche.databaseWorkspace.recovery.v1');
          throw new Error(
            'Saved database workspace data is unreadable. A recovery copy was preserved without overwriting existing data.',
            { cause },
          );
        }
        const { changed, data } = migrateWorkspaceIfNeeded(parsed);
        if (changed) {
          validateWorkspace(data);
          backupChapterRaw(storage, raw, 'aiche.databaseWorkspace.v2.beforeOwnershipMigration.v1');
          const migratedRaw = JSON.stringify(data);
          if (storage.getItem(KEY) !== raw) {
            throw new Error('The workspace changed. Reload before continuing.');
          }
          writeWorkspaceRaw(storage, KEY, migratedRaw);
          lastRaw = migratedRaw;
          return data;
        }
        lastRaw = raw;
        return data;
      }
      const legacy = storage.getItem(LEGACY_KEY);
      let parsedLegacy = null;
      if (legacy !== null) {
        try {
          parsedLegacy = JSON.parse(legacy);
        } catch (cause) {
          backupChapterRaw(storage, legacy, 'aiche.databaseWorkspace.legacyRecovery.v1');
          throw new Error(
            'Legacy database data is unreadable. A recovery copy was preserved without overwriting existing data.',
            { cause },
          );
        }
      }
      const data = {
        version: 2,
        tables: parsedLegacy ? legacyTables(parsedLegacy) : [],
        activity: [],
        recent: [],
      };
      validateWorkspace(data);
      if (legacy !== null) {
        backupChapterRaw(storage, legacy, 'aiche.databaseWorkspace.legacyBackup.v1');
      }
      const serialized = JSON.stringify(data);
      if (storage.getItem(KEY) !== null) throw new Error('The workspace changed. Reload before continuing.');
      writeWorkspaceRaw(storage, KEY, serialized);
      lastRaw = serialized;
      return data;
    },
    save(data) {
      validateWorkspace(data);
      if (lastRaw === undefined || storage.getItem(KEY) !== lastRaw) {
        throw new Error('The workspace changed. Reload before saving.');
      }
      const raw = JSON.stringify(data);
      writeWorkspaceRaw(storage, KEY, raw);
      lastRaw = raw;
    },
    hasLoaded() {
      return lastRaw !== undefined;
    },
  };
}

export function newColumn(label, type = 'Text', options = []) {
  return { id: id(), label: label.trim(), type, options };
}

export function newTable(committeeOrId, name, description) {
  const committeeObj = committeeById(committeeOrId) || committeeByName(committeeOrId);
  if (!committeeObj) throw new Error('Choose a valid committee.');
  const timestamp = now();
  return {
    id: id(),
    committeeId: committeeObj.id,
    committee: committeeObj.name,
    name: name.trim(),
    description: description.trim(),
    type: 'custom',
    columns: [newColumn('Name')],
    shares: [],
    rows: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function newRow(values = {}) {
  return { id: id(), values };
}

export function resolveActivityCommitteeId(entry, tables = [], allActivity = []) {
  const direct = resolveCommitteeId(entry?.metadata?.committeeId);
  if (direct) return direct;
  const active = (tables || []).find((t) => t.id === entry?.tableId);
  if (active) {
    return active.committeeId || resolveCommitteeId(active.committee);
  }
  const sibling = (allActivity || []).find(
    (other) => other?.tableId === entry?.tableId && resolveCommitteeId(other?.metadata?.committeeId),
  );
  return sibling ? resolveCommitteeId(sibling.metadata.committeeId) : null;
}

export function recordChange(
  data,
  tables,
  action,
  tableId,
  recordId = null,
  { actorId = null, columnId = null, metadata = null } = {},
) {
  const sourceTable =
    (tables || []).find((t) => t.id === tableId) ||
    (data.tables || []).find((t) => t.id === tableId);
  const resolvedCommitteeId =
    resolveCommitteeId(metadata?.committeeId) ||
    sourceTable?.committeeId ||
    resolveCommitteeId(sourceTable?.committee) ||
    null;
  const nextMetadata =
    metadata || resolvedCommitteeId || sourceTable?.name
      ? {
          ...(metadata || {}),
          ...(resolvedCommitteeId ? { committeeId: resolvedCommitteeId } : {}),
          ...(sourceTable?.name && !metadata?.tableName && !metadata?.name ? { tableName: sourceTable.name } : {}),
        }
      : null;

  const entry = {
    id: id(),
    action,
    tableId,
    recordId,
    ...(columnId ? { columnId } : {}),
    ...(actorId ? { actorId } : {}),
    ...(nextMetadata ? { metadata: nextMetadata } : {}),
    timestamp: now(),
  };
  return {
    ...data,
    tables,
    activity: [entry, ...(data.activity || [])].slice(0, 500),
  };
}

export function touchTable(table) {
  return { ...table, updatedAt: now() };
}

export function markRecent(data, recentKey) {
  return {
    ...data,
    recent: [recentKey, ...(data.recent || []).filter((x) => x !== recentKey)].slice(0, 8),
  };
}

function normalizePermissions(permissions = {}) {
  return Object.fromEntries(
    SHARE_PERMISSION_KEYS.map((key) => [key, Boolean(permissions[key])]),
  );
}

function normalizeRowValues(columns, rawValues = {}) {
  const values = {};
  for (const col of columns) {
    if (col.type === 'Checkbox') {
      values[col.id] = rawValues[col.id] === true;
    } else if (rawValues[col.id] !== undefined) {
      values[col.id] = rawValues[col.id];
    }
  }
  return values;
}

function escapeCsvCell(value) {
  const str = typeof value === 'boolean' ? (value ? 'Yes' : 'No') : String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function formatTableAsCsv(table) {
  const header = table.columns.map((c) => escapeCsvCell(c.label)).join(',');
  const lines = table.rows.map((row) =>
    table.columns.map((c) => escapeCsvCell(row.values?.[c.id])).join(','),
  );
  return [header, ...lines].join('\r\n');
}

// System views are projections of the existing chapter store and link back to their owning pages.
export function systemViews(committee, store) {
  const allMemberships = getMemberships(store);
  const committeeMemberships = allMemberships.filter((m) => m.committee === committee);
  const activeMemberships = committeeMemberships.filter((m) => m.status === 'Active');
  const activeMembers = activeMemberships
    .map((membership) => ({
      membership,
      member: (store.members || []).find((m) => m.id === membership.memberId),
    }))
    .filter((entry) => entry.member);
  const allCommitteeMembers = committeeMemberships
    .map((membership) => ({
      membership,
      member: (store.members || []).find((m) => m.id === membership.memberId),
    }))
    .filter((entry) => entry.member);

  const sessions = (store.sessions || []).filter(
    (s) =>
      s.owner === committee ||
      s.visibility === 'public' ||
      (s.targetCommittees || []).includes(committee),
  );
  const tasks = (store.tasks || []).filter(
    (t) =>
      t.owner === committee ||
      t.visibility === 'public' ||
      (t.targetCommittees || []).includes(committee),
  );

  return [
    {
      id: 'members',
      name: 'Members',
      columns: ['Member ID', 'Name', 'Username', 'Status', 'Position', 'Active committees', 'Session progress'],
      rows: activeMembers.map(({ member: m, membership }) => {
        const activeCommittees = allMemberships
          .filter((p) => p.memberId === m.id && p.status === 'Active')
          .map((p) => p.committee);
        return {
          id: membership.id || `${committee}:${m.id}`,
          values: [
            m.memberId || m.id,
            m.name,
            m.username,
            membership.status || 'Not recorded',
            membership.position || 'Not recorded',
            activeCommittees.join(', '),
            memberProgressScopes(store, m.id, membership.id).find((p) => p.label === 'Sessions')?.fraction || '—',
          ],
        };
      }),
      link: '/admin/member-progress',
    },
    {
      id: 'sessions',
      name: 'Sessions',
      columns: ['Title', 'Date', 'Organizer', 'Audience', 'Status'],
      rows: sessions.map((s) => ({
        id: s.id,
        values: [
          s.title,
          s.date,
          s.owner,
          s.visibility === 'public'
            ? 'Public (All committees)'
            : (s.targetCommittees || []).join(', ') || s.owner,
          s.status,
        ],
      })),
      link: '/sessions',
    },
    {
      id: 'tasks',
      name: 'Tasks',
      columns: ['Title', 'Deadline', 'Organizer', 'Audience', 'Status'],
      rows: tasks.map((t) => ({
        id: t.id,
        values: [
          t.title,
          t.deadline || '—',
          t.owner,
          t.visibility === 'public'
            ? 'Public (All committees)'
            : (t.targetCommittees || []).join(', ') || t.owner,
          t.status,
        ],
      })),
      link: '/sessions',
    },
    {
      id: 'attendance',
      name: 'Attendance',
      columns: ['Member', 'Session', 'Organizer', 'Attendance', 'Updated'],
      rows: sessions.flatMap((s) =>
        allCommitteeMembers.flatMap(({ member: m, membership }) => {
          const score = store.sessionScores?.[`${s.id}:${m.id}`];
          return score?.attendance &&
            resolveAwardContext(store, 'session', s.id, m.id).membershipIds.includes(membership.id)
            ? [
                {
                  id: `${s.id}:${membership.id}`,
                  values: [
                    m.name,
                    s.title,
                    s.owner || '—',
                    STATUS_LABELS[score.attendance] || score.attendance,
                    score.updatedAt || s.date || '—',
                  ],
                },
              ]
            : [];
        }),
      ),
      link: '/admin/attendance',
    },
    {
      id: 'points',
      name: 'Points',
      columns: ['Member ID', 'Member', 'Membership', 'Committee points', 'Chapter-wide points', 'History entries'],
      rows: committeeMemberships.flatMap((membership) => {
        const member = (store.members || []).find((m) => m.id === membership.memberId);
        if (!member) return [];
        const scopes = memberPointScopes(store, membership.memberId);
        const period = scopes.periods.find((p) => p.membership.id === membership.id);
        if (!period) return [];
        return [
          {
            id: membership.id,
            values: [
              member.memberId || member.id,
              member.name,
              `${membership.position} · ${membership.status}`,
              period.total,
              scopes.chapter.total,
              membershipPointHistory(store, member.id, membership.id).length,
            ],
          },
        ];
      }),
      link: '/admin/points',
    },
  ];
}

// ============================================================
// SERVICE LAYER WITH CENTRALIZED PERMISSION ENFORCEMENT
// ============================================================

function buildReportedAccountsData(chapterStore, workspaceData) {
  const reports = Array.isArray(chapterStore?.reportedAccounts) ? chapterStore.reportedAccounts : [];
  const confirmations = workspaceData?.reportedAccountConfirmations || {};
  const enrichedReports = reports.map((report) => {
    const confirmation = confirmations[report.id] || null;
    return {
      ...report,
      confirmation,
      deletionConfirmed: Boolean(confirmation),
      effectiveStatus: confirmation
        ? 'Deletion confirmed — pending backend removal'
        : report.status || 'Pending review',
    };
  });

  return {
    reports: enrichedReports,
    confirmations,
    backendDeletionAvailable: false,
    view: {
      id: REPORTED_ACCOUNTS_SYSTEM_ID,
      name: 'Reported Accounts',
      protected: true,
      columns: [
        'Report ID',
        'Account ID',
        'Username',
        'Name',
        'Role',
        'Committee',
        'Reason',
        'Reported By',
        'Reported At',
        'Status',
        'Confirmation Audit',
      ],
      rows: enrichedReports.map((r) => ({
        id: r.id,
        values: [
          r.id,
          r.accountId || r.memberId || '—',
          r.username || '—',
          r.name || '—',
          r.role || '—',
          r.committee || '—',
          r.reason || r.details || 'Not specified',
          r.reportedBy || '—',
          r.reportedAt || '—',
          r.effectiveStatus,
          r.confirmation
            ? `Confirmed by ${r.confirmation.confirmedByName || r.confirmation.confirmedBy} (${r.confirmation.confirmedByRole}) at ${new Date(r.confirmation.confirmedAt).toLocaleString()}`
            : 'Pending leadership review',
        ],
      })),
      link: '/database?committee=General%20Committee&table=reported-accounts',
    },
  };
}

export function filterWorkspaceForUser(rawData, user, chapterStore = null) {
  if (!rawData) return rawData;
  const rawTables = rawData.tables || [];
  const rawActivity = rawData.activity || [];
  const isCentral = canAccessGeneralCommitteeDatabase(user);
  const canSeeReports = canAccessReportedAccounts(user);

  const visibleTables = [];
  const visibleTableById = new Map();
  const visibleViewIds = new Set();

  for (const table of rawTables) {
    const perms = resolveTablePermissions(user, table, chapterStore);
    if (perms.accessSource === 'none') continue;
    const projected = {
      ...table,
      rows: perms.view ? table.rows : [],
      shares: perms.manageSharing ? table.shares || [] : perms.matchingShares || [],
    };
    visibleTables.push(projected);
    visibleTableById.set(table.id, perms);
    if (perms.view) visibleViewIds.add(table.id);
  }

  const rawTableById = new Map(rawTables.map((t) => [t.id, t]));
  const filteredActivity = rawActivity.filter((entry) => {
    if (entry.tableId === REPORTED_ACCOUNTS_SYSTEM_ID) {
      return canSeeReports;
    }
    const activeTable = rawTableById.get(entry.tableId);
    if (activeTable) {
      const perms = visibleTableById.get(activeTable.id);
      const ownerId = activeTable.committeeId || resolveCommitteeId(activeTable.committee);
      return Boolean(perms?.view || canManageCommitteeTables(user, ownerId));
    }
    const ownerId = resolveActivityCommitteeId(entry, rawTables, rawActivity);
    if (!ownerId || ownerId === 'general') {
      return isCentral;
    }
    return canViewCommitteeWorkspace(user, ownerId, chapterStore);
  });

  const filteredRecent = (rawData.recent || []).filter((recentKey) => {
    const [scope, itemId] = String(recentKey).split(':');
    if (scope === 'shared') {
      return visibleTableById.has(itemId);
    }
    if (!canViewCommitteeWorkspace(user, scope, chapterStore)) return false;
    if (itemId === REPORTED_ACCOUNTS_SYSTEM_ID) return canSeeReports;
    if (SYSTEM_VIEW_IDS.includes(itemId)) return true;
    const matched = rawTableById.get(itemId);
    const matchedScope = matched ? (matched.committeeId || resolveCommitteeId(matched.committee)) : null;
    const requestedScope = resolveCommitteeId(scope);
    return Boolean(matched && matchedScope === requestedScope && visibleViewIds.has(itemId));
  });

  return {
    ...rawData,
    tables: visibleTables,
    activity: filteredActivity,
    recent: filteredRecent,
    ...(canSeeReports && rawData.reportedAccountConfirmations
      ? { reportedAccountConfirmations: rawData.reportedAccountConfirmations }
      : {}),
    reportedAccountConfirmations: canSeeReports ? (rawData.reportedAccountConfirmations || {}) : {},
  };
}

export function createDatabaseService(storage = localStorage, users = MOCK_USERS) {
  const repository = createDatabaseRepository(storage);
  let cachedData = null;

  function assertDatabaseAccess(user) {
    if (!canAccessDatabase(user)) {
      throw new DatabasePermissionError('Database workspace access is restricted.');
    }
  }

  function assertNotProtectedSystemTable(tableId) {
    if (tableId === REPORTED_ACCOUNTS_SYSTEM_ID) {
      throw new DatabasePermissionError(
        'Reported Accounts is a protected central leadership system section and cannot be modified or shared as a custom table.',
        { tableId },
      );
    }
  }

  function refreshSnapshot() {
    cachedData = repository.load();
    return cachedData;
  }

  function ensureSnapshot() {
    if (!repository.hasLoaded() || !cachedData) {
      return refreshSnapshot();
    }
    return cachedData;
  }

  function commitSnapshot(next) {
    repository.save(next);
    cachedData = next;
    return next;
  }

  function findTableOrThrow(data, tableId) {
    assertNotProtectedSystemTable(tableId);
    const table = (data.tables || []).find((t) => t.id === tableId);
    if (!table) {
      throw new Error('Table not found.');
    }
    return table;
  }

  return {
    loadWorkspace(user, chapterStore = null) {
      assertDatabaseAccess(user);
      return filterWorkspaceForUser(refreshSnapshot(), user, chapterStore);
    },

    listAccessibleCommittees(user, chapterStore) {
      assertDatabaseAccess(user);
      const ids = getAccessibleCommitteeIds(user, chapterStore);
      return COMMITTEES.filter((c) => ids.includes(c.id));
    },

    listCommitteeTables(user, committeeOrId, chapterStore) {
      assertDatabaseAccess(user);
      const committeeId = resolveCommitteeId(committeeOrId);
      if (!canViewCommitteeWorkspace(user, committeeId, chapterStore)) {
        throw new DatabasePermissionError('You do not have access to this committee workspace.');
      }
      const data = filterWorkspaceForUser(refreshSnapshot(), user, chapterStore);
      return (data.tables || []).filter(
        (t) => (t.committeeId || resolveCommitteeId(t.committee)) === committeeId,
      );
    },

    getReportedAccounts(user, chapterStore) {
      assertDatabaseAccess(user);
      if (!canAccessReportedAccounts(user)) {
        throw new DatabasePermissionError(
          'Only President, Vice President, and Secretary can access Reported Accounts.',
          { section: REPORTED_ACCOUNTS_SYSTEM_ID },
        );
      }
      const data = refreshSnapshot();
      return buildReportedAccountsData(chapterStore, data);
    },

    confirmReportedAccountDeletion(user, reportId, { confirmed = false } = {}, chapterStore = null) {
      assertDatabaseAccess(user);
      if (!canConfirmAccountDeletion(user)) {
        throw new DatabasePermissionError(
          'Only President, Vice President, and Secretary can confirm reported account deletion.',
          { permission: 'confirm_reported_account_deletion' },
        );
      }
      if (confirmed !== true) {
        throw new Error('Explicit confirmation is required before confirming reported account deletion.');
      }
      const reports = Array.isArray(chapterStore?.reportedAccounts) ? chapterStore.reportedAccounts : [];
      const report = reports.find((entry) => entry && entry.id === reportId);
      if (!report) {
        throw new Error('Reported account entry not found.');
      }
      const data = ensureSnapshot();
      const existingConfirmations = data.reportedAccountConfirmations || {};
      if (existingConfirmations[reportId]) {
        throw new Error('Deletion for this reported account has already been confirmed.');
      }
      const confirmedAt = now();
      const confirmation = {
        reportId,
        accountId: report.accountId || report.memberId || null,
        username: report.username || null,
        confirmedBy: user.id,
        confirmedByName: user.name || user.username || user.id,
        confirmedByRole: user.role,
        confirmedAt,
        status: 'confirmed_pending_backend',
      };
      const baseWithConfirmation = {
        ...data,
        reportedAccountConfirmations: {
          ...existingConfirmations,
          [reportId]: confirmation,
        },
      };
      const next = recordChange(
        baseWithConfirmation,
        data.tables,
        'Reported account deletion confirmed',
        REPORTED_ACCOUNTS_SYSTEM_ID,
        reportId,
        {
          actorId: user.id,
          metadata: {
            committeeId: 'general',
            reportId,
            accountId: confirmation.accountId,
            username: confirmation.username,
            confirmedBy: confirmation.confirmedBy,
            confirmedByName: confirmation.confirmedByName,
            confirmedByRole: confirmation.confirmedByRole,
            confirmedAt,
            deletionStatus: confirmation.status,
          },
        },
      );
      commitSnapshot(next);
      return {
        data: filterWorkspaceForUser(next, user, chapterStore),
        confirmation,
        backendRequired: true,
        message:
          'Deletion confirmation recorded in audit history. Permanent user account deletion requires the separate backend service.',
      };
    },

    getSystemViews(user, committeeOrId, chapterStore) {
      assertDatabaseAccess(user);
      const committeeObj = committeeById(committeeOrId) || committeeByName(committeeOrId);
      if (!committeeObj || !canViewCommitteeWorkspace(user, committeeObj.id, chapterStore)) {
        throw new DatabasePermissionError('You do not have access to this committee workspace.');
      }
      const views = systemViews(committeeObj.name, chapterStore);
      if (committeeObj.id === 'general' && canAccessReportedAccounts(user)) {
        const data = repository.hasLoaded() && cachedData ? cachedData : refreshSnapshot();
        return [buildReportedAccountsData(chapterStore, data).view, ...views];
      }
      return views;
    },

    listSharedWithMe(user, chapterStore) {
      assertDatabaseAccess(user);
      const data = refreshSnapshot();
      const results = [];
      for (const table of data.tables || []) {
        const ownerId = table.committeeId || resolveCommitteeId(table.committee);
        if (ownerId === 'general' && !canAccessGeneralCommitteeDatabase(user)) continue;
        if (canManageCommitteeTables(user, ownerId)) continue;
        const matching = getMatchingActiveShares(user, table, chapterStore);
        if (!matching.length) continue;
        const perms = resolveTablePermissions(user, table, chapterStore);
        const ownerCommittee = committeeById(ownerId);
        results.push({
          table,
          tableId: table.id,
          tableName: table.name,
          description: table.description,
          ownerCommitteeId: ownerId,
          ownerCommittee: ownerCommittee?.name || table.committee,
          permissions: {
            view: perms.view,
            add: perms.add,
            edit: perms.edit,
            delete: perms.delete,
            export: perms.export,
          },
          contexts: matching.map((s) => describeShareContext(s, user, chapterStore)),
          status: 'Active',
        });
      }
      return results;
    },

    readTable(user, tableId, chapterStore) {
      assertDatabaseAccess(user);
      const data = refreshSnapshot();
      const table = findTableOrThrow(data, tableId);
      const perms = assertTablePermission(user, table, 'view', chapterStore);
      return { table, permissions: perms };
    },

    getTableAccessState(user, tableId, chapterStore) {
      assertDatabaseAccess(user);
      const data = refreshSnapshot();
      const table = findTableOrThrow(data, tableId);
      const permissions = resolveTablePermissions(user, table, chapterStore);
      if (permissions.accessSource === 'none') {
        throw new DatabasePermissionError('You do not have access to this table.');
      }
      return {
        table: permissions.view ? table : { ...table, rows: [] },
        permissions,
      };
    },

    recordRecentTable(user, recentKey, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const [committeePart, idPart] = String(recentKey).split(':');
      if (committeePart === 'shared') {
        assertNotProtectedSystemTable(idPart);
        const table = (data.tables || []).find((t) => t.id === idPart);
        if (!table || resolveTablePermissions(user, table, chapterStore).accessSource === 'none') {
          throw new DatabasePermissionError('Cannot record recent access to an inaccessible table.');
        }
      } else {
        if (!canViewCommitteeWorkspace(user, committeePart, chapterStore)) {
          throw new DatabasePermissionError('Cannot record recent access to an inaccessible workspace.');
        }
        if (idPart === REPORTED_ACCOUNTS_SYSTEM_ID && !canAccessReportedAccounts(user)) {
          throw new DatabasePermissionError('Cannot record recent access to an inaccessible system view.');
        }
        if (!SYSTEM_VIEW_IDS.includes(idPart)) {
          const table = (data.tables || []).find((t) => t.id === idPart);
          if (!table || resolveTablePermissions(user, table, chapterStore).accessSource === 'none') {
            throw new DatabasePermissionError('Cannot record recent access to an inaccessible table.');
          }
        }
      }
      const next = markRecent(data, recentKey);
      commitSnapshot(next);
      return filterWorkspaceForUser(next, user, chapterStore);
    },

    createCustomTable(user, { committeeId, committee, name, description = '' }, chapterStore = null) {
      assertDatabaseAccess(user);
      const resolvedId = resolveCommitteeId(committeeId || committee);
      if (!canManageCommitteeTables(user, resolvedId)) {
        throw new DatabasePermissionError('You do not have permission to create tables in this committee.');
      }
      const trimmedName = String(name || '').trim();
      if (!trimmedName) throw new Error('Enter a table name.');
      const data = ensureSnapshot();
      const created = newTable(resolvedId, trimmedName, String(description || ''));
      const next = recordChange(data, [...data.tables, created], 'Table created', created.id, null, {
        actorId: user.id,
        metadata: { committeeId: created.committeeId, name: created.name },
      });
      commitSnapshot(next);
      return { data: filterWorkspaceForUser(next, user, chapterStore), table: created };
    },

    updateCustomTable(user, tableId, { name, description = '' }, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const table = findTableOrThrow(data, tableId);
      assertTablePermission(user, table, 'manageTable', chapterStore);
      const trimmedName = String(name || '').trim();
      if (!trimmedName) throw new Error('Enter a table name.');
      const updated = touchTable({
        ...table,
        name: trimmedName,
        description: String(description || '').trim(),
      });
      const next = recordChange(
        data,
        data.tables.map((t) => (t.id === updated.id ? updated : t)),
        'Table updated',
        updated.id,
        null,
        { actorId: user.id, metadata: { committeeId: updated.committeeId, name: updated.name } },
      );
      commitSnapshot(next);
      return { data: filterWorkspaceForUser(next, user, chapterStore), table: updated };
    },

    deleteCustomTable(user, tableId, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const table = findTableOrThrow(data, tableId);
      assertTablePermission(user, table, 'manageTable', chapterStore);
      const nextBase = {
        ...data,
        recent: (data.recent || []).filter((r) => !r.endsWith(`:${table.id}`)),
      };
      const next = recordChange(
        nextBase,
        data.tables.filter((t) => t.id !== table.id),
        'Table deleted',
        table.id,
        null,
        { actorId: user.id, metadata: { name: table.name, committeeId: table.committeeId } },
      );
      commitSnapshot(next);
      return { data: filterWorkspaceForUser(next, user, chapterStore) };
    },

    saveTableColumn(user, tableId, columnInput, { clearIncompatible = false } = {}, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const table = findTableOrThrow(data, tableId);
      assertTablePermission(user, table, 'manageStructure', chapterStore);

      const label = String(columnInput.label || '').trim();
      if (!label) throw new Error('Enter a column name.');
      const type = columnInput.type || 'Text';
      if (!COLUMN_TYPES.includes(type)) throw new Error('Choose a valid column type.');
      const options = type === 'Single Select'
        ? [...new Set((columnInput.options || []).map((o) => String(o).trim()).filter(Boolean))]
        : [];
      if (type === 'Single Select' && !options.length) {
        throw new Error('Add at least one option for Single Select.');
      }

      const isEdit = Boolean(columnInput.id && table.columns.some((c) => c.id === columnInput.id));
      const column = isEdit
        ? { id: columnInput.id, label, type, options }
        : newColumn(label, type, options);

      const { incompatible } = planColumnChange(table, column);
      if (incompatible.length && !clearIncompatible) {
        const err = new Error(
          `${incompatible.length} record${incompatible.length === 1 ? '' : 's'} have incompatible values that will be cleared.`,
        );
        err.code = 'CONFIRM_COLUMN_CHANGE';
        err.incompatible = incompatible;
        throw err;
      }

      const updated = touchTable(applyColumnChange(table, column, clearIncompatible));
      const next = recordChange(
        data,
        data.tables.map((t) => (t.id === updated.id ? updated : t)),
        isEdit ? 'Column updated' : 'Column added',
        updated.id,
        null,
        {
          actorId: user.id,
          columnId: column.id,
          metadata: {
            committeeId: updated.committeeId,
            label: column.label,
            type: column.type,
            clearedRecords: incompatible.length,
          },
        },
      );
      commitSnapshot(next);
      return { data: filterWorkspaceForUser(next, user, chapterStore), table: updated, column };
    },

    deleteTableColumn(user, tableId, columnId, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const table = findTableOrThrow(data, tableId);
      assertTablePermission(user, table, 'manageStructure', chapterStore);
      const target = table.columns.find((c) => c.id === columnId);
      if (!target) throw new Error('Column not found.');
      const updated = touchTable({
        ...table,
        columns: table.columns.filter((c) => c.id !== columnId),
        rows: table.rows.map((r) => ({
          ...r,
          values: Object.fromEntries(Object.entries(r.values).filter(([key]) => key !== columnId)),
        })),
      });
      const next = recordChange(
        data,
        data.tables.map((t) => (t.id === updated.id ? updated : t)),
        'Column deleted',
        updated.id,
        null,
        {
          actorId: user.id,
          columnId,
          metadata: { committeeId: updated.committeeId, label: target.label },
        },
      );
      commitSnapshot(next);
      return { data: filterWorkspaceForUser(next, user, chapterStore), table: updated };
    },

    reorderTableColumns(user, tableId, index, delta, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const table = findTableOrThrow(data, tableId);
      assertTablePermission(user, table, 'manageStructure', chapterStore);
      const targetIndex = index + delta;
      if (index < 0 || index >= table.columns.length || targetIndex < 0 || targetIndex >= table.columns.length) {
        return { data: filterWorkspaceForUser(data, user, chapterStore), table };
      }
      const columns = [...table.columns];
      [columns[index], columns[targetIndex]] = [columns[targetIndex], columns[index]];
      const updated = touchTable({ ...table, columns });
      const next = recordChange(
        data,
        data.tables.map((t) => (t.id === updated.id ? updated : t)),
        'Columns reordered',
        updated.id,
        null,
        {
          actorId: user.id,
          columnId: columns[targetIndex].id,
          metadata: { committeeId: updated.committeeId },
        },
      );
      commitSnapshot(next);
      return { data: filterWorkspaceForUser(next, user, chapterStore), table: updated };
    },

    addTableRow(user, tableId, rawValues, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const table = findTableOrThrow(data, tableId);
      const perms = assertTablePermission(user, table, 'add', chapterStore);

      const values = normalizeRowValues(table.columns, rawValues);
      for (const col of table.columns) {
        const err = validateValue(col, values[col.id]);
        if (err) throw new Error(`${col.label} — ${err}`);
      }
      const row = newRow(values);
      const updated = touchTable({ ...table, rows: [...table.rows, row] });
      const next = recordChange(
        data,
        data.tables.map((t) => (t.id === updated.id ? updated : t)),
        'Record added',
        updated.id,
        row.id,
        { actorId: user.id, metadata: { committeeId: updated.committeeId } },
      );
      commitSnapshot(next);
      return {
        data: filterWorkspaceForUser(next, user, chapterStore),
        table: perms.view ? updated : { ...updated, rows: [] },
        row,
      };
    },

    updateTableRow(user, tableId, rowId, rawValues, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const table = findTableOrThrow(data, tableId);
      const perms = assertTablePermission(user, table, 'edit', chapterStore);

      const existing = table.rows.find((r) => r.id === rowId);
      if (!existing) throw new Error('Record not found.');
      const values = normalizeRowValues(table.columns, rawValues);
      for (const col of table.columns) {
        const err = validateValue(col, values[col.id]);
        if (err) throw new Error(`${col.label} — ${err}`);
      }
      const row = { ...existing, values };
      const updated = touchTable({
        ...table,
        rows: table.rows.map((r) => (r.id === rowId ? row : r)),
      });
      const next = recordChange(
        data,
        data.tables.map((t) => (t.id === updated.id ? updated : t)),
        'Record updated',
        updated.id,
        row.id,
        { actorId: user.id, metadata: { committeeId: updated.committeeId } },
      );
      commitSnapshot(next);
      return {
        data: filterWorkspaceForUser(next, user, chapterStore),
        table: perms.view ? updated : { ...updated, rows: [] },
        row,
      };
    },

    deleteTableRow(user, tableId, rowId, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const table = findTableOrThrow(data, tableId);
      const perms = assertTablePermission(user, table, 'delete', chapterStore);

      if (!table.rows.some((r) => r.id === rowId)) throw new Error('Record not found.');
      const updated = touchTable({
        ...table,
        rows: table.rows.filter((r) => r.id !== rowId),
      });
      const next = recordChange(
        data,
        data.tables.map((t) => (t.id === updated.id ? updated : t)),
        'Record deleted',
        updated.id,
        rowId,
        { actorId: user.id, metadata: { committeeId: updated.committeeId } },
      );
      commitSnapshot(next);
      return {
        data: filterWorkspaceForUser(next, user, chapterStore),
        table: perms.view ? updated : { ...updated, rows: [] },
      };
    },

    exportTableData(user, tableId, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const table = findTableOrThrow(data, tableId);
      assertTablePermission(user, table, 'export', chapterStore);

      const csv = formatTableAsCsv(table);
      const next = recordChange(
        data,
        data.tables,
        'Table exported',
        table.id,
        null,
        {
          actorId: user.id,
          metadata: { committeeId: table.committeeId, format: 'csv', rowCount: table.rows.length },
        },
      );
      commitSnapshot(next);
      return {
        data: filterWorkspaceForUser(next, user, chapterStore),
        csv,
        fileName: `${table.name.replace(/[^a-z0-9-_]+/gi, '_') || 'table'}.csv`,
      };
    },

    listTableShares(user, tableId, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = refreshSnapshot();
      const table = findTableOrThrow(data, tableId);
      assertTablePermission(user, table, 'manageSharing', chapterStore);
      return table.shares || [];
    },

    grantTableAccess(user, tableId, { recipientType, recipientId, permissions }, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const table = findTableOrThrow(data, tableId);
      assertTablePermission(user, table, 'manageSharing', chapterStore);

      const ownerId = table.committeeId || resolveCommitteeId(table.committee);
      if (!['committee', 'user'].includes(recipientType) || !recipientId) {
        throw new Error('Choose a valid recipient.');
      }
      let recipientName = recipientId;
      if (recipientType === 'committee') {
        const targetCommittee = committeeById(recipientId);
        if (!targetCommittee || targetCommittee.id === 'general' || targetCommittee.id === ownerId) {
          throw new Error('Choose another eligible committee.');
        }
        recipientName = targetCommittee.name;
      } else {
        const targetUser = users.find((u) => u.id === recipientId);
        if (!targetUser || !canAccessDatabase(targetUser) || isCentralLeadership(targetUser)) {
          throw new Error('Choose an eligible user.');
        }
        recipientName = `${targetUser.name} (${targetUser.username})`;
      }

      const existingShares = table.shares || [];
      if (
        existingShares.some(
          (s) =>
            s.status === 'active' &&
            s.recipientType === recipientType &&
            s.recipientId === recipientId,
        )
      ) {
        const err = new Error('This recipient already has an active grant on this table.');
        err.code = 'DUPLICATE_GRANT';
        throw err;
      }

      const normalizedPerms = normalizePermissions(permissions);
      if (!Object.values(normalizedPerms).some(Boolean)) {
        throw new Error('Select at least one permission to grant.');
      }

      const grant = {
        id: id(),
        recipientType,
        recipientId,
        recipientName,
        permissions: normalizedPerms,
        status: 'active',
        grantedBy: user.id,
        grantedByName: user.name || user.username || user.id,
        grantedAt: now(),
        updatedBy: null,
        updatedAt: null,
        revokedBy: null,
        revokedAt: null,
      };

      const updated = touchTable({ ...table, shares: [...existingShares, grant] });
      const next = recordChange(
        data,
        data.tables.map((t) => (t.id === updated.id ? updated : t)),
        'Sharing granted',
        updated.id,
        null,
        {
          actorId: user.id,
          metadata: {
            committeeId: updated.committeeId,
            shareId: grant.id,
            recipientType,
            recipientId,
            recipientName,
            permissions: normalizedPerms,
          },
        },
      );
      commitSnapshot(next);
      return { data: filterWorkspaceForUser(next, user, chapterStore), table: updated, grant };
    },

    updateTableShare(user, tableId, shareId, permissions, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const table = findTableOrThrow(data, tableId);
      assertTablePermission(user, table, 'manageSharing', chapterStore);

      const shares = table.shares || [];
      const existing = shares.find((s) => s.id === shareId);
      if (!existing) throw new Error('Sharing grant not found.');
      if (existing.status !== 'active') throw new Error('Revoked grants cannot be edited.');

      const normalizedPerms = normalizePermissions(permissions);
      if (!Object.values(normalizedPerms).some(Boolean)) {
        throw new Error('Select at least one permission or revoke access instead.');
      }

      const updatedGrant = {
        ...existing,
        permissions: normalizedPerms,
        updatedBy: user.id,
        updatedByName: user.name || user.username || user.id,
        updatedAt: now(),
      };

      const updated = touchTable({
        ...table,
        shares: shares.map((s) => (s.id === shareId ? updatedGrant : s)),
      });
      const next = recordChange(
        data,
        data.tables.map((t) => (t.id === updated.id ? updated : t)),
        'Permissions updated',
        updated.id,
        null,
        {
          actorId: user.id,
          metadata: {
            committeeId: updated.committeeId,
            shareId,
            recipientType: existing.recipientType,
            recipientId: existing.recipientId,
            permissions: normalizedPerms,
          },
        },
      );
      commitSnapshot(next);
      return { data: filterWorkspaceForUser(next, user, chapterStore), table: updated, grant: updatedGrant };
    },

    revokeTableShare(user, tableId, shareId, chapterStore = null) {
      assertDatabaseAccess(user);
      const data = ensureSnapshot();
      const table = findTableOrThrow(data, tableId);
      assertTablePermission(user, table, 'manageSharing', chapterStore);

      const shares = table.shares || [];
      const existing = shares.find((s) => s.id === shareId);
      if (!existing) throw new Error('Sharing grant not found.');
      if (existing.status === 'revoked') {
        return { data: filterWorkspaceForUser(data, user, chapterStore), table, grant: existing };
      }

      const revokedGrant = {
        ...existing,
        status: 'revoked',
        revokedBy: user.id,
        revokedByName: user.name || user.username || user.id,
        revokedAt: now(),
      };

      const updated = touchTable({
        ...table,
        shares: shares.map((s) => (s.id === shareId ? revokedGrant : s)),
      });
      const next = recordChange(
        data,
        data.tables.map((t) => (t.id === updated.id ? updated : t)),
        'Access revoked',
        updated.id,
        null,
        {
          actorId: user.id,
          metadata: {
            committeeId: updated.committeeId,
            shareId,
            recipientType: existing.recipientType,
            recipientId: existing.recipientId,
          },
        },
      );
      commitSnapshot(next);
      return { data: filterWorkspaceForUser(next, user, chapterStore), table: updated, grant: revokedGrant };
    },
  };
}
