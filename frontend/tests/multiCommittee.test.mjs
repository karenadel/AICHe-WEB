import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true }, appType: 'custom' });
after(() => server.close());
const context = await server.ssrLoadModule('/src/services/activityContext.js');
const points = await server.ssrLoadModule('/src/services/membershipPoints.js');
const chapter = await server.ssrLoadModule('/src/services/chapterStore.js');
const storageApi = await server.ssrLoadModule('/src/services/chapterStorage.js');
const membership = await server.ssrLoadModule('/src/services/membershipService.js');
const profile = await server.ssrLoadModule('/src/services/memberProfileService.js');

function fixture() {
  const period = (id, committeeId, committee, joinedAt, status = 'Active', endedAt = null) =>
    ({ id, memberId: 'm1', committeeId, committee, position: 'Member', joinedAt, status, endedAt });
  return {
    members: [{ id: 'm1', committee: 'OC' }],
    memberships: [
      period('oc-old', 'oc', 'OC', '2025-01-01', 'Ended', '2025-06-30'),
      period('web', 'web-development', 'Web Development', '2025-01-01'),
      period('oc-new', 'oc', 'OC', '2025-07-01'),
    ],
    sessions: [
      { id: 's1', type: 'session', title: 'Shared', owner: 'OC', visibility: 'specific', targetCommittees: ['Web Development'], date: '2025-03-01' },
      { id: 's2', type: 'session', title: 'Public', owner: 'OC', visibility: 'public', targetCommittees: [], date: '2025-08-01' },
      { id: 's3', type: 'session', title: 'Restricted', owner: 'QC', visibility: 'specific', targetCommittees: ['QC'], date: '2025-08-01' },
    ],
    tasks: [{ id: 't1', owner: 'OC', visibility: 'public', date: '2025-08-01', sessionId: 's2' }],
    events: [], sessionScores: {}, taskStatuses: {}, eventAttendance: {}, monthlyReports: {}, progressMeta: {},
  };
}

test('multiple memberships retain identity and reject duplicate or invalid membership', () => {
  const s = fixture();
  assert.equal(membership.getMemberships(s).filter((m) => m.status === 'Active').length, 2);
  assert.throws(() => membership.getMemberships({ ...s, memberships: [...s.memberships, { ...s.memberships[1], id: 'duplicate' }] }));
  assert.throws(() => membership.getMemberships({ ...s, memberships: [{ ...s.memberships[1], memberId: 'missing' }] }));
});

test('organizer is independent of audience and points destination', () => {
  let s = fixture();
  assert.equal(s.sessions[0].owner, 'OC');
  assert.deepEqual(context.eligibleMemberships(s, 'session', 's1', 'm1').map((m) => m.id), ['web']);
  assert.equal(context.committeeCanAttend(s.sessions[2], 'web-development'), false);
  s = context.writeAwardContext(s, 'session', 's1', 'm1');
  s.sessionScores['s1:m1'] = { attendance: 'on-time', engagement: 'active', bonus: 1 };
  assert.equal(points.memberPointScopes(s, 'm1').chapter.total, 4);
  assert.equal(points.memberPointScopes(s, 'm1').periods.find((p) => p.membership.id === 'web').total, 4);
  assert.equal(s.sessions[0].owner, 'OC');
});

test('shared awards count once at chapter level and separately in selected periods', () => {
  let s = fixture();
  assert.throws(() => context.writeAwardContext(s, 'session', 's2', 'm1'));
  assert.throws(() => context.writeAwardContext(s, 'session', 's2', 'm1', ['oc-old']));
  s = context.writeAwardContext(s, 'session', 's2', 'm1', ['web', 'oc-new']);
  s.sessionScores['s2:m1'] = { attendance: 'late-15', engagement: 'active', bonus: 2 };
  const scopes = points.memberPointScopes(s, 'm1');
  assert.equal(Object.keys(s.sessionScores).length, 1);
  assert.equal(scopes.chapter.total, 4);
  assert.equal(scopes.periods.find((p) => p.membership.id === 'web').total, 4);
  assert.equal(scopes.periods.find((p) => p.membership.id === 'oc-new').total, 4);
});

