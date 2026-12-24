import { COMMITTEES, getMemberships } from './membershipRecords';
import { activityFor, awardKey } from './activityContext';

export const HISTORICAL_FIELDS = ['sessionScores', 'taskStatuses', 'eventAttendance', 'monthlyReports', 'progressMeta'];

export class ChapterDataError extends Error {
  constructor(code, message, { issues = [], cause, details } = {}) {
    super(message, { cause });
    this.name = 'ChapterDataError';
    this.code = code;
    this.issues = issues;
    this.details = details;
  }
}

const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const string = (v) => typeof v === 'string';
const number = (v) => typeof v === 'number' && Number.isFinite(v);

// Optional fields remain optional for older records. Unknown fields are retained.
export function validateChapterShape(store, { requireHistory = false } = {}) {
  const issues = [];
  const issue = (path, message) => issues.push({ path, message });
  if (!object(store)) throw new ChapterDataError('INVALID_STORE', 'Chapter data must be an object.', { issues: [{ path: '$', message: 'Expected an object.' }] });
  const ids = {};
  for (const field of ['members', 'sessions', 'tasks', 'events']) {
    ids[field] = new Set();
    if (!Array.isArray(store[field])) { issue(field, 'Expected an array.'); continue; }
    store[field].forEach((record, index) => {
      const path = `${field}[${index}]`;
      if (!object(record) || !string(record.id) || !record.id.trim()) { issue(path, 'Expected a record with a nonempty ID.'); return; }
      if (ids[field].has(record.id)) issue(`${path}.id`, 'Duplicate ID.');
      ids[field].add(record.id);
      const fields = {
        members: ['name', 'username', 'committee', 'position', 'joinDate'],
        sessions: ['title', 'date', 'owner', 'visibility'],
        tasks: ['title', 'date', 'owner', 'sessionId'],
        events: ['name', 'date', 'location'],
      }[field];
      for (const name of fields) if (record[name] != null && !string(record[name])) issue(`${path}.${name}`, 'Expected text.');
      if (['sessions', 'tasks'].includes(field) && record.targetCommittees != null &&
          (!Array.isArray(record.targetCommittees) || !record.targetCommittees.every(string))) issue(`${path}.targetCommittees`, 'Expected an array of names.');
      if (['sessions', 'tasks'].includes(field) && record.organizerCommitteeId !== undefined &&
          !COMMITTEES.some((c) => c.id === record.organizerCommitteeId && c.name === record.owner)) issue(`${path}.organizerCommitteeId`, 'Organizer must match a registered committee.');
      if (['sessions', 'tasks'].includes(field) && record.targetCommitteeIds !== undefined &&
          (!Array.isArray(record.targetCommitteeIds) || !Array.isArray(record.targetCommittees) ||
            record.targetCommitteeIds.length !== record.targetCommittees.length ||
            !record.targetCommitteeIds.every((id, i) => COMMITTEES.some((c) => c.id === id && c.name === record.targetCommittees[i])))) {
        issue(`${path}.targetCommitteeIds`, 'Audience IDs must match the recorded committee names.');
      }
    });
  }
  try { getMemberships(store); } catch (err) { issue('memberships', err.message); }
  if (Array.isArray(store.tasks)) store.tasks.forEach((task, i) => {
    if (task?.sessionId != null && task.sessionId !== '' && !ids.sessions.has(task.sessionId)) issue(`tasks[${i}].sessionId`, 'Unknown session ID.');
  });
  const references = Object.fromEntries(['sessions', 'tasks', 'events'].map((field) => [
    field, new Set([...ids[field]].flatMap((id) => [...ids.members].map((member) => `${id}:${member}`))),
  ]));
  for (const field of HISTORICAL_FIELDS) {
    if (!Object.hasOwn(store, field) && !requireHistory) continue;
    if (!object(store[field])) { issue(field, 'Expected a keyed object.'); continue; }
    for (const [key, record] of Object.entries(store[field])) {
      const path = `${field}.${key}`;
      const target = { sessionScores: 'sessions', taskStatuses: 'tasks', eventAttendance: 'events' }[field];
      if (target) {
        // Match complete keys so IDs containing colons remain supported.
        if (!references[target].has(key)) issue(path, 'Unknown activity or member reference.');
        if (!object(record)) { issue(path, 'Expected a record.'); continue; }
        if (field === 'sessionScores' && !['attendance', 'engagement', 'bonus'].some((name) => record[name] != null)) issue(path, 'Expected at least one score field.');
        if (field !== 'sessionScores' && !string(record.status)) issue(`${path}.status`, 'Expected a status.');
        const fields = field === 'sessionScores' ? ['attendance', 'engagement', 'updatedAt'] : ['status', 'updatedAt'];
        for (const name of fields) if (record[name] != null && !string(record[name])) issue(`${path}.${name}`, 'Expected text.');
        if (field === 'sessionScores' && record.bonus != null && !(number(record.bonus) || (string(record.bonus) && record.bonus.trim() && Number.isFinite(Number(record.bonus))))) issue(`${path}.bonus`, 'Expected a finite number.');
      } else {
        if (!ids.members.has(key)) issue(path, 'Unknown member ID.');
        if (field === 'monthlyReports') {
          if (!Array.isArray(record)) { issue(path, 'Expected a report array.'); continue; }
          const reportIds = new Set();
          record.forEach((report, i) => {
            if (!object(report) || !string(report.id) || !report.id.trim()) { issue(`${path}[${i}]`, 'Expected a report with an ID.'); return; }
            if (reportIds.has(report.id)) issue(`${path}[${i}].id`, 'Duplicate report ID.');
            reportIds.add(report.id);
            if (report.membershipId != null) {
              let memberships = [];
              try { memberships = getMemberships(store); } catch { /* already reported */ }
              if (!memberships.some((m) => m.id === report.membershipId && m.memberId === key)) issue(`${path}[${i}].membershipId`, 'Unknown member-specific membership.');
            }
            for (const name of ['month', 'status', 'fileName', 'uploadedBy', 'uploadedAt']) if (report[name] != null && !string(report[name])) issue(`${path}[${i}].${name}`, 'Expected text.');
          });
        } else {
          if (!object(record)) { issue(path, 'Expected progress metadata.'); continue; }
          for (const name of ['lectures', 'quizzes', 'exams']) if (!Array.isArray(record[name]) || record[name].length !== 2 || !record[name].every(number)) issue(`${path}.${name}`, 'Expected a pair of finite numbers.');
        }
      }
    }
  }
  if (store.membershipSchemaVersion !== undefined && (!Number.isInteger(store.membershipSchemaVersion) || store.membershipSchemaVersion < 1)) {
    issue('membershipSchemaVersion', 'Expected a positive integer.');
  }
  if (store.awardContexts !== undefined) {
    if (!object(store.awardContexts)) issue('awardContexts', 'Expected a keyed object.');
    else {
      let memberships = [];
      try { memberships = getMemberships(store); } catch { /* already reported */ }
      for (const [key, value] of Object.entries(store.awardContexts)) {
        const path = `awardContexts.${key}`;
        const scoreField = { session: 'sessionScores', task: 'taskStatuses', event: 'eventAttendance' }[value?.kind];
        if (!object(value) || !['session', 'task', 'event'].includes(value.kind) ||
            !ids.members.has(value.memberId) || !activityFor(store, value.kind, value.activityId) ||
            !store[scoreField]?.[`${value.activityId}:${value.memberId}`] ||
            key !== awardKey(value.kind, value.activityId, value.memberId) ||
            !Array.isArray(value.membershipIds) || (!value.membershipIds.length && value.source !== 'unassigned') ||
            new Set(value.membershipIds).size !== value.membershipIds.length ||
            value.membershipIds.some((id) => !memberships.some((m) => m.id === id && m.memberId === value.memberId))) {
          issue(path, 'Expected a valid activity and member-specific membership destinations.');
        }
      }
    }
  }
  if (store.membershipProgress !== undefined) {
    if (!object(store.membershipProgress)) issue('membershipProgress', 'Expected a keyed object.');
    else {
      let memberships = [];
      try { memberships = getMemberships(store); } catch { /* already reported */ }
      for (const [id, meta] of Object.entries(store.membershipProgress)) {
        if (!memberships.some((m) => m.id === id) || !object(meta)) {
          issue(`membershipProgress.${id}`, 'Expected an existing membership and progress record.');
          continue;
        }
        for (const name of ['lectures', 'quizzes', 'exams']) {
          if (meta[name] !== undefined && (!Array.isArray(meta[name]) || meta[name].length !== 2 || !meta[name].every(number))) {
            issue(`membershipProgress.${id}.${name}`, 'Expected a pair of finite numbers.');
          }
        }
      }
    }
  }
  if (store.membershipActivity !== undefined) {
    if (!Array.isArray(store.membershipActivity)) issue('membershipActivity', 'Expected an array.');
    else {
      let memberships = [];
      try { memberships = getMemberships(store); } catch { /* already reported */ }
      const membershipIds = new Set(memberships.map((m) => m.id));
      const activityIds = new Set();
      store.membershipActivity.forEach((a, i) => {
        if (!object(a) || !string(a.id) || !a.id.trim() || activityIds.has(a.id) || !membershipIds.has(a.membershipId) || !string(a.action) || !string(a.timestamp)) issue(`membershipActivity[${i}]`, 'Expected a unique activity ID and valid membership reference, action and timestamp.');
        if (a?.id) activityIds.add(a.id);
      });
    }
  }
  if (issues.length) throw new ChapterDataError('INVALID_STORE', `Chapter data needs review (${issues[0].path}: ${issues[0].message})`, { issues });
}
