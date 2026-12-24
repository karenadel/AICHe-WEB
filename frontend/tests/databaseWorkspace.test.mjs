import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true },
  appType: 'custom',
});
after(() => server.close());

const db = await server.ssrLoadModule('/src/services/databaseService.js');
const tableData = await server.ssrLoadModule('/src/services/databaseTableData.js');
const auth = await server.ssrLoadModule('/src/services/authService.js');
const { MOCK_USERS } = await server.ssrLoadModule('/src/services/mockUsers.js');
const membership = await server.ssrLoadModule('/src/services/membershipService.js');
const context = await server.ssrLoadModule('/src/services/activityContext.js');

const DB_KEY = 'aiche.databaseWorkspace.v2';
const CHAPTER_KEY = 'aiche.chapterStore.v1';

const user = (id) => MOCK_USERS.find((u) => u.id === id);

function makeStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  return {
    map,
    storage: {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
      removeItem: (k) => map.delete(k),
    },
  };
}

function makeChapterFixture() {
  return {
    members: [
      { id: 'm_mkt', memberId: 'M00101', username: 'sara', name: 'Sara Ali', committee: 'Marketing', joinDate: 'Sep 2025' },
      { id: 'm_web', memberId: 'M00104', username: 'laila', name: 'Laila Khaled', committee: 'Web Development', joinDate: 'Sep 2025' },
    ],
    memberships: [
      { id: 'mem_mkt_1', memberId: 'm_mkt', committeeId: 'marketing', committee: 'Marketing', position: 'Member', status: 'Active', joinedAt: '2025-09-01', endedAt: null },
      { id: 'mem_web_1', memberId: 'm_web', committeeId: 'web-development', committee: 'Web Development', position: 'Member', status: 'Active', joinedAt: '2025-09-01', endedAt: null },
    ],
    sessions: [
      {
        id: 'sess_oc_web',
        type: 'session',
        title: 'OC Ops for Web Team',
        owner: 'OC',
        organizerCommitteeId: 'oc',
        visibility: 'specific',
        targetCommittees: ['Web Development'],
        targetCommitteeIds: ['web-development'],
        date: '2026-10-15',
        status: 'Completed',
      },
      {
        id: 'sess_pub',
        type: 'session',
        title: 'Chapter Townhall',
        owner: 'OC',
        organizerCommitteeId: 'oc',
        visibility: 'public',
        targetCommittees: [],
        targetCommitteeIds: [],
        date: '2026-10-20',
        status: 'Completed',
      },
    ],
    tasks: [
      {
        id: 'task_oc_web',
        type: 'task',
        title: 'Setup Web Booth',
        owner: 'OC',
        organizerCommitteeId: 'oc',
        visibility: 'specific',
        targetCommittees: ['Web Development'],
        targetCommitteeIds: ['web-development'],
        date: '2026-10-15',
        deadline: '2026-10-22',
        sessionId: 'sess_oc_web',
        status: 'Open',
      },
    ],
    events: [],
    sessionScores: {
      'sess_oc_web:m_web': { attendance: 'on-time', engagement: 'active', bonus: 1, updatedAt: '2026-10-15' },
    },
    taskStatuses: {},
    eventAttendance: {},
    monthlyReports: {},
    progressMeta: {},
    awardContexts: {
      [context.awardKey('session', 'sess_oc_web', 'm_web')]: {
        kind: 'session',
        activityId: 'sess_oc_web',
        memberId: 'm_web',
        membershipIds: ['mem_web_1'],
        source: 'explicit',
      },
    },
  };
}