test('ended membership points survive rejoining and cannot receive new awards', () => {
  let s = fixture();
  s.sessions[0].targetCommittees = ['OC'];
  s.sessionScores['s1:m1'] = { attendance: 'on-time' };
  s.awardContexts = { [context.awardKey('session', 's1', 'm1')]: { kind: 'session', activityId: 's1', memberId: 'm1', membershipIds: ['oc-old'] } };
  const scopes = points.memberPointScopes(s, 'm1');
  assert.equal(scopes.periods.find((p) => p.membership.id === 'oc-old').total, 2);
  assert.equal(scopes.periods.find((p) => p.membership.id === 'oc-new').total, 0);
  assert.equal(scopes.chapter.total, 2);
  assert.throws(() => context.writeAwardContext(s, 'session', 's1', 'm1', ['oc-old']));
});

test('chapter and period progress use membership context and do not inherit chapter academic totals', () => {
  let s = fixture();
  s.sessionScores['s1:m1'] = { attendance: 'on-time' };
  s = context.writeAwardContext(s, 'session', 's2', 'm1', ['web']);
  s.sessionScores['s2:m1'] = { attendance: 'late-15' };
  s.progressMeta.m1 = { lectures: [3, 4], quizzes: [1, 2], exams: [1, 2] };
  const chapterStats = points.memberProgressScopes(s, 'm1');
  const web = points.memberProgressScopes(s, 'm1', 'web');
  const oc = points.memberProgressScopes(s, 'm1', 'oc-new');
  assert.equal(chapterStats.find((p) => p.label === 'Sessions').fraction, '2 / 2');
  assert.equal(web.find((p) => p.label === 'Sessions').fraction, '2 / 2');
  assert.equal(oc.find((p) => p.label === 'Sessions').fraction, '0 / 1');
  assert.equal(web.some((p) => p.label === 'Lectures'), false);
  assert.equal(chapterStats.find((p) => p.label === 'Lectures').fraction, '3 / 4');
});

test('ambiguous historical records stay chapter-only and formulas remain unchanged', () => {
  const s = fixture();
  s.sessionScores['s2:m1'] = { attendance: 'absent-unexcused', engagement: 'active', bonus: 3 };
  s.taskStatuses['t1:m1'] = { status: 'on-time' };
  assert.equal(context.resolveAwardContext(s, 'session', 's2', 'm1').source, 'unassigned');
  assert.equal(chapter.calculateMemberPoints(s, 'm1').total, 5);
  assert.equal(points.memberPointScopes(s, 'm1').chapter.total, 5);
});

test('ending and rejoining preserves scores, references and distinct periods through storage', () => {
  const s = fixture();
  s.sessionScores['s1:m1'] = { attendance: 'on-time' };
  s.monthlyReports.m1 = [{ id: 'r1' }];
  const raw = JSON.stringify(s);
  const data = new Map([['aiche.chapterStore.v1', raw]]);
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const ended = membership.updateMemberships({ kind: 'end', id: 'web' }, 'lead_pres', storage);
  const joined = membership.updateMemberships({ kind: 'add', memberId: 'm1', committeeId: 'web-development', position: 'Head' }, 'lead_pres', storage);
  assert.equal(ended.memberships.find((m) => m.id === 'web').status, 'Ended');
  assert.notEqual(joined.memberships.at(-1).id, 'web');
  assert.deepEqual(joined.sessionScores, s.sessionScores);
  assert.deepEqual(joined.monthlyReports, s.monthlyReports);
  assert.equal(data.get('aiche.chapterStore.memberships.v1.backup'), raw);
  assert.deepEqual(storageApi.readChapterSnapshot(storage).members, s.members);
});

