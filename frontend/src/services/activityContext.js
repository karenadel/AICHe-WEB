import { COMMITTEES, getMemberships } from './membershipRecords';

export const awardKey = (kind, activityId, memberId) => JSON.stringify([kind, activityId, memberId]);
const fields = { session: 'sessions', task: 'tasks', event: 'events' };
const committeeIdForName = (name) => COMMITTEES.find((c) => c.name === name)?.id;

export function activityCommitteeIds(activity) {
  const organizerId = activity.organizerCommitteeId || committeeIdForName(activity.owner);
  const audienceIds = activity.targetCommitteeIds ?? (activity.targetCommittees || []).map(committeeIdForName);
  return { organizerId, audienceIds };
}

export function activityCommitteeMetadata(owner, targets) {
  const organizerCommitteeId = committeeIdForName(owner);
  const targetCommitteeIds = targets.map(committeeIdForName);
  if (!organizerCommitteeId || targetCommitteeIds.some((id) => !id)) throw new Error('Choose recognized committees before saving.');
  return { organizerCommitteeId, targetCommitteeIds };
}

export function activityFor(store, kind, id) {
  const items = store[fields[kind]];
  return Array.isArray(items) ? items.find((item) => item?.id === id) : undefined;
}

export function committeeCanAttend(activity, committeeId) {
  const committee = COMMITTEES.find((c) => c.id === committeeId);
  if (!activity || !committee) return false;
  if (activity.visibility === 'public') return true;
  const { organizerId, audienceIds } = activityCommitteeIds(activity);
  // Events have no committee audience in the legacy schema.
  if (!activity.visibility && !activity.owner && !audienceIds.length) return true;
  return audienceIds.length ? audienceIds.includes(committeeId) : organizerId === committeeId;
}

function dateValue(value) {
  if (!value) return null;
  const n = Date.parse(value);
  return Number.isFinite(n) ? n : null;
}

export function membershipCoversDate(membership, date) {
  const day = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date);
  const normalize = (value) => day && typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) ? value.slice(0, 10) : value;
  const at = dateValue(date);
  const start = dateValue(normalize(membership.joinedAt));
  const end = dateValue(normalize(membership.endedAt));
  return at !== null && start !== null && at >= start && (end === null || at <= end);
}

export function eligibleMemberships(store, kind, activityId, memberId, { historical = false } = {}) {
  const activity = activityFor(store, kind, activityId);
  return getMemberships(store).filter((m) =>
    m.memberId === memberId && (historical || m.status === 'Active') &&
    committeeCanAttend(activity, m.committeeId) &&
    // A new award must fall within the membership period. Unknown dates require review.
    membershipCoversDate(m, activity?.date));
}

// The score itself remains in sessionScores/taskStatuses/eventAttendance.
// This metadata identifies destinations, never a second points amount.
export function withAwardContext(store, kind, activityId, memberId, membershipIds) {
  const ids = [...new Set(membershipIds || [])];
  const eligible = new Set(eligibleMemberships(store, kind, activityId, memberId).map((m) => m.id));
  if (!ids.length || ids.some((id) => !eligible.has(id))) {
    throw new Error('Choose an eligible active membership for this activity and date.');
  }
  const key = awardKey(kind, activityId, memberId);
  const previous = store.awardContexts?.[key];
  if (previous && (previous.membershipIds.some((id) => !eligible.has(id)) ||
      previous.membershipIds.some((id) => !ids.includes(id)))) {
    throw new Error('Historical award destinations cannot be changed here.');
  }
  return { ...store, awardContexts: { ...(store.awardContexts || {}), [key]: {
    ...previous, kind, activityId, memberId, membershipIds: ids, source: 'explicit',
  } } };
}

export function resolveAwardContext(store, kind, activityId, memberId) {
  const explicit = store.awardContexts?.[awardKey(kind, activityId, memberId)];
  if (explicit) return { membershipIds: explicit.membershipIds, source: explicit.source || 'explicit' };
  const candidates = eligibleMemberships(store, kind, activityId, memberId, { historical: true });
  return candidates.length === 1
    ? { membershipIds: [candidates[0].id], source: 'legacy-inferred' }
    : { membershipIds: [], source: 'unassigned' };
}

// Freeze legacy resolution before membership changes. Ambiguous records get
// an unassigned marker without changing the score.
export function captureLegacyAwardContexts(store) {
  const contexts = { ...(store.awardContexts || {}) };
  for (const member of store.members || []) {
    for (const [kind, list, scores] of [
      ['session', store.sessions, store.sessionScores],
      ['task', store.tasks, store.taskStatuses],
      ['event', store.events, store.eventAttendance],
    ]) {
      for (const activity of list || []) {
        const key = awardKey(kind, activity.id, member.id);
        if (contexts[key] || !scores?.[`${activity.id}:${member.id}`]) continue;
        const resolved = resolveAwardContext(store, kind, activity.id, member.id);
        contexts[key] = {
          kind, activityId: activity.id, memberId: member.id, membershipIds: resolved.membershipIds, source: resolved.source,
        };
      }
    }
  }
  return { ...store, awardContexts: contexts };
}

export function writeAwardContext(store, kind, activityId, memberId, selected) {
  const eligible = eligibleMemberships(store, kind, activityId, memberId);
  const existing = store.awardContexts?.[awardKey(kind, activityId, memberId)];
  const resolved = resolveAwardContext(store, kind, activityId, memberId);
  const ids = selected?.length ? selected : existing?.membershipIds ||
    (resolved.membershipIds.length === 1 ? resolved.membershipIds : []);
  return withAwardContext(store, kind, activityId, memberId, ids);
}

export function activeCommitteeIds(store, memberId) {
  return getMemberships(store).filter((m) => m.memberId === memberId && m.status === 'Active').map((m) => m.committeeId);
}

export function activityVisibleToMember(store, activity, memberId) {
  if (activity.visibility === 'public') return true;
  return getMemberships(store).some((m) => m.memberId === memberId && m.status === 'Active' &&
    (committeeCanAttend(activity, m.committeeId) || activityCommitteeIds(activity).organizerId === m.committeeId));
}
