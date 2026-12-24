import { getMemberships } from './membershipRecords';
import { ChapterDataError, HISTORICAL_FIELDS, validateChapterShape } from './chapterValidation';
export { ChapterDataError, validateChapterShape } from './chapterValidation';
export const CHAPTER_STORE_KEY = 'aiche.chapterStore.v1';
const baseSnapshot = Symbol('chapter snapshot');
const restoreReviews = new WeakMap();

export function getChapterStorage() {
  try {
    const storage = globalThis.localStorage;
    if (!storage) throw new Error('Browser storage is unavailable.');
    return storage;
  } catch (cause) {
    throw new ChapterDataError('STORAGE_UNAVAILABLE', 'Browser storage is unavailable. Check browser storage settings and retry.', { cause });
  }
}

function read(storage, key) {
  try { return storage.getItem(key); }
  catch (cause) { throw new ChapterDataError('STORAGE_READ_FAILED', 'Could not read browser storage. Check storage settings and retry.', { cause, details: { key } }); }
}
function write(storage, key, raw) {
  try { storage.setItem(key, raw); }
  catch (cause) {
    const quota = cause?.name === 'QuotaExceededError' || cause?.name === 'NS_ERROR_DOM_QUOTA_REACHED';
    throw new ChapterDataError(quota ? 'STORAGE_QUOTA' : 'STORAGE_WRITE_FAILED',
      quota ? 'Browser storage is full. Free storage or export a copy before retrying.' : 'Could not write browser storage. Check storage settings and retry.',
      { cause, details: { key } });
  }
}
export function readChapterValue(storage, key = CHAPTER_STORE_KEY) { return read(storage, key); }
function remember(store, raw) {
  Object.defineProperty(store, baseSnapshot, { value: raw, writable: true, enumerable: true, configurable: true });
  return store;
}

export function backupChapterRaw(storage, raw, prefix = 'aiche.chapterStore.recovery.v1') {
  if (raw === null) return null;
  let key = prefix;
  let suffix = 0;
  while (read(storage, key) !== null) {
    if (read(storage, key) === raw) return key;
    key = `${prefix}.${++suffix}`;
  }
  try { write(storage, key, raw); }
  catch (cause) {
    throw new ChapterDataError('BACKUP_FAILED', 'Could not create a backup. The original was left in place. Check storage capacity before retrying.', { cause });
  }
  return key;
}

export function readChapterSnapshot(storage, seed) {
  const raw = read(storage, CHAPTER_STORE_KEY);
  if (raw === null) {
    if (!seed) throw new ChapterDataError('STORE_MISSING', 'Chapter data is unavailable.');
    const initial = seed();
    validateChapterShape(initial);
    const serialized = JSON.stringify(initial);
    if (read(storage, CHAPTER_STORE_KEY) !== null) return readChapterSnapshot(storage, seed);
    write(storage, CHAPTER_STORE_KEY, serialized);
    return remember(initial, serialized);
  }
  try {
    const parsed = JSON.parse(raw);
    validateChapterShape(parsed);
    return remember(parsed, raw);
  } catch (cause) {
    const backupKey = backupChapterRaw(storage, raw);
    throw new ChapterDataError('RECOVERY_REQUIRED', 'Chapter data needs review. The original remains in place and a recovery copy is available.',
      { cause, issues: cause.issues, details: { backupKey } });
  }
}

const equal = (a, b) => {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => equal(v, b[i]));
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && equal(a[k], b[k]));
  }
  return false;
};

export function saveChapterSnapshot(storage, next) {
  const baseRaw = next[baseSnapshot];
  if (typeof baseRaw !== 'string') throw new ChapterDataError('SNAPSHOT_REQUIRED', 'Reload chapter data before saving.');
  const currentRaw = read(storage, CHAPTER_STORE_KEY);
  if (currentRaw === null) throw new ChapterDataError('STORE_CHANGED', 'Chapter data changed. Reload before saving.');
  let current;
  try { current = JSON.parse(currentRaw); validateChapterShape(current); }
  catch (cause) {
    backupChapterRaw(storage, currentRaw);
    throw new ChapterDataError('RECOVERY_REQUIRED', 'Chapter data needs recovery. Changes were not saved.', { cause, issues: cause.issues });
  }
  const base = JSON.parse(baseRaw);
  validateChapterShape(next);
  for (const field of HISTORICAL_FIELDS) {
    if (Object.hasOwn(current, field) && !Object.hasOwn(next, field) && Object.hasOwn(base, field)) {
      throw new ChapterDataError('HISTORY_REMOVAL', 'Historical collections cannot be removed by an ordinary save.', { details: { field } });
    }
  }
  const merged = { ...current };
  for (const key of new Set([...Object.keys(base), ...Object.keys(next)])) {
    if (equal(base[key], next[key])) continue;
    if (!equal(base[key], current[key]) && !equal(next[key], current[key])) {
      throw new ChapterDataError('STORE_CONFLICT', 'Chapter data changed in another view. Reload and retry.', { details: { key } });
    }
    if (Object.hasOwn(next, key)) merged[key] = next[key];
    else delete merged[key];
  }
  for (const [key, context] of Object.entries(current.awardContexts || {})) {
    const nextContext = merged.awardContexts?.[key];
    if (!nextContext || context.membershipIds.some((id) => !nextContext.membershipIds?.includes(id))) {
      throw new ChapterDataError('HISTORY_REMOVAL', 'Award destinations cannot be removed by an ordinary save.');
    }
  }
  for (const id of Object.keys(current.membershipProgress || {})) {
    if (!Object.hasOwn(merged.membershipProgress || {}, id)) throw new ChapterDataError('HISTORY_REMOVAL', 'Membership progress cannot be removed by an ordinary save.');
  }
  // Membership periods and activity cannot be removed by ordinary saves.
  if (current.memberships !== undefined) {
    const retained = new Map((merged.memberships || []).map((m) => [m.id, m]));
    if (current.memberships.some((m) => {
      const n = retained.get(m.id);
      return !n || n.memberId !== m.memberId || n.committeeId !== m.committeeId ||
        n.joinedAt !== m.joinedAt || (m.status === 'Ended' && !equal(m, n));
    })) throw new ChapterDataError('HISTORY_REMOVAL', 'Membership history cannot be removed or rewritten by an ordinary save.');
  } else {
    const retained = new Map(getMemberships(merged).map((m) => [m.id, m]));
    if (getMemberships(current).some((m) => !retained.has(m.id))) {
      throw new ChapterDataError('HISTORY_REMOVAL', 'Legacy membership history cannot be removed by an ordinary save.');
    }
  }
  if (Array.isArray(current.membershipActivity) && current.membershipActivity.some((a) => !equal(a, (merged.membershipActivity || []).find((b) => b.id === a.id)))) {
    throw new ChapterDataError('HISTORY_REMOVAL', 'Membership activity cannot be removed by an ordinary save.');
  }
  validateChapterShape(merged);
  const raw = JSON.stringify(merged);
  if (read(storage, CHAPTER_STORE_KEY) !== currentRaw) throw new ChapterDataError('STORE_CONFLICT', 'Chapter data changed. Reload before retrying.');
  write(storage, CHAPTER_STORE_KEY, raw);
  for (const key of Object.keys(next)) if (!Object.hasOwn(merged, key)) delete next[key];
  Object.assign(next, merged);
  return remember(next, raw);
}