test('membership changes freeze historical destinations without duplicating awards on retry', () => {
  const s = fixture();
  s.sessionScores['s1:m1'] = { attendance: 'on-time' };
  s.sessionScores['s2:m1'] = { attendance: 'late-15' };
  const raw = JSON.stringify(s);
  const data = new Map([['aiche.chapterStore.v1', raw]]);
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const ended = membership.updateMemberships({ kind: 'end', id: 'web' }, 'lead_pres', storage);
  assert.equal(context.resolveAwardContext(ended, 'session', 's1', 'm1').membershipIds[0], 'web');
  assert.equal(context.resolveAwardContext(ended, 'session', 's2', 'm1').source, 'unassigned');
  assert.equal(data.get('aiche.chapterStore.awardContexts.before.v1'), raw);
  const again = context.captureLegacyAwardContexts(ended);
  assert.deepEqual(again.awardContexts, ended.awardContexts);
  assert.deepEqual(again.sessionScores, s.sessionScores);
  assert.equal(points.memberPointScopes(again, 'm1').chapter.total, 3);
});

test('committee IDs preserve organizer and audience independently on new activities', () => {
  const metadata = context.activityCommitteeMetadata('OC', ['Web Development']);
  assert.deepEqual(metadata, { organizerCommitteeId: 'oc', targetCommitteeIds: ['web-development'] });
  assert.throws(() => context.activityCommitteeMetadata('Unknown', ['OC']));
  const s = fixture();
  s.sessions[0] = { ...s.sessions[0], ...metadata };
  assert.equal(context.committeeCanAttend(s.sessions[0], 'oc'), false);
  assert.equal(context.committeeCanAttend(s.sessions[0], 'web-development'), true);
});

test('failed attribution backup leaves membership and historical scores untouched', () => {
  const s = fixture();
  s.sessionScores['s1:m1'] = { attendance: 'on-time' };
  const raw = JSON.stringify(s);
  const data = new Map([['aiche.chapterStore.v1', raw]]);
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => {
    if (k.startsWith('aiche.chapterStore.awardContexts.before')) throw Error('storage full');
    data.set(k, v);
  } };
  assert.throws(() => membership.updateMemberships({ kind: 'end', id: 'web' }, 'lead_pres', storage), { code: 'BACKUP_FAILED' });
  assert.equal(data.get('aiche.chapterStore.v1'), raw);
});

test('academic progress remains tied to its membership period', () => {
  const s = fixture();
  s.membershipProgress = { 'oc-old': { lectures: [2, 3] }, 'oc-new': { lectures: [1, 4] } };
  const raw = JSON.stringify(s);
  const data = new Map([['aiche.chapterStore.v1', raw]]);
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const snapshot = storageApi.readChapterSnapshot(storage);
  assert.equal(points.memberProgressScopes(snapshot, 'm1', 'oc-old').find((p) => p.label === 'Lectures').fraction, '2 / 3');
  assert.equal(points.memberProgressScopes(snapshot, 'm1', 'oc-new').find((p) => p.label === 'Lectures').fraction, '1 / 4');
  assert.throws(() => storageApi.saveChapterSnapshot(storage, { ...snapshot, membershipProgress: {} }), { code: 'HISTORY_REMOVAL' });
  assert.equal(data.get('aiche.chapterStore.v1'), raw);
});

test('reports can retain an ended membership period without changing member identity', () => {
  const s = fixture();
  const data = new Map([['aiche.chapterStore.v1', JSON.stringify(s)]]);
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  try {
    const result = profile.submitMemberReportDraft('m1', { month: 'June 2025', fileName: 'report.pdf', membershipId: 'oc-old' });
    assert.equal(result.ok, true);
    const saved = storageApi.readChapterSnapshot(storage);
    assert.equal(saved.monthlyReports.m1[0].membershipId, 'oc-old');
    const before = data.get('aiche.chapterStore.v1');
    const invalid = profile.submitMemberReportDraft('m1', { month: 'June 2025', fileName: 'report.pdf', membershipId: 'missing' });
    assert.equal(invalid.ok, false);
    assert.equal(data.get('aiche.chapterStore.v1'), before);
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});