test('Database CRUD: table, columns (all 6 types), records, search/sort/filter, and reload persistence', () => {
  const { storage } = makeStorage();
  const chapter = makeChapterFixture();
  const mktAdmin = user('adm_mkt');
  const svc = db.createDatabaseService(storage);
  svc.loadWorkspace(mktAdmin);

  const { table: created } = svc.createCustomTable(mktAdmin, {
    committee: 'Marketing',
    name: 'Sponsors Tracker',
    description: 'Tracks sponsor outreach.',
  });
  assert.equal(created.committeeId, 'marketing');
  assert.equal(created.committee, 'Marketing');
  assert.ok(created.id);

  // Update table metadata while preserving stable ID
  const { table: renamed } = svc.updateCustomTable(mktAdmin, created.id, {
    name: 'Sponsors 2026',
    description: 'Updated description',
  }, chapter);
  assert.equal(renamed.id, created.id);
  assert.equal(renamed.name, 'Sponsors 2026');

  // Add all remaining column types (Text "Name" already exists)
  const colSpecs = [
    { label: 'Amount', type: 'Number', options: [] },
    { label: 'Follow Up', type: 'Date', options: [] },
    { label: 'Confirmed', type: 'Checkbox', options: [] },
    { label: 'Stage', type: 'Single Select', options: ['Lead', 'Contacted', 'Signed'] },
    { label: 'Website', type: 'URL', options: [] },
  ];
  let currentTable = renamed;
  const colIds = { Name: renamed.columns[0].id };
  for (const spec of colSpecs) {
    const res = svc.saveTableColumn(mktAdmin, created.id, spec, {}, chapter);
    currentTable = res.table;
    colIds[spec.label] = res.column.id;
  }
  assert.equal(currentTable.columns.length, 6);

  // Reorder columns
  const beforeSecond = currentTable.columns[1].id;
  const reordered = svc.reorderTableColumns(mktAdmin, created.id, 1, 1, chapter).table;
  assert.equal(reordered.columns[2].id, beforeSecond);

  // Reject invalid column values across types
  assert.throws(() => svc.addTableRow(mktAdmin, created.id, { [colIds.Amount]: 'not-a-number' }, chapter), /valid number/);
  assert.throws(() => svc.addTableRow(mktAdmin, created.id, { [colIds.Amount]: '   ' }, chapter), /valid number/);
  assert.throws(() => svc.addTableRow(mktAdmin, created.id, { [colIds['Follow Up']]: '2026-02-31' }, chapter), /valid date/);
  assert.throws(() => svc.addTableRow(mktAdmin, created.id, { [colIds.Stage]: 'Unknown' }, chapter), /available option/);
  assert.throws(() => svc.addTableRow(mktAdmin, created.id, { [colIds.Website]: 'ftp://invalid.test' }, chapter), /HTTP or HTTPS/);

  // Add valid records and update one
  const row1 = svc.addTableRow(mktAdmin, created.id, {
    [colIds.Name]: 'Beta Corp',
    [colIds.Amount]: '5000',
    [colIds['Follow Up']]: '2026-11-10',
    [colIds.Confirmed]: true,
    [colIds.Stage]: 'Lead',
    [colIds.Website]: 'https://beta.example.com',
  }, chapter).row;
  const row2 = svc.addTableRow(mktAdmin, created.id, {
    [colIds.Name]: 'Alpha Energy',
    [colIds.Amount]: '12000',
    [colIds['Follow Up']]: '2026-11-01',
    [colIds.Confirmed]: false,
    [colIds.Stage]: 'Signed',
    [colIds.Website]: 'https://alpha.example.com',
  }, chapter).row;

  const updatedRow1 = svc.updateTableRow(mktAdmin, created.id, row1.id, {
    ...row1.values,
    [colIds.Stage]: 'Contacted',
  }, chapter).row;
  assert.equal(updatedRow1.id, row1.id);
  assert.equal(updatedRow1.values[colIds.Stage], 'Contacted');

  // Destructive column change requires explicit confirmation
  assert.throws(
    () => svc.saveTableColumn(mktAdmin, created.id, { id: colIds.Stage, label: 'Stage', type: 'Single Select', options: ['Lead', 'Signed'] }, { clearIncompatible: false }, chapter),
    { code: 'CONFIRM_COLUMN_CHANGE' },
  );
  const afterConfirmed = svc.saveTableColumn(
    mktAdmin,
    created.id,
    { id: colIds.Stage, label: 'Stage', type: 'Single Select', options: ['Lead', 'Signed'] },
    { clearIncompatible: true },
    chapter,
  ).table;
  assert.equal(afterConfirmed.rows.find((r) => r.id === row1.id).values[colIds.Stage], '');
  assert.equal(afterConfirmed.rows.find((r) => r.id === row2.id).values[colIds.Stage], 'Signed');

  // Search, filter, sort via selectRows
  const reloadedSvc = db.createDatabaseService(storage);
  const loadedTable = reloadedSvc.readTable(mktAdmin, created.id, chapter).table;
  assert.equal(loadedTable.rows.length, 2);
  assert.equal(tableData.selectRows(loadedTable.rows, 'alpha', { column: '', value: '' }, { id: '', direction: 1 }).length, 1);
  assert.equal(tableData.selectRows(loadedTable.rows, '', { column: colIds.Stage, value: 'Signed' }, { id: '', direction: 1 }).length, 1);
  const sorted = tableData.selectRows(loadedTable.rows, '', { column: '', value: '' }, { id: colIds.Name, direction: 1 });
  assert.equal(sorted[0].values[colIds.Name], 'Alpha Energy');

  // Delete record, column, and table
  svc.deleteTableRow(mktAdmin, created.id, row2.id, chapter);
  assert.equal(svc.readTable(mktAdmin, created.id, chapter).table.rows.length, 1);
  svc.deleteTableColumn(mktAdmin, created.id, colIds.Website, chapter);
  assert.equal(svc.readTable(mktAdmin, created.id, chapter).table.columns.length, 5);
  const afterDelete = svc.deleteCustomTable(mktAdmin, created.id, chapter).data;
  assert.equal(afterDelete.tables.length, 0);
  assert.ok(afterDelete.activity.some((a) => a.action === 'Table deleted' && a.tableId === created.id && a.actorId === mktAdmin.id));
});

test('Table sharing: grant, duplicate prevention, updates, revocation, Shared With Me, isolation, and module separation', () => {
  const { storage } = makeStorage();
  const chapter = makeChapterFixture();
  const mktAdmin = user('adm_mkt');
  const webAdmin = user('adm_web');
  const webMember = user('m_web');
  const techAdmin = user('adm_tech');

  const ownerSvc = db.createDatabaseService(storage);
  ownerSvc.loadWorkspace(mktAdmin);
  const table1 = ownerSvc.createCustomTable(mktAdmin, { committee: 'Marketing', name: 'Shared Table', description: 'Visible to Web' }).table;
  const table2 = ownerSvc.createCustomTable(mktAdmin, { committee: 'Marketing', name: 'Private Table', description: 'Not shared' }).table;

  // Grant to Web Development committee
  const { grant } = ownerSvc.grantTableAccess(mktAdmin, table1.id, {
    recipientType: 'committee',
    recipientId: 'web-development',
    permissions: { view: true, add: false, edit: false, delete: false, export: false },
  }, chapter);
  assert.equal(grant.status, 'active');

  // Prevent duplicate active grants
  assert.throws(
    () => ownerSvc.grantTableAccess(mktAdmin, table1.id, {
      recipientType: 'committee',
      recipientId: 'web-development',
      permissions: { view: true, add: true, edit: false, delete: false, export: false },
    }, chapter),
    { code: 'DUPLICATE_GRANT' },
  );

  // Shared With Me shows table1 ONLY to Web Development users, never table2, never Technical
  const webSvc = db.createDatabaseService(storage);
  const webShared = webSvc.listSharedWithMe(webAdmin, chapter);
  assert.equal(webShared.length, 1);
  assert.equal(webShared[0].tableId, table1.id);
  assert.equal(webShared[0].ownerCommittee, 'Marketing');
  assert.equal(webShared[0].status, 'Active');
  assert.deepEqual(webShared[0].permissions, { view: true, add: false, edit: false, delete: false, export: false });

  assert.equal(webSvc.listSharedWithMe(webMember, chapter).length, 1);
  assert.equal(db.createDatabaseService(storage).listSharedWithMe(techAdmin, chapter).length, 0);

  // Unrelated table2 remains inaccessible
  assert.throws(() => webSvc.readTable(webAdmin, table2.id, chapter), { code: 'FORBIDDEN' });

  // Original application module permissions remain untouched by table grants
  assert.equal(auth.can(webMember, 'add_course'), false);
  assert.equal(auth.can(webAdmin, 'add_course'), false);
  assert.equal(auth.can(webAdmin, 'edit_attendance'), false);

  // Update grant permissions
  ownerSvc.updateTableShare(mktAdmin, table1.id, grant.id, {
    view: true,
    add: true,
    edit: false,
    delete: false,
    export: true,
  }, chapter);
  assert.equal(webSvc.listSharedWithMe(webAdmin, chapter)[0].permissions.export, true);

  // Revoke grant -> immediately stops access and removes from Shared With Me
  ownerSvc.revokeTableShare(mktAdmin, table1.id, grant.id, chapter);
  assert.equal(webSvc.listSharedWithMe(webAdmin, chapter).length, 0);
  assert.equal(webSvc.listSharedWithMe(webMember, chapter).length, 0);
  assert.throws(() => webSvc.readTable(webAdmin, table1.id, chapter), { code: 'FORBIDDEN' });
});

