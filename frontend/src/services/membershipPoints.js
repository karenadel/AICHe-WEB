import {
  MEETING_ATTENDANCE_POINTS, ENGAGEMENT_STATUS_POINTS, TASK_STATUS_POINTS,
  EVENT_ATTENDANCE_POINTS, calculateMemberPoints, getMemberPointHistory,
} from './chapterStore';
import { getMemberships } from './membershipRecords';
import { committeeCanAttend, membershipCoversDate, resolveAwardContext } from './activityContext';

// Project existing scores once per source activity. No points amounts are persisted here.
export function memberActivities(store, memberId) {
  const result = [];
  const add = (kind, activity, record, points) => {
    if (!record) return;
    result.push({ kind, activityId: activity.id, title: activity.title || activity.name,
      organizer: activity.owner || '', points, record, ...resolveAwardContext(store, kind, activity.id, memberId) });
  };
  for (const s of store.sessions || []) {
    const r = store.sessionScores?.[`${s.id}:${memberId}`];
    add('session', s, r, (MEETING_ATTENDANCE_POINTS[r?.attendance] || 0) +
      (ENGAGEMENT_STATUS_POINTS[r?.engagement] || 0) + Number(r?.bonus || 0));
  }
  for (const t of store.tasks || []) {
    const r = store.taskStatuses?.[`${t.id}:${memberId}`];
    add('task', t, r, TASK_STATUS_POINTS[r?.status] || 0);
  }
  for (const e of store.events || []) {
    const r = store.eventAttendance?.[`${e.id}:${memberId}`];
    add('event', e, r, EVENT_ATTENDANCE_POINTS[r?.status] || 0);
  }
  return result;
}

export function membershipPointHistory(store, memberId, membershipId) {
  const entries = memberActivities(store, memberId).filter((a) => a.membershipIds.includes(membershipId));
  const ids = new Set(entries.flatMap((a) => (a.kind === 'session' ? ['att', 'eng', 'bon'] : a.kind === 'task' ? ['tsk'] : ['evt'])
    .map((prefix) => `${prefix}-${a.activityId}-${memberId}`)));
  return getMemberPointHistory(store, memberId).filter((entry) => ids.has(entry.id));
}

export function memberPointScopes(store, memberId) {
  const activities = memberActivities(store, memberId);
  const periods = getMemberships(store).filter((m) => m.memberId === memberId).map((membership) => {
    const entries = activities.filter((a) => a.membershipIds.includes(membership.id));
    return { membership, entries, total: entries.reduce((sum, a) => sum + a.points, 0) };
  });
  return { chapter: calculateMemberPoints(store, memberId), periods, activities,
    unassigned: activities.filter((a) => !a.membershipIds.length) };
}

// Chapter progress counts activity IDs once. Membership progress uses the period's
// audience and attributed records. Legacy academic totals have chapter scope only.
export function memberProgressScopes(store, memberId, membershipId = null) {
  const memberships = getMemberships(store).filter((m) => m.memberId === memberId);
  const periods = membershipId ? memberships.filter((m) => m.id === membershipId) : memberships;
  const activities = memberActivities(store, memberId);
  const relevant = (a, kind) => {
    const eligible = periods.some((m) => committeeCanAttend(a, m.committeeId) && membershipCoversDate(m, a.date));
    const recorded = activities.find((r) => r.kind === kind && r.activityId === a.id);
    return eligible || Boolean(recorded && (!membershipId || recorded.membershipIds.includes(membershipId)));
  };
  const completed = (a, kind) => {
    const record = activities.find((r) => r.kind === kind && r.activityId === a.id);
    if (membershipId && !record?.membershipIds.includes(membershipId)) return false;
    return kind === 'session'
      ? ['on-time', 'late-15', 'late-over-15'].includes(record?.record.attendance)
      : ['on-time', 'late'].includes(record?.record.status);
  };
  const metric = (label, items, kind) => {
    const shown = items.filter((a) => relevant(a, kind));
    const done = shown.filter((a) => completed(a, kind)).length;
    return { label, fraction: `${done} / ${shown.length}`, progress: shown.length ? Math.round(100 * done / shown.length) : 0 };
  };
  const result = [metric('Sessions', store.sessions || [], 'session'), metric('Tasks', store.tasks || [], 'task')];
  const meta = membershipId ? store.membershipProgress?.[membershipId] : store.progressMeta?.[memberId];
  for (const [label, key] of [['Lectures', 'lectures'], ['Quizzes', 'quizzes'], ['Exams', 'exams']]) {
    if (meta?.[key]) {
      const [done, total] = meta[key];
      result.push({ label, fraction: `${done} / ${total}`, progress: total ? Math.round(100 * done / total) : 0 });
    }
  }
  return result;
}
