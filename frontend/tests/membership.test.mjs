import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true }, appType: 'custom' });
after(() => server.close());
const { getMemberships, updateMemberships } = await server.ssrLoadModule('/src/services/membershipService.js');
const { readChapterSnapshot, saveChapterSnapshot, restoreChapterBackup } = await server.ssrLoadModule('/src/services/chapterStorage.js');
const { readChapterStore, resetChapterStore } = await server.ssrLoadModule('/src/services/chapterStore.js');
const { submitMemberReportDraft } = await server.ssrLoadModule('/src/services/memberProfileService.js');
const key = 'aiche.chapterStore.v1';

function fixture() {
  const initial = {
    members: [{ id: 'member-1', name: 'Example', committee: 'OC', joinDate: '2025-01-01' }],
    sessions: [{ id: 'session-1' }, { id: 'session-2' }],
    tasks: [{ id: 'task-1', sessionId: 'session-1' }], events: [{ id: 'event-1' }],
    sessionScores: { 'session-1:member-1': { attendance: 'on-time' } },
    taskStatuses: { 'task-1:member-1': { status: 'on-time' } },
    eventAttendance: { 'event-1:member-1': { status: 'attended' } },
    monthlyReports: { 'member-1': [{ id: 'report-1' }] },
    progressMeta: { 'member-1': { lectures: [1, 2], quizzes: [1, 2], exams: [1, 2] } },
  };
  const raw = JSON.stringify(initial);
  const data = new Map([[key, raw]]);
  return { initial, raw, data, storage: {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, v),
  } };
}

test('legacy memberships have stable identifiers and retain member identity', () => {
  const { initial } = fixture();
  const first = getMemberships(initial);
  assert.deepEqual(first, getMemberships(initial));
  assert.equal(first[0].memberId, 'member-1');
  assert.equal(first[0].committeeId, 'oc');
});

test('adding and ending memberships preserves account and activity references', () => {
  const { storage, data, raw, initial } = fixture();
  const next = updateMemberships({ kind: 'add', memberId: 'member-1', committeeId: 'qc', position: 'Manager' }, 'lead_pres', storage);
  assert.equal(next.memberships.length, 2);
  assert.equal(data.get('aiche.chapterStore.memberships.v1.backup'), raw);
  assert.deepEqual(next.members, initial.members);
  assert.deepEqual(next.sessionScores, initial.sessionScores);
  assert.deepEqual(next.monthlyReports, initial.monthlyReports);
  assert.throws(() => updateMemberships({ kind: 'add', memberId: 'member-1', committeeId: 'qc', position: 'Member' }, 'lead_pres', storage), /already/);
  const updated = updateMemberships({ kind: 'update', id: next.memberships[1].id, position: 'Head' }, 'lead_pres', storage);
  assert.equal(updated.memberships[1].position, 'Head');
  const ended = updateMemberships({ kind: 'end', id: next.memberships[1].id }, 'lead_pres', storage);
  assert.equal(ended.memberships[1].status, 'Ended');
  assert.ok(ended.memberships[1].endedAt);
  assert.equal(ended.members.length, 1);
  assert.equal(ended.membershipActivity.length, 3);
});

test('malformed membership data is left unchanged', () => {
  const { storage, data } = fixture();
  const malformed = JSON.stringify({ members: [{ id: 'member-1' }], memberships: [{ id: 'broken' }] });
  data.set(key, malformed);
  assert.throws(() => updateMemberships({ kind: 'end', id: 'broken' }, 'lead_pres', storage));
  assert.equal(data.get(key), malformed);
});

test('repeated reads and initialization are stable', () => {
  const { storage, data } = fixture();
  const first = readChapterSnapshot(storage, () => { throw new Error('unexpected seed'); });
  assert.deepEqual(getMemberships(first), getMemberships(readChapterSnapshot(storage)));
  updateMemberships({ kind: 'add', memberId: 'member-1', committeeId: 'qc', position: 'Member' }, 'lead_pres', storage);
  const saved = data.get(key);
  assert.equal(getMemberships(readChapterSnapshot(storage)).length, 2);
  assert.equal(data.get(key), saved);
});

