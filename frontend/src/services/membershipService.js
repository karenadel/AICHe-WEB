import { readChapterStore } from './chapterStore';
import { backupChapterRaw, getChapterStorage, readChapterSnapshot, readChapterValue, saveChapterSnapshot } from './chapterStorage';
import { COMMITTEES, getMemberships } from './membershipRecords';
import { captureLegacyAwardContexts } from './activityContext';
import { DatabasePermissionError, canManageMemberships } from './databasePermissions';
import { MOCK_USERS } from './mockUsers';
export { COMMITTEES, getMemberships } from './membershipRecords';

const newId = () => globalThis.crypto?.randomUUID?.() || `membership_${Date.now()}_${Math.random().toString(36).slice(2)}`;
const timestamp = () => new Date().toISOString();
const backupKey = 'aiche.chapterStore.memberships.v1.backup';

function assertMembershipAuthorization(actorOrId) {
  let resolvedActor = null;
  if (actorOrId && typeof actorOrId === 'object') {
    resolvedActor = actorOrId;
  } else if (typeof actorOrId === 'string' && actorOrId.trim()) {
    resolvedActor = MOCK_USERS.find((u) => u.id === actorOrId) || null;
  }
  if (!canManageMemberships(resolvedActor)) {
    throw new DatabasePermissionError(
      'Permission denied: Only President, Vice President, or Secretary can modify chapter memberships.',
      { permission: 'manage_memberships' },
    );
  }
  return resolvedActor.id;
}

export function updateMemberships(change, actorOrId = null, storage) {
  const actorId = assertMembershipAuthorization(actorOrId);
  if (storage === undefined) {
    storage = getChapterStorage();
    if (readChapterValue(storage) === null) readChapterStore();
  }
  const store = readChapterSnapshot(storage, () => { throw new Error('Chapter data is unavailable.'); });
  const raw = readChapterValue(storage);
  let memberships;
  try { memberships = getMemberships(store).map((m) => ({ ...m })); }
  catch (err) { backupChapterRaw(storage, raw); throw err; }
  const base = captureLegacyAwardContexts({ ...store, memberships });
  let action;
  let record;
  if (change.kind === 'add') {
    const committee = COMMITTEES.find((c) => c.id === change.committeeId);
    if (!committee || !store.members.some((m) => m.id === change.memberId)) throw new Error('Choose an existing member and committee.');
    if (memberships.some((m) => m.memberId === change.memberId && m.committeeId === committee.id && m.status === 'Active')) {
      throw new Error('This member already has an active membership in this committee.');
    }
    const position = change.position?.trim();
    if (!position) throw new Error('Enter a position.');
    record = { id: newId(), memberId: change.memberId, committeeId: committee.id, committee: committee.name,
      position, status: 'Active', joinedAt: timestamp(), endedAt: null };
    memberships.push(record);
    action = 'Membership added';
  } else if (change.kind === 'update' || change.kind === 'end') {
    const index = memberships.findIndex((m) => m.id === change.id);
    if (index < 0) throw new Error('Membership not found.');
    const existing = memberships[index];
    if (existing.status !== 'Active') throw new Error('Ended memberships are retained as history.');
    if (change.kind === 'end') {
      record = { ...existing, status: 'Ended', endedAt: timestamp() };
      action = 'Membership ended';
    } else {
      const position = change.position?.trim();
      if (!position) throw new Error('Enter a position.');
      record = { ...existing, position };
      action = 'Membership updated';
    }
    memberships[index] = record;
  } else throw new Error('Unknown membership operation.');

  const next = { ...base, memberships, membershipSchemaVersion: 1,
    membershipActivity: [{ id: newId(), action, membershipId: record.id, actorId, timestamp: timestamp() },
      ...(Array.isArray(store.membershipActivity) ? store.membershipActivity : [])] };
  if (readChapterValue(storage, backupKey) === null) backupChapterRaw(storage, raw, backupKey);
  if (Object.keys(base.awardContexts || {}).length > Object.keys(store.awardContexts || {}).length) {
    backupChapterRaw(storage, raw, 'aiche.chapterStore.awardContexts.before.v1');
  }
  saveChapterSnapshot(storage, next);
  return next;
}