// Compare retained records, including changed values, rather than relying on counts or timestamps.
export function compareChapterHistory(current, backup) {
  const differences = [];
  const compare = (path, before, after) => {
    if (!equal(before, after)) differences.push({ path, kind: after === undefined ? 'removed' : 'changed' });
  };
  for (const field of ['members', 'sessions', 'tasks', 'events', 'memberships', 'membershipActivity']) {
    const before = field === 'memberships' ? getMemberships(current) : current[field] || [];
    const after = field === 'memberships' ? getMemberships(backup) : backup[field] || [];
    const byId = new Map(after.map((r) => [r.id, r]));
    before.forEach((r) => compare(`${field}.${r.id}`, r, byId.get(r.id)));
  }
  for (const field of HISTORICAL_FIELDS) {
    for (const [key, value] of Object.entries(current[field] || {})) {
      if (field === 'monthlyReports') {
        const reports = new Map((backup[field]?.[key] || []).map((r) => [r.id, r]));
        value.forEach((r) => compare(`${field}.${key}.${r.id}`, r, reports.get(r.id)));
      } else compare(`${field}.${key}`, value, backup[field]?.[key]);
    }
  }
  for (const [key, value] of Object.entries(current.awardContexts || {})) compare(`awardContexts.${key}`, value, backup.awardContexts?.[key]);
  for (const [key, value] of Object.entries(current.membershipProgress || {})) compare(`membershipProgress.${key}`, value, backup.membershipProgress?.[key]);
  return differences;
}

// Destructive restoration requires an explicit decision after reviewing error.details.
export function restoreChapterBackup(storage, backupKey, { confirmDestructive = false, confirmation } = {}) {
  if (!backupKey || backupKey === CHAPTER_STORE_KEY) throw new ChapterDataError('BACKUP_REQUIRED', 'Choose a backup key.');
  const currentRaw = read(storage, CHAPTER_STORE_KEY);
  let current;
  let currentError;
  if (currentRaw !== null) {
    try { current = JSON.parse(currentRaw); validateChapterShape(current); }
    catch (cause) { currentError = cause; }
  }
  const raw = read(storage, backupKey);
  if (raw === null) throw new ChapterDataError('BACKUP_NOT_FOUND', 'Backup not found.');
  let parsed;
  try { parsed = JSON.parse(raw); validateChapterShape(parsed, { requireHistory: true }); }
  catch (cause) { throw new ChapterDataError('INVALID_BACKUP', 'The backup is incomplete or invalid. Choose a complete, valid backup.', { cause, issues: cause.issues }); }
  if (current?.memberships !== undefined && parsed.memberships === undefined) {
    throw new ChapterDataError('MISSING_MEMBERSHIP_HISTORY', 'The backup lacks explicit membership history. Choose another backup.');
  }
  const differences = current && !currentError ? compareChapterHistory(current, parsed) : [];
  const review = confirmation && typeof confirmation === 'object' ? restoreReviews.get(confirmation) : undefined;
  const approved = confirmDestructive === true && review?.currentRaw === currentRaw &&
    review?.backupRaw === raw && review?.backupKey === backupKey && review?.storage === storage;
  if ((currentError || differences.length) && !approved) {
    const token = Object.freeze({});
    restoreReviews.set(token, { currentRaw, backupRaw: raw, backupKey, storage });
    throw new ChapterDataError('CONFIRM_RESTORE', 'Restoration may replace existing history. Review the differences and explicitly confirm.',
      { cause: currentError, details: { currentInvalid: Boolean(currentError), differences, confirmation: token } });
  }
  backupChapterRaw(storage, currentRaw, 'aiche.chapterStore.beforeRestore.v1');
  if (read(storage, CHAPTER_STORE_KEY) !== currentRaw) throw new ChapterDataError('STORE_CONFLICT', 'Chapter data changed during restoration. Review again.');
  write(storage, CHAPTER_STORE_KEY, raw);
  if (confirmation) restoreReviews.delete(confirmation);
  return remember(parsed, raw);
}