test('duplicate, unknown, and invalid imported memberships are preserved for review', () => {
  const { storage, data } = fixture();
  const valid = getMemberships(readChapterSnapshot(storage))[0];
  for (const memberships of [
    [valid, { ...valid, id: 'another' }],
    [{ ...valid, committeeId: 'unknown' }],
    [{ ...valid, memberId: 'missing' }],
    [{ ...valid, position: '' }],
    [{ ...valid, joinedAt: '2025-02-31' }],
    [{ ...valid, status: 'Ended', endedAt: null }],
    [{ ...valid, status: 'Ended', endedAt: '2024-01-01' }],
  ]) {
    const raw = JSON.stringify({ ...JSON.parse(data.get(key)), memberships });
    data.set(key, raw);
    assert.throws(() => readChapterSnapshot(storage));
    assert.equal(data.get(key), raw);
  }
});

test('ended memberships survive new membership periods', () => {
  const { storage } = fixture();
  const original = getMemberships(readChapterSnapshot(storage))[0];
  updateMemberships({ kind: 'end', id: original.id }, 'lead_pres', storage);
  const next = updateMemberships({ kind: 'add', memberId: 'member-1', committeeId: 'oc', position: 'Member' }, 'lead_pres', storage);
  assert.equal(next.memberships[0].status, 'Ended');
  assert.equal(next.memberships[1].status, 'Active');
  assert.notEqual(next.memberships[0].id, next.memberships[1].id);
});

test('malformed raw data is backed up without replacement; restoration is explicit', () => {
  const { storage, data, raw } = fixture();
  data.set('valid-backup', raw);
  data.set(key, '{broken');
  assert.throws(() => readChapterSnapshot(storage), { code: 'RECOVERY_REQUIRED' });
  assert.equal(data.get(key), '{broken');
  assert.equal(data.get('aiche.chapterStore.recovery.v1'), '{broken');
  assert.throws(() => restoreChapterBackup(storage, 'aiche.chapterStore.recovery.v1'));
  assert.equal(data.get(key), '{broken');
  let confirmation;
  assert.throws(() => restoreChapterBackup(storage, 'valid-backup'), (error) => {
    confirmation = error.details.confirmation;
    return error.code === 'CONFIRM_RESTORE';
  });
  restoreChapterBackup(storage, 'valid-backup', { confirmDestructive: true, confirmation });
  assert.equal(data.get(key), raw);
  assert.equal(data.get('aiche.chapterStore.beforeRestore.v1'), '{broken');
});

test('backups are retained across subsequent changes and corrupt versions', () => {
  const { storage, data, raw } = fixture();
  updateMemberships({ kind: 'add', memberId: 'member-1', committeeId: 'qc', position: 'Member' }, 'lead_pres', storage);
  updateMemberships({ kind: 'add', memberId: 'member-1', committeeId: 'pr', position: 'Member' }, 'lead_pres', storage);
  assert.equal(data.get('aiche.chapterStore.memberships.v1.backup'), raw);
  data.set(key, 'bad-one');
  assert.throws(() => readChapterSnapshot(storage));
  data.set(key, 'bad-two');
  assert.throws(() => readChapterSnapshot(storage));
  assert.equal(data.get('aiche.chapterStore.recovery.v1'), 'bad-one');
  assert.equal(data.get('aiche.chapterStore.recovery.v1.1'), 'bad-two');
});