test('Independent permissions enforced directly at service layer (all 5 flags + structure + delete + sharing + General Committee)', () => {
  const { storage } = makeStorage();
  const chapter = makeChapterFixture();
  const mktAdmin = user('adm_mkt');
  const webAdmin = user('adm_web');
  const techAdmin = user('adm_tech');
  const prMember = user('m_pr');
  const president = user('lead_pres');
  const vp = user('lead_vp');
  const secretary = user('lead_sec');

  const svc = db.createDatabaseService(storage);
  svc.loadWorkspace(mktAdmin);
  const tbl = svc.createCustomTable(mktAdmin, { committee: 'Marketing', name: 'Strict Matrix' }).table;
  const colId = tbl.columns[0].id;
  const row = svc.addTableRow(mktAdmin, tbl.id, { [colId]: 'Initial' }, chapter).row;

  // 1. View-only grant: view allowed; add/edit/delete/export/structure/table/sharing all denied
  const gWeb = svc.grantTableAccess(mktAdmin, tbl.id, {
    recipientType: 'committee',
    recipientId: 'web-development',
    permissions: { view: true, add: false, edit: false, delete: false, export: false },
  }, chapter).grant;

  const readerSvc = db.createDatabaseService(storage);
  assert.equal(readerSvc.readTable(webAdmin, tbl.id, chapter).table.rows.length, 1);
  assert.throws(() => readerSvc.addTableRow(webAdmin, tbl.id, { [colId]: 'Blocked' }, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => readerSvc.updateTableRow(webAdmin, tbl.id, row.id, { [colId]: 'Blocked' }, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => readerSvc.deleteTableRow(webAdmin, tbl.id, row.id, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => readerSvc.exportTableData(webAdmin, tbl.id, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => readerSvc.saveTableColumn(webAdmin, tbl.id, { label: 'Extra', type: 'Text' }, {}, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => readerSvc.updateCustomTable(webAdmin, tbl.id, { name: 'Hijack' }, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => readerSvc.deleteCustomTable(webAdmin, tbl.id, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => readerSvc.listTableShares(webAdmin, tbl.id, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => readerSvc.grantTableAccess(webAdmin, tbl.id, {
    recipientType: 'committee',
    recipientId: 'technical',
    permissions: { view: true },
  }, chapter), { code: 'FORBIDDEN' });

  // 2. Add-only user grant (view=false, add=true): reading rejected, adding allowed, editing/deleting/exporting rejected
  svc.grantTableAccess(mktAdmin, tbl.id, {
    recipientType: 'user',
    recipientId: prMember.id,
    permissions: { view: false, add: true, edit: false, delete: false, export: false },
  }, chapter);
  const addOnlySvc = db.createDatabaseService(storage);
  assert.throws(() => addOnlySvc.readTable(prMember, tbl.id, chapter), { code: 'FORBIDDEN' });
  const addedByPr = addOnlySvc.addTableRow(prMember, tbl.id, { [colId]: 'Added blindly' }, chapter).row;
  assert.throws(() => addOnlySvc.updateTableRow(prMember, tbl.id, addedByPr.id, { [colId]: 'Edit' }, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => addOnlySvc.deleteTableRow(prMember, tbl.id, addedByPr.id, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => addOnlySvc.exportTableData(prMember, tbl.id, chapter), { code: 'FORBIDDEN' });

  // 3. Stale snapshot detects concurrent edit; reload then update to Edit-only grant (no delete, no export)
  assert.throws(() => svc.updateTableShare(mktAdmin, tbl.id, gWeb.id, { view: false, add: false, edit: true, delete: false, export: false }, chapter), /Reload/);
  svc.loadWorkspace(mktAdmin);
  svc.updateTableShare(mktAdmin, tbl.id, gWeb.id, { view: false, add: false, edit: true, delete: false, export: false }, chapter);
  readerSvc.loadWorkspace(webAdmin);
  assert.throws(() => readerSvc.readTable(webAdmin, tbl.id, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => readerSvc.addTableRow(webAdmin, tbl.id, { [colId]: 'X' }, chapter), { code: 'FORBIDDEN' });
  readerSvc.updateTableRow(webAdmin, tbl.id, row.id, { [colId]: 'Edited' }, chapter);
  assert.throws(() => readerSvc.deleteTableRow(webAdmin, tbl.id, row.id, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => readerSvc.exportTableData(webAdmin, tbl.id, chapter), { code: 'FORBIDDEN' });

  // 4. Delete-only grant and Export-only grant
  svc.loadWorkspace(mktAdmin);
  svc.updateTableShare(mktAdmin, tbl.id, gWeb.id, { view: false, add: false, edit: false, delete: true, export: false }, chapter);
  readerSvc.loadWorkspace(webAdmin);
  assert.throws(() => readerSvc.exportTableData(webAdmin, tbl.id, chapter), { code: 'FORBIDDEN' });
  readerSvc.deleteTableRow(webAdmin, tbl.id, addedByPr.id, chapter);

  svc.loadWorkspace(mktAdmin);
  svc.updateTableShare(mktAdmin, tbl.id, gWeb.id, { view: false, add: false, edit: false, delete: false, export: true }, chapter);
  readerSvc.loadWorkspace(webAdmin);
  const exported = readerSvc.exportTableData(webAdmin, tbl.id, chapter);
  assert.ok(exported.csv.includes('Edited'));
  assert.throws(() => readerSvc.deleteTableRow(webAdmin, tbl.id, row.id, chapter), { code: 'FORBIDDEN' });

  // 5. General Committee central leadership access: President, VP, and Secretary have equivalent leadership access; Committee Admin and Member denied
  const leadSvc = db.createDatabaseService(storage);
  assert.equal(leadSvc.listAccessibleCommittees(president, chapter).some((c) => c.id === 'general'), true);
  assert.equal(leadSvc.listAccessibleCommittees(vp, chapter).some((c) => c.id === 'general'), true);
  assert.equal(leadSvc.listAccessibleCommittees(secretary, chapter).some((c) => c.id === 'general'), true);
  assert.equal(leadSvc.listAccessibleCommittees(techAdmin, chapter).some((c) => c.id === 'general'), false);
  assert.equal(leadSvc.listAccessibleCommittees(prMember, chapter).some((c) => c.id === 'general'), false);

  const genTable = leadSvc.createCustomTable(president, { committee: 'General Committee', name: 'Board Notes' }).table;
  assert.equal(leadSvc.listCommitteeTables(secretary, 'General Committee', chapter).some((t) => t.id === genTable.id), true);
  assert.equal(leadSvc.getSystemViews(secretary, 'General Committee', chapter).some((v) => v.id === db.REPORTED_ACCOUNTS_SYSTEM_ID), true);
  assert.equal(leadSvc.readTable(secretary, genTable.id, chapter).table.id, genTable.id);
  const secGenTable = leadSvc.createCustomTable(secretary, { committee: 'General Committee', name: 'Secretary Minutes' }).table;
  assert.equal(leadSvc.readTable(vp, secGenTable.id, chapter).table.id, secGenTable.id);
  assert.throws(() => leadSvc.listCommitteeTables(techAdmin, 'General Committee', chapter), { code: 'FORBIDDEN' });
  assert.throws(() => leadSvc.getSystemViews(techAdmin, 'General Committee', chapter), { code: 'FORBIDDEN' });
  assert.throws(() => leadSvc.readTable(techAdmin, genTable.id, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => leadSvc.createCustomTable(techAdmin, { committee: 'General Committee', name: 'Blocked' }), { code: 'FORBIDDEN' });
});

test('Ended membership loses committee-shared table access immediately', () => {
  const chapter = makeChapterFixture();
  const { storage } = makeStorage({ [CHAPTER_KEY]: JSON.stringify(chapter) });
  const mktAdmin = user('adm_mkt');
  const webMember = user('m_web');

  const svc = db.createDatabaseService(storage);
  const tbl = svc.createCustomTable(mktAdmin, { committee: 'Marketing', name: 'Handover' }).table;
  svc.grantTableAccess(mktAdmin, tbl.id, {
    recipientType: 'committee',
    recipientId: 'web-development',
    permissions: { view: true, add: false, edit: false, delete: false, export: false },
  }, chapter);

  assert.equal(svc.listSharedWithMe(webMember, chapter).length, 1);
  const updatedChapter = membership.updateMemberships({ kind: 'end', id: 'mem_web_1' }, 'lead_pres', storage);
  assert.equal(svc.listSharedWithMe(webMember, updatedChapter).length, 0);
  assert.throws(() => svc.readTable(webMember, tbl.id, updatedChapter), { code: 'FORBIDDEN' });
});

test('System views reflect authoritative store, distinguish organizer vs audience, and separate chapter vs committee points', () => {
  const chapter = makeChapterFixture();
  // Give m_web a second active membership in Marketing and a second public award on Marketing
  chapter.memberships.push({
    id: 'mem_web_mkt',
    memberId: 'm_web',
    committeeId: 'marketing',
    committee: 'Marketing',
    position: 'Member',
    status: 'Active',
    joinedAt: '2025-10-01',
    endedAt: null,
  });
  chapter.sessionScores['sess_pub:m_web'] = { attendance: 'on-time', engagement: 'active', bonus: 0, updatedAt: '2026-10-20' };
  chapter.awardContexts[context.awardKey('session', 'sess_pub', 'm_web')] = {
    kind: 'session',
    activityId: 'sess_pub',
    memberId: 'm_web',
    membershipIds: ['mem_web_1', 'mem_web_mkt'],
    source: 'explicit',
  };

  const webViews = db.systemViews('Web Development', chapter);
  const ocViews = db.systemViews('OC', chapter);

  const webMembers = webViews.find((v) => v.id === 'members');
  assert.equal(webMembers.rows.length, 1);
  assert.ok(webMembers.rows[0].values.includes('M00104'));
  assert.ok(webMembers.rows[0].values.some((v) => String(v).includes('Web Development') && String(v).includes('Marketing')));

  const webSessions = webViews.find((v) => v.id === 'sessions');
  const ocSessionRow = webSessions.rows.find((r) => r.id === 'sess_oc_web');
  assert.deepEqual(webSessions.columns, ['Title', 'Date', 'Organizer', 'Audience', 'Status']);
  assert.equal(ocSessionRow.values[2], 'OC');
  assert.equal(ocSessionRow.values[3], 'Web Development');

  // Attendance for OC-organized session targeting Web Development appears in Web Development, NOT OC
  const webAttendance = webViews.find((v) => v.id === 'attendance').rows;
  assert.equal(webAttendance.length, 2);
  assert.ok(webAttendance.some((r) => r.values[1] === 'OC Ops for Web Team' && r.values[2] === 'OC'));
  assert.equal(ocViews.find((v) => v.id === 'attendance').rows.length, 0);

  // Points view distinguishes committee points vs chapter-wide points
  const webPoints = webViews.find((v) => v.id === 'points');
  assert.deepEqual(webPoints.columns, ['Member ID', 'Member', 'Membership', 'Committee points', 'Chapter-wide points', 'History entries']);
  // Web Development has sess_oc_web (2+1+1=4) + sess_pub (2+1=3) = 7 committee points, 7 chapter-wide points
  assert.equal(webPoints.rows[0].values[3], 7);
  assert.equal(webPoints.rows[0].values[4], 7);

  const mktPoints = db.systemViews('Marketing', chapter).find((v) => v.id === 'points');
  const lailaMktRow = mktPoints.rows.find((r) => r.id === 'mem_web_mkt');
  // Marketing only has sess_pub (3) while chapter-wide remains 7
  assert.equal(lailaMktRow.values[3], 3);
  assert.equal(lailaMktRow.values[4], 7);
});

test('Migration & recovery: upgrades v2 tables without committeeId/shares safely with backup and preserves existing data on failed writes', () => {
  const legacyV2 = {
    version: 2,
    tables: [
      {
        id: 't_legacy_v2',
        name: 'Existing Table',
        description: 'Created before sharing',
        committee: 'OC',
        type: 'custom',
        columns: [{ id: 'c1', label: 'Name', type: 'Text', options: [] }],
        rows: [{ id: 'r1', values: { c1: 'Item 1' } }],
        createdAt: '2026-10-01T00:00:00.000Z',
        updatedAt: '2026-10-01T00:00:00.000Z',
      },
    ],
    activity: [],
    recent: [],
  };
  const raw = JSON.stringify(legacyV2);
  const { storage, map } = makeStorage({ [DB_KEY]: raw });

  const svc = db.createDatabaseService(storage);
  const migrated = svc.loadWorkspace(user('adm_oc'));
  assert.equal(migrated.tables[0].committeeId, 'oc');
  assert.deepEqual(migrated.tables[0].shares, []);
  assert.equal(map.get('aiche.databaseWorkspace.v2.beforeOwnershipMigration.v1'), raw);

  // Idempotent on second load
  const secondLoad = svc.loadWorkspace(user('adm_oc'));
  assert.deepEqual(secondLoad, migrated);

  // Failed storage write preserves existing persisted data
  const snapshotBeforeFail = map.get(DB_KEY);
  const failingStorage = {
    getItem: (k) => storage.getItem(k),
    setItem: (k, v) => {
      if (k === DB_KEY) throw Object.assign(new Error('quota'), { name: 'QuotaExceededError' });
      return storage.setItem(k, v);
    },
  };
  const failSvc = db.createDatabaseService(failingStorage);
  failSvc.loadWorkspace(user('adm_oc'));
  assert.throws(() => failSvc.createCustomTable(user('adm_oc'), { committee: 'OC', name: 'Should Fail' }), /full/);
  assert.equal(map.get(DB_KEY), snapshotBeforeFail);
});

test('Legacy v1 migration creates backup, aborts safely when backup fails, and corrupted v2 JSON triggers recovery backup', () => {
  const legacyPayload = {
    OC: [{ Place: 'Copy Center', Price: '2 EGP' }],
  };
  const legacyRaw = JSON.stringify(legacyPayload);
  const { storage, map } = makeStorage({ 'aiche.databases.v1': legacyRaw });
  const svc = db.createDatabaseService(storage);
  const migrated = svc.loadWorkspace(user('adm_oc'));
  assert.equal(migrated.tables.length, 1);
  assert.equal(migrated.tables[0].committeeId, 'oc');
  assert.equal(map.get('aiche.databaseWorkspace.legacyBackup.v1'), legacyRaw);

  // Migration aborts if backup write fails
  const noBackupMap = new Map([['aiche.databases.v1', legacyRaw]]);
  const failBackupStorage = {
    getItem: (k) => noBackupMap.get(k) ?? null,
    setItem: (k, v) => {
      if (k.startsWith('aiche.databaseWorkspace.legacyBackup.v1')) throw new Error('quota');
      noBackupMap.set(k, v);
    },
  };
  const failBackupSvc = db.createDatabaseService(failBackupStorage);
  assert.throws(() => failBackupSvc.loadWorkspace(user('adm_oc')), { code: 'BACKUP_FAILED' });
  assert.equal(noBackupMap.get(DB_KEY), undefined);

  // Corrupted v2 JSON creates recovery backup and leaves DB_KEY untouched
  const brokenRaw = '{corrupt_json';
  const brokenStore = makeStorage({ [DB_KEY]: brokenRaw });
  const brokenSvc = db.createDatabaseService(brokenStore.storage);
  assert.throws(() => brokenSvc.loadWorkspace(user('adm_oc')), /unreadable/i);
  assert.equal(brokenStore.map.get(DB_KEY), brokenRaw);
  assert.equal(brokenStore.map.get('aiche.databaseWorkspace.recovery.v1'), brokenRaw);

  // Recovery backup failure also leaves brokenRaw untouched
  const failRecoveryMap = new Map([[DB_KEY, brokenRaw]]);
  const failRecoverySvc = db.createDatabaseService({
    getItem: (k) => failRecoveryMap.get(k) ?? null,
    setItem: () => { throw new Error('storage full'); },
  });
  assert.throws(() => failRecoverySvc.loadWorkspace(user('adm_oc')), { code: 'BACKUP_FAILED' });
  assert.equal(failRecoveryMap.get(DB_KEY), brokenRaw);
});

test('loadWorkspace() enforces strict privacy filtering across tables, add-only rows, shares, recent, and deleted activity', () => {
  const { storage } = makeStorage();
  const chapter = makeChapterFixture();
  const mktAdmin = user('adm_mkt');
  const webAdmin = user('adm_web');
  const qcAdmin = user('adm_qc');
  const president = user('lead_pres');
  const secretary = user('lead_sec');

  const svc = db.createDatabaseService(storage);
  const mktPrivate = svc.createCustomTable(mktAdmin, { committee: 'Marketing', name: 'Mkt Private' }, chapter).table;
  svc.addTableRow(mktAdmin, mktPrivate.id, { [mktPrivate.columns[0].id]: 'Secret Sponsor' }, chapter);
  const mktSharedAddOnly = svc.createCustomTable(mktAdmin, { committee: 'Marketing', name: 'Mkt Intake' }, chapter).table;
  svc.addTableRow(mktAdmin, mktSharedAddOnly.id, { [mktSharedAddOnly.columns[0].id]: 'Existing Entry' }, chapter);
  const grant = svc.grantTableAccess(mktAdmin, mktSharedAddOnly.id, {
    recipientType: 'user',
    recipientId: webAdmin.id,
    permissions: { view: false, add: true, edit: false, delete: false, export: false },
  }, chapter).grant;

  const genPrivate = svc.createCustomTable(president, { committee: 'General Committee', name: 'Executive Plan' }, chapter).table;
  svc.recordRecentTable(president, `General Committee:${genPrivate.id}`, chapter);
  svc.recordRecentTable(mktAdmin, `Marketing:${mktPrivate.id}`, chapter);

  // QC Admin cannot see Marketing private table, General Committee table, activity, or recent entries
  const qcView = db.createDatabaseService(storage).loadWorkspace(qcAdmin, chapter);
  assert.equal(qcView.tables.some((t) => t.id === mktPrivate.id || t.id === genPrivate.id), false);
  assert.equal(qcView.activity.some((a) => a.tableId === mktPrivate.id || a.tableId === genPrivate.id), false);
  assert.equal(qcView.recent.some((r) => r.includes(genPrivate.id) || r.includes(mktPrivate.id)), false);
  assert.throws(() => db.createDatabaseService(storage).readTable(qcAdmin, mktPrivate.id, chapter), { code: 'FORBIDDEN' });

  // Web Admin sees add-only shared table with rows stripped and no access to unrelated private table
  const webView = db.createDatabaseService(storage).loadWorkspace(webAdmin, chapter);
  const intakeProjected = webView.tables.find((t) => t.id === mktSharedAddOnly.id);
  assert.ok(intakeProjected);
  assert.equal(intakeProjected.rows.length, 0);
  assert.equal(webView.tables.some((t) => t.id === mktPrivate.id || t.id === genPrivate.id), false);

  // Revoking grant removes it immediately from Web Admin loadWorkspace()
  svc.loadWorkspace(mktAdmin, chapter);
  svc.revokeTableShare(mktAdmin, mktSharedAddOnly.id, grant.id, chapter);
  const webAfterRevoke = db.createDatabaseService(storage).loadWorkspace(webAdmin, chapter);
  assert.equal(webAfterRevoke.tables.some((t) => t.id === mktSharedAddOnly.id), false);

  // Secretary sees General Committee table in loadWorkspace()
  const secView = db.createDatabaseService(storage).loadWorkspace(secretary, chapter);
  assert.equal(secView.tables.some((t) => t.id === genPrivate.id), true);
});

test('Role enforcement: null/unauthenticated, guest, student, committee member, user grants, multi-membership, and recordRecentTable', () => {
  const { storage } = makeStorage();
  const chapter = makeChapterFixture();
  // Give m_mkt an additional active Web Development membership
  chapter.memberships.push({
    id: 'mem_mkt_web_extra',
    memberId: 'm_mkt',
    committeeId: 'web-development',
    committee: 'Web Development',
    position: 'Contributor',
    status: 'Active',
    joinedAt: '2026-01-01',
    endedAt: null,
  });

  const svc = db.createDatabaseService(storage);
  const mktTable = svc.createCustomTable(user('adm_mkt'), { committee: 'Marketing', name: 'Mkt Campaigns' }, chapter).table;
  const ocSharedToWeb = svc.createCustomTable(user('adm_oc'), { committee: 'OC', name: 'OC Logistics' }, chapter).table;
  svc.grantTableAccess(user('adm_oc'), ocSharedToWeb.id, {
    recipientType: 'committee',
    recipientId: 'web-development',
    permissions: { view: true, add: false, edit: false, delete: false, export: false },
  }, chapter);

  // Direct service calls by null, guest, student rejected
  const fakeGuest = { id: 'g1', role: 'guest', name: 'Guest' };
  const fakeStudent = user('stu1');
  for (const nonDb of [null, fakeGuest, fakeStudent]) {
    assert.throws(() => svc.loadWorkspace(nonDb, chapter), { code: 'FORBIDDEN' });
    assert.throws(() => svc.listAccessibleCommittees(nonDb, chapter), { code: 'FORBIDDEN' });
    assert.throws(() => svc.createCustomTable(nonDb, { committee: 'Marketing', name: 'Blocked' }, chapter), { code: 'FORBIDDEN' });
    assert.throws(() => svc.getReportedAccounts(nonDb, chapter), { code: 'FORBIDDEN' });
  }

  // Committee Member has own-workspace read-only access and is denied writes, deletes, exports, structure, sharing
  const mktMember = user('m_mkt');
  assert.equal(svc.readTable(mktMember, mktTable.id, chapter).table.id, mktTable.id);
  const colId = mktTable.columns[0].id;
  assert.throws(() => svc.addTableRow(mktMember, mktTable.id, { [colId]: 'Blocked' }, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => svc.exportTableData(mktMember, mktTable.id, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => svc.saveTableColumn(mktMember, mktTable.id, { label: 'Col', type: 'Text' }, {}, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => svc.deleteCustomTable(mktMember, mktTable.id, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => svc.listTableShares(mktMember, mktTable.id, chapter), { code: 'FORBIDDEN' });

  // Multi-membership member accesses Web Development workspace & receives Web Development shares without seeing unrelated OC tables
  assert.equal(svc.listAccessibleCommittees(mktMember, chapter).some((c) => c.id === 'web-development'), true);
  assert.equal(svc.readTable(mktMember, ocSharedToWeb.id, chapter).table.id, ocSharedToWeb.id);
  assert.equal(svc.listSharedWithMe(mktMember, chapter).some((s) => s.tableId === ocSharedToWeb.id), true);

  // User-specific grant still respects permissions and denies unrelated committees
  const prMember = user('m_pr');
  svc.grantTableAccess(user('adm_mkt'), mktTable.id, {
    recipientType: 'user',
    recipientId: prMember.id,
    permissions: { view: true, add: false, edit: false, delete: false, export: false },
  }, chapter);
  assert.equal(svc.listSharedWithMe(prMember, chapter).length, 1);

  // recordRecentTable rejects inaccessible workspaces, tables, and Reported Accounts for non-leadership
  assert.throws(() => svc.recordRecentTable(user('adm_qc'), `Marketing:${mktTable.id}`, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => svc.recordRecentTable(user('adm_qc'), `General Committee:${db.REPORTED_ACCOUNTS_SYSTEM_ID}`, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => svc.recordRecentTable(user('adm_qc'), `shared:${mktTable.id}`, chapter), { code: 'FORBIDDEN' });
});

test('Activity history preserves committeeId across table lifecycle (create, column, row, share, export, delete)', () => {
  const { storage } = makeStorage();
  const chapter = makeChapterFixture();
  const mktAdmin = user('adm_mkt');
  const qcAdmin = user('adm_qc');
  const svc = db.createDatabaseService(storage);

  const tbl = svc.createCustomTable(mktAdmin, { committee: 'Marketing', name: 'Audit Lifecycle' }, chapter).table;
  const colRes = svc.saveTableColumn(mktAdmin, tbl.id, { label: 'Notes', type: 'Text' }, {}, chapter);
  svc.reorderTableColumns(mktAdmin, tbl.id, 0, 1, chapter);
  const rowRes = svc.addTableRow(mktAdmin, tbl.id, { [tbl.columns[0].id]: 'A', [colRes.column.id]: 'B' }, chapter);
  svc.updateTableRow(mktAdmin, tbl.id, rowRes.row.id, { [tbl.columns[0].id]: 'A2', [colRes.column.id]: 'B2' }, chapter);
  const grantRes = svc.grantTableAccess(mktAdmin, tbl.id, {
    recipientType: 'committee',
    recipientId: 'pr',
    permissions: { view: true, add: false, edit: false, delete: false, export: false },
  }, chapter);
  svc.updateTableShare(mktAdmin, tbl.id, grantRes.grant.id, {
    view: true, add: false, edit: false, delete: false, export: true,
  }, chapter);
  svc.exportTableData(mktAdmin, tbl.id, chapter);
  svc.revokeTableShare(mktAdmin, tbl.id, grantRes.grant.id, chapter);
  svc.deleteTableRow(mktAdmin, tbl.id, rowRes.row.id, chapter);
  svc.deleteTableColumn(mktAdmin, tbl.id, colRes.column.id, chapter);
  const afterDelete = svc.deleteCustomTable(mktAdmin, tbl.id, chapter).data;

  const actions = afterDelete.activity.map((a) => a.action);
  for (const expectedAction of [
    'Table created', 'Column added', 'Columns reordered', 'Record added', 'Record updated',
    'Sharing granted', 'Permissions updated', 'Table exported', 'Access revoked',
    'Record deleted', 'Column deleted', 'Table deleted',
  ]) {
    assert.ok(actions.includes(expectedAction), `Missing audit action: ${expectedAction}`);
  }
  assert.ok(afterDelete.activity.every((a) => a.metadata?.committeeId === 'marketing'));

  // QC Admin does not see Marketing's deleted-table activity
  const qcView = svc.loadWorkspace(qcAdmin, chapter);
  assert.equal(qcView.activity.some((a) => a.tableId === tbl.id), false);
});

test('Checkbox to Text conversion outputs readable Yes/No and Text validation rejects non-string primitives', () => {
  const { storage } = makeStorage();
  const chapter = makeChapterFixture();
  const mktAdmin = user('adm_mkt');
  const svc = db.createDatabaseService(storage);

  const tbl = svc.createCustomTable(mktAdmin, { committee: 'Marketing', name: 'Type Matrix' }, chapter).table;
  const textColId = tbl.columns[0].id;
  const checkCol = svc.saveTableColumn(mktAdmin, tbl.id, { label: 'Approved', type: 'Checkbox' }, {}, chapter).column;

  // Text column rejects numbers, booleans, objects, and arrays during direct service calls
  for (const bad of [42, true, { a: 1 }, ['x']]) {
    assert.throws(() => svc.addTableRow(mktAdmin, tbl.id, { [textColId]: bad }, chapter), /valid text/);
  }

  const rowYes = svc.addTableRow(mktAdmin, tbl.id, { [textColId]: 'Item Yes', [checkCol.id]: true }, chapter).row;
  const rowNo = svc.addTableRow(mktAdmin, tbl.id, { [textColId]: 'Item No', [checkCol.id]: false }, chapter).row;
  assert.throws(() => svc.updateTableRow(mktAdmin, tbl.id, rowYes.id, { [textColId]: { bad: true }, [checkCol.id]: true }, chapter), /valid text/);

  // Convert Checkbox -> Text seamlessly preserves readable Yes/No values
  const converted = svc.saveTableColumn(mktAdmin, tbl.id, { id: checkCol.id, label: 'Approved', type: 'Text' }, { clearIncompatible: false }, chapter).table;
  assert.equal(converted.rows.find((r) => r.id === rowYes.id).values[checkCol.id], 'Yes');
  assert.equal(converted.rows.find((r) => r.id === rowNo.id).values[checkCol.id], 'No');
});

test('Membership service enforces central leadership authorization without breaking storage recovery', () => {
  const chapter = makeChapterFixture();
  const raw = JSON.stringify(chapter);
  const { storage, map } = makeStorage({ [CHAPTER_KEY]: raw });

  // Null, unknown, student, member, and committee_admin callers are rejected
  for (const deniedActor of [null, 'unknown-id', user('stu1'), user('m_mkt'), user('adm_mkt'), user('adm_qc')]) {
    assert.throws(
      () => membership.updateMemberships({ kind: 'add', memberId: 'm_mkt', committeeId: 'qc', position: 'Member' }, deniedActor, storage),
      { code: 'FORBIDDEN' },
    );
  }
  assert.equal(map.get(CHAPTER_KEY), raw);

  // President, VP, and Secretary are all authorized
  const byPres = membership.updateMemberships({ kind: 'add', memberId: 'm_mkt', committeeId: 'qc', position: 'Member' }, user('lead_pres'), storage);
  assert.equal(byPres.memberships.length, 3);
  const byVp = membership.updateMemberships({ kind: 'update', id: byPres.memberships[2].id, position: 'Coordinator' }, user('lead_vp'), storage);
  assert.equal(byVp.memberships[2].position, 'Coordinator');
  const bySec = membership.updateMemberships({ kind: 'end', id: byPres.memberships[2].id }, user('lead_sec'), storage);
  assert.equal(bySec.memberships[2].status, 'Ended');
});

test('Reported Accounts protected section enforces central leadership, confirmation audit, and isolation from custom table actions', () => {
  const { storage } = makeStorage();
  const chapter = {
    ...makeChapterFixture(),
    reportedAccounts: [
      {
        id: 'rep_acc_1',
        accountId: 'm_mkt',
        username: 'sara',
        name: 'Sara Ali',
        role: 'member',
        committee: 'Marketing',
        reason: 'Policy review request',
        reportedBy: 'adm_mkt',
        reportedAt: '2026-10-20T10:00:00.000Z',
        status: 'Pending review',
      },
    ],
  };

  const svc = db.createDatabaseService(storage);
  const president = user('lead_pres');
  const vp = user('lead_vp');
  const secretary = user('lead_sec');
  const qcAdmin = user('adm_qc');
  const mktMember = user('m_mkt');

  // Non-central-leadership roles cannot view or confirm Reported Accounts
  for (const deniedUser of [null, user('stu1'), mktMember, qcAdmin]) {
    assert.throws(() => svc.getReportedAccounts(deniedUser, chapter), { code: 'FORBIDDEN' });
    assert.throws(() => svc.confirmReportedAccountDeletion(deniedUser, 'rep_acc_1', { confirmed: true }, chapter), { code: 'FORBIDDEN' });
  }

  // President, VP, and Secretary can inspect Reported Accounts
  assert.equal(svc.getReportedAccounts(president, chapter).reports.length, 1);
  assert.equal(svc.getReportedAccounts(vp, chapter).reports.length, 1);
  assert.equal(svc.getReportedAccounts(secretary, chapter).reports.length, 1);

  // Ordinary custom table methods & sharing can NEVER target Reported Accounts
  assert.throws(() => svc.deleteCustomTable(president, db.REPORTED_ACCOUNTS_SYSTEM_ID, chapter), { code: 'FORBIDDEN' });
  assert.throws(() => svc.deleteTableRow(president, db.REPORTED_ACCOUNTS_SYSTEM_ID, 'rep_acc_1', chapter), { code: 'FORBIDDEN' });
  assert.throws(() => svc.grantTableAccess(president, db.REPORTED_ACCOUNTS_SYSTEM_ID, {
    recipientType: 'committee',
    recipientId: 'marketing',
    permissions: { view: true, delete: true },
  }, chapter), { code: 'FORBIDDEN' });

  // Confirmation requires explicit confirmed=true
  assert.throws(() => svc.confirmReportedAccountDeletion(secretary, 'rep_acc_1', { confirmed: false }, chapter), /Explicit confirmation/);

  // Secretary confirms deletion -> logs actor & timestamp, preserves report, marks backend dependency
  const res = svc.confirmReportedAccountDeletion(secretary, 'rep_acc_1', { confirmed: true }, chapter);
  assert.equal(res.backendRequired, true);
  assert.equal(res.confirmation.confirmedBy, secretary.id);
  assert.equal(res.confirmation.confirmedByRole, 'secretary');
  assert.ok(res.confirmation.confirmedAt);
  assert.ok(res.data.activity.some((a) => a.action === 'Reported account deletion confirmed' && a.recordId === 'rep_acc_1'));

  // Report remains preserved and marked confirmed; duplicate confirmation blocked
  const after = svc.getReportedAccounts(president, chapter);
  assert.equal(after.reports.length, 1);
  assert.equal(after.reports[0].deletionConfirmed, true);
  assert.throws(() => svc.confirmReportedAccountDeletion(vp, 'rep_acc_1', { confirmed: true }, chapter), /already been confirmed/);
});

test('QC Point System permissions remain protected and decoupled from Database table permissions', () => {
  const { storage } = makeStorage();
  const svc = db.createDatabaseService(storage);
  const qcAdmin = user('adm_qc');
  const ocAdmin = user('adm_oc');
  const mktAdmin = user('adm_mkt');

  // QC retains point-editing responsibility; OC and other committee admins do not
  assert.equal(auth.isQCUser(qcAdmin), true);
  assert.equal(auth.can(qcAdmin, 'edit_points'), true);
  assert.equal(auth.can(ocAdmin, 'edit_points'), false);
  assert.equal(auth.can(mktAdmin, 'edit_points'), false);

  // Sharing or owning custom Database tables never grants edit_points or PointsPage access
  const ocTbl = svc.createCustomTable(ocAdmin, { committee: 'OC', name: 'Logistics' }).table;
  svc.grantTableAccess(ocAdmin, ocTbl.id, {
    recipientType: 'user',
    recipientId: mktAdmin.id,
    permissions: { view: true, add: true, edit: true, delete: true, export: true },
  });
  assert.equal(auth.can(mktAdmin, 'edit_points'), false);
  assert.equal(auth.can(ocAdmin, 'edit_points'), false);

  // Central leadership retains approved cross-chapter permissions
  assert.equal(auth.hasFullAccess(user('lead_pres')), true);
  assert.equal(auth.hasFullAccess(user('lead_vp')), true);
  assert.equal(auth.hasFullAccess(user('lead_sec')), true);
});