test('unrelated stale snapshots merge without losing membership changes; conflicts reject', () => {
  const { storage, data, initial } = fixture();
  const stale = readChapterSnapshot(storage);
  updateMemberships({ kind: 'add', memberId: 'member-1', committeeId: 'qc', position: 'Member' }, 'lead_pres', storage);
  const next = { ...stale, sessionScores: { ...stale.sessionScores, 'session-2:member-1': { attendance: 'on-time' } } };
  saveChapterSnapshot(storage, next);
  assert.equal(next.memberships.length, 2);
  assert.deepEqual(next.members, initial.members);
  assert.deepEqual(next.monthlyReports, initial.monthlyReports);
  assert.deepEqual(next.sessionScores['session-1:member-1'], initial.sessionScores['session-1:member-1']);
  const before = data.get(key);
  assert.throws(() => saveChapterSnapshot(storage, { ...stale, sessionScores: {} }), { code: 'STORE_CONFLICT' });
  assert.equal(data.get(key), before);
  saveChapterSnapshot(storage, { ...next, monthlyReports: { ...next.monthlyReports, 'member-1': [{ id: 'report-2' }, ...next.monthlyReports['member-1']] } });
  assert.equal(JSON.parse(data.get(key)).memberships.length, 2);
});

test('demo reset refuses to erase recorded membership history', () => {
  const { storage, data } = fixture();
  updateMemberships({ kind: 'add', memberId: 'member-1', committeeId: 'qc', position: 'Member' }, 'lead_pres', storage);
  const before = data.get(key);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  try {
    assert.equal(resetChapterStore(), null);
    assert.equal(data.get(key), before);
    assert.equal(readChapterStore().memberships.length, 2);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});

test('seed initialization is stable and legacy memberships block demo reset', () => {
  const { storage, data } = fixture();
  data.delete(key);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  try {
    const seed = readChapterStore();
    const raw = data.get(key);
    assert.ok(seed.members.length > 0);
    assert.deepEqual(readChapterStore(), seed);
    assert.equal(data.get(key), raw);
    const reset = resetChapterStore();
    assert.equal(reset, null);
    assert.equal(data.get('aiche.chapterStore.beforeReset.v1'), undefined);
    assert.equal(data.get(key), raw);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});

test('unknown legacy committees are preserved for review', () => {
  const { storage, data, initial } = fixture();
  const raw = JSON.stringify({ ...initial, members: [{ id: 'member-1', committee: 'Unknown' }] });
  data.set(key, raw);
  assert.throws(() => readChapterSnapshot(storage), { code: 'RECOVERY_REQUIRED' });
  assert.equal(data.get(key), raw);
  assert.equal(data.get('aiche.chapterStore.recovery.v1'), raw);
});

for (const field of ['sessionScores', 'taskStatuses', 'eventAttendance', 'monthlyReports', 'progressMeta']) {
  test(`restoration rejects a backup missing ${field}`, () => {
    const { storage, data, initial, raw } = fixture();
    const incomplete = { ...initial };
    delete incomplete[field];
    data.set('backup', JSON.stringify(incomplete));
    assert.throws(() => restoreChapterBackup(storage, 'backup', { confirmDestructive: true }), { code: 'INVALID_BACKUP' });
    assert.equal(data.get(key), raw);
  });
}

test('restoration rejects missing explicit membership history', () => {
  const { storage, data, raw } = fixture();
  updateMemberships({ kind: 'add', memberId: 'member-1', committeeId: 'qc', position: 'Member' }, 'lead_pres', storage);
  const current = data.get(key);
  data.set('backup', raw);
  assert.throws(() => restoreChapterBackup(storage, 'backup', { confirmDestructive: true }), { code: 'MISSING_MEMBERSHIP_HISTORY' });
  assert.equal(data.get(key), current);
});

test('older backup requires a decision and preserves current raw data', () => {
  const { storage, data, raw } = fixture();
  const snapshot = readChapterSnapshot(storage);
  saveChapterSnapshot(storage, { ...snapshot, monthlyReports: { 'member-1': [{ id: 'report-2' }, ...snapshot.monthlyReports['member-1']] } });
  const current = data.get(key);
  data.set('backup', raw);
  let confirmation;
  assert.throws(() => restoreChapterBackup(storage, 'backup'), (error) => {
    confirmation = error.details.confirmation;
    return error.code === 'CONFIRM_RESTORE' && error.details.differences.some((d) => d.path.includes('report-2'));
  });
  assert.equal(data.get(key), current);
  const restored = restoreChapterBackup(storage, 'backup', { confirmDestructive: true, confirmation });
  assert.deepEqual(restored.monthlyReports['member-1'], [{ id: 'report-1' }]);
  assert.equal(data.get('aiche.chapterStore.beforeRestore.v1'), current);
  assert.equal(data.get(key), raw);
});

test('invalid historical references are rejected even with confirmation', () => {
  const { storage, data, raw, initial } = fixture();
  for (const [field, value] of [
    ['sessionScores', { 'missing:member-1': {} }],
    ['taskStatuses', { 'task-1:missing': {} }],
    ['eventAttendance', { 'missing:member-1': {} }],
    ['monthlyReports', { missing: [{ id: 'r' }] }],
    ['progressMeta', { missing: { lectures: [1, 2], quizzes: [1, 2], exams: [1, 2] } }],
  ]) {
    data.set('backup', JSON.stringify({ ...initial, [field]: value }));
    assert.throws(() => restoreChapterBackup(storage, 'backup', { confirmDestructive: true }),
      (error) => error.code === 'INVALID_BACKUP' && error.issues.some((i) => i.path.startsWith(field)));
    assert.equal(data.get(key), raw);
  }
});

function failWrites(storage, target = key) {
  return { ...storage, setItem(k, v) {
    if (k === target) throw Object.assign(new Error('quota'), { name: 'QuotaExceededError' });
    return storage.setItem(k, v);
  } };
}

test('failed normal persistence rejects without changing storage or the candidate', () => {
  const { storage, data, raw } = fixture();
  const snapshot = readChapterSnapshot(storage);
  const next = { ...snapshot, sessionScores: {} };
  const candidate = JSON.stringify(next);
  assert.throws(() => saveChapterSnapshot(failWrites(storage), next), { code: 'STORAGE_QUOTA' });
  assert.equal(data.get(key), raw);
  assert.equal(JSON.stringify(next), candidate);
});

test('failed backup creation never claims recovery or replaces the original', () => {
  const { storage, data } = fixture();
  data.set(key, '{broken');
  const failing = failWrites(storage, 'aiche.chapterStore.recovery.v1');
  assert.throws(() => readChapterSnapshot(failing), (error) =>
    error.code === 'BACKUP_FAILED' && error.cause.code === 'STORAGE_QUOTA');
  assert.equal(data.get(key), '{broken');
  assert.equal(data.has('aiche.chapterStore.recovery.v1'), false);
});

test('failed restoration retains current data and its backup', () => {
  const { storage, data, raw } = fixture();
  data.set('backup', raw);
  assert.throws(() => restoreChapterBackup(failWrites(storage), 'backup'), { code: 'STORAGE_QUOTA' });
  assert.equal(data.get(key), raw);
  assert.equal(data.get('aiche.chapterStore.beforeRestore.v1'), raw);
});

test('failed membership persistence leaves original records unchanged', () => {
  const { storage, data, raw } = fixture();
  assert.throws(() => updateMemberships({ kind: 'add', memberId: 'member-1', committeeId: 'qc', position: 'Member' }, 'lead_pres', failWrites(storage)),
    { code: 'STORAGE_QUOTA' });
  assert.equal(data.get(key), raw);
});

function withGlobals(values, run) {
  const previous = new Map(Object.keys(values).map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  for (const [name, value] of Object.entries(values)) Object.defineProperty(globalThis, name, { configurable: true, value });
  try { return run(); }
  finally {
    for (const [name, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
}

test('failed report submission retains the draft and stored reports', () => {
  const { storage, data, raw } = fixture();
  const draft = { month: 'November 2026', fileName: 'report.pdf' };
  withGlobals({ localStorage: failWrites(storage) }, () => {
    const result = submitMemberReportDraft('member-1', draft, 'qc@example.test');
    assert.equal(result.ok, false);
    assert.equal(result.error.code, 'STORAGE_QUOTA');
    assert.deepEqual(result.draft, { month: 'November 2026', fileName: 'report.pdf' });
    assert.equal(data.get(key), raw);
  });
});

test('legacy-derived membership history blocks reset', () => {
  const { storage, data, raw } = fixture();
  withGlobals({ localStorage: storage, window: { alert() {}, confirm() { throw new Error('unexpected confirmation'); } } }, () => {
    assert.equal(resetChapterStore(), null);
    assert.equal(data.get(key), raw);
  });
});

test('reset cancellation preserves the original value', () => {
  const { storage, data } = fixture();
  const raw = JSON.stringify({ members: [], sessions: [], tasks: [], events: [], sessionScores: {}, taskStatuses: {}, eventAttendance: {}, monthlyReports: {}, progressMeta: {} });
  data.set(key, raw);
  withGlobals({ localStorage: storage, window: { confirm: () => false, alert() {} } }, () => {
    assert.equal(resetChapterStore(), null);
    assert.equal(data.get(key), raw);
    assert.equal(data.has('aiche.chapterStore.beforeReset.v1'), false);
  });
});

test('membership updates preserve every historical collection and reference', () => {
  const { storage, data, initial } = fixture();
  const next = updateMemberships({ kind: 'add', memberId: 'member-1', committeeId: 'qc', position: 'Manager' }, 'lead_pres', storage);
  const ended = updateMemberships({ kind: 'end', id: next.memberships[1].id }, 'lead_pres', storage);
  for (const field of ['members', 'sessions', 'tasks', 'events', 'sessionScores', 'taskStatuses', 'eventAttendance', 'monthlyReports', 'progressMeta']) {
    assert.deepEqual(ended[field], initial[field]);
    assert.deepEqual(JSON.parse(data.get(key))[field], initial[field]);
  }
});

test('a restore confirmation cannot authorize a changed store or backup', () => {
  const { storage, data, raw, initial } = fixture();
  data.set('backup', JSON.stringify({ ...initial, monthlyReports: {} }));
  let confirmation;
  assert.throws(() => restoreChapterBackup(storage, 'backup'), (error) => {
    confirmation = error.details.confirmation;
    return error.code === 'CONFIRM_RESTORE';
  });
  const changed = JSON.stringify({ ...initial, monthlyReports: { 'member-1': [{ id: 'new-report' }] } });
  data.set(key, changed);
  assert.throws(() => restoreChapterBackup(storage, 'backup', { confirmDestructive: true, confirmation }), { code: 'CONFIRM_RESTORE' });
  assert.equal(data.get(key), changed);
  data.set(key, raw);
  data.set('backup', JSON.stringify({ ...initial, sessionScores: {} }));
  assert.throws(() => restoreChapterBackup(storage, 'backup', { confirmDestructive: true, confirmation }), { code: 'CONFIRM_RESTORE' });
  assert.equal(data.get(key), raw);
});

test('restoration aborts if its pre-restore backup cannot be written', () => {
  const { storage, data, raw } = fixture();
  data.set('backup', raw);
  assert.throws(() => restoreChapterBackup(failWrites(storage, 'aiche.chapterStore.beforeRestore.v1'), 'backup'), { code: 'BACKUP_FAILED' });
  assert.equal(data.get(key), raw);
  assert.equal(data.has('aiche.chapterStore.beforeRestore.v1'), false);
});

test('a normal save cannot remove an explicit membership period', () => {
  const { storage, data } = fixture();
  const added = updateMemberships({ kind: 'add', memberId: 'member-1', committeeId: 'qc', position: 'Member' }, 'lead_pres', storage);
  const before = data.get(key);
  assert.throws(() => saveChapterSnapshot(storage, { ...added, memberships: added.memberships.slice(0, 1), membershipActivity: [] }), { code: 'HISTORY_REMOVAL' });
  assert.equal(data.get(key), before);
});

test('a normal save cannot drop a historical collection', () => {
  const { storage, data, raw } = fixture();
  const next = { ...readChapterSnapshot(storage) };
  delete next.monthlyReports;
  assert.throws(() => saveChapterSnapshot(storage, next), { code: 'HISTORY_REMOVAL' });
  assert.equal(data.get(key), raw);
});
