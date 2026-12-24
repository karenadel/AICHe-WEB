import { hasFullAccess, isCommitteeAdmin, isPresident, isSecretary, isVP } from './authService';
import { COMMITTEES, getMemberships } from './membershipRecords';
import { MOCK_USERS } from './mockUsers';

export const DATABASE_ALLOWED_ROLES = ['member', 'committee_admin', 'president', 'vp', 'secretary'];
export const TABLE_PERMISSION_KEYS = ['view', 'add', 'edit', 'delete', 'export'];

export class DatabasePermissionError extends Error {
  constructor(message = 'You do not have permission to perform this action.', details = {}) {
    super(message);
    this.name = 'DatabasePermissionError';
    this.code = 'FORBIDDEN';
    this.details = details;
  }
}

export function committeeById(committeeId) {
  return COMMITTEES.find((c) => c.id === committeeId) || null;
}

export function committeeByName(name) {
  return COMMITTEES.find((c) => c.name === name) || null;
}

export function resolveCommitteeId(committeeOrId) {
  if (!committeeOrId) return null;
  const byId = committeeById(committeeOrId);
  if (byId) return byId.id;
  const byName = committeeByName(committeeOrId);
  return byName ? byName.id : null;
}

export function canAccessDatabase(user) {
  return Boolean(user && DATABASE_ALLOWED_ROLES.includes(user.role));
}

export function canAccessGeneralCommitteeDatabase(user) {
  return Boolean(user && (isPresident(user) || isVP(user) || isSecretary(user)));
}

export function isCentralLeadership(user) {
  return canAccessGeneralCommitteeDatabase(user);
}

export function canAccessReportedAccounts(user) {
  return canAccessGeneralCommitteeDatabase(user);
}

export function canConfirmAccountDeletion(user) {
  return canAccessGeneralCommitteeDatabase(user);
}

export function canManageMemberships(user) {
  return Boolean(user && hasFullAccess(user));
}

export function isLeadershipOnStandardCommittee(user) {
  return Boolean(user && ['president', 'vp', 'secretary'].includes(user.role));
}

export function getUserActiveCommitteeIds(user, chapterStore) {
  if (!user) return [];
  const ids = new Set();
  if (isCommitteeAdmin(user) && user.committee) {
    const id = resolveCommitteeId(user.committee);
    if (id) ids.add(id);
  }
  if (chapterStore && user.id) {
    try {
      const memberships = getMemberships(chapterStore);
      memberships
        .filter((m) => m.memberId === user.id && m.status === 'Active')
        .forEach((m) => ids.add(m.committeeId));
    } catch {
      // Fallback to direct committee if chapterStore memberships are unavailable
      if (user.committee) {
        const id = resolveCommitteeId(user.committee);
        if (id) ids.add(id);
      }
    }
  } else if (user.committee) {
    const id = resolveCommitteeId(user.committee);
    if (id) ids.add(id);
  }
  return [...ids];
}

export function getAccessibleCommitteeIds(user, chapterStore) {
  if (!canAccessDatabase(user)) return [];
  if (canAccessGeneralCommitteeDatabase(user)) {
    return COMMITTEES.map((c) => c.id);
  }
  return getUserActiveCommitteeIds(user, chapterStore).filter((id) => id !== 'general');
}

export function canViewCommitteeWorkspace(user, committeeOrId, chapterStore) {
  const committeeId = resolveCommitteeId(committeeOrId);
  if (!committeeId || !canAccessDatabase(user)) return false;
  if (committeeId === 'general') {
    return canAccessGeneralCommitteeDatabase(user);
  }
  if (isLeadershipOnStandardCommittee(user)) return true;
  return getUserActiveCommitteeIds(user, chapterStore).includes(committeeId);
}

export function canManageCommitteeTables(user, committeeOrId) {
  const committeeId = resolveCommitteeId(committeeOrId);
  if (!committeeId || !canAccessDatabase(user)) return false;
  if (committeeId === 'general') {
    return canAccessGeneralCommitteeDatabase(user);
  }
  if (isLeadershipOnStandardCommittee(user)) return true;
  if (isCommitteeAdmin(user)) {
    return resolveCommitteeId(user.committee) === committeeId;
  }
  return false;
}

export function getMatchingActiveShares(user, table, chapterStore) {
  if (!canAccessDatabase(user) || !table || !Array.isArray(table.shares)) return [];
  const ownerId = table.committeeId || resolveCommitteeId(table.committee);
  if (ownerId === 'general' && !canAccessGeneralCommitteeDatabase(user)) return [];

  const activeCommittees = getUserActiveCommitteeIds(user, chapterStore);
  return table.shares.filter((share) => {
    if (!share || share.status !== 'active') return false;
    if (share.recipientType === 'user') {
      return share.recipientId === user.id;
    }
    if (share.recipientType === 'committee') {
      return activeCommittees.includes(share.recipientId);
    }
    return false;
  });
}

export function describeShareContext(share, user, chapterStore) {
  if (!share) return '';
  if (share.recipientType === 'user') {
    return `Direct user grant (${user?.name || user?.username || share.recipientId})`;
  }
  const committee = committeeById(share.recipientId);
  const label = committee?.name || share.recipientId;
  if (isCommitteeAdmin(user) && resolveCommitteeId(user.committee) === share.recipientId) {
    return `${label} (Committee Admin)`;
  }
  const memberships = chapterStore ? getMemberships(chapterStore) : [];
  const active = memberships.find(
    (m) => m.memberId === user?.id && m.committeeId === share.recipientId && m.status === 'Active',
  );
  return active ? `${label} (Active membership)` : label;
}

export function resolveTablePermissions(user, table, chapterStore) {
  const denied = {
    view: false,
    add: false,
    edit: false,
    delete: false,
    export: false,
    manageStructure: false,
    manageTable: false,
    manageSharing: false,
    accessSource: 'none',
    matchingShares: [],
  };

  if (!canAccessDatabase(user) || !table) return denied;
  const ownerId = table.committeeId || resolveCommitteeId(table.committee);
  if (!ownerId) return denied;

  if (ownerId === 'general' && !canAccessGeneralCommitteeDatabase(user)) {
    return denied;
  }

  if (canManageCommitteeTables(user, ownerId)) {
    return {
      view: true,
      add: true,
      edit: true,
      delete: true,
      export: true,
      manageStructure: true,
      manageTable: true,
      manageSharing: ownerId !== 'general',
      accessSource: isLeadershipOnStandardCommittee(user) ? 'leadership' : 'owner-admin',
      matchingShares: [],
    };
  }

  const matchingShares = getMatchingActiveShares(user, table, chapterStore);
  const isCommitteeMember =
    user.role === 'member' && getUserActiveCommitteeIds(user, chapterStore).includes(ownerId);

  if (!matchingShares.length && !isCommitteeMember) {
    return denied;
  }

  // Committee members receive read-only (view) access on their own committee tables;
  // all write/export capabilities come strictly from explicit active grants without inference.
  return {
    view: isCommitteeMember || matchingShares.some((s) => Boolean(s.permissions?.view)),
    add: matchingShares.some((s) => Boolean(s.permissions?.add)),
    edit: matchingShares.some((s) => Boolean(s.permissions?.edit)),
    delete: matchingShares.some((s) => Boolean(s.permissions?.delete)),
    export: matchingShares.some((s) => Boolean(s.permissions?.export)),
    manageStructure: false,
    manageTable: false,
    manageSharing: false,
    accessSource: matchingShares.length ? 'shared' : 'committee-member',
    matchingShares,
  };
}

export function assertTablePermission(user, table, permissionKey, chapterStore) {
  const perms = resolveTablePermissions(user, table, chapterStore);
  if (!perms[permissionKey]) {
    throw new DatabasePermissionError(
      `Permission denied: "${permissionKey}" is required for this table.`,
      { permission: permissionKey, tableId: table?.id || null },
    );
  }
  return perms;
}

export function getEligibleShareRecipients(table, users = MOCK_USERS) {
  const ownerId = table?.committeeId || resolveCommitteeId(table?.committee);
  if (ownerId === 'general') {
    return { committees: [], users: [] };
  }
  const committees = COMMITTEES.filter((c) => c.id !== 'general' && c.id !== ownerId);
  const eligibleUsers = (users || []).filter(
    (u) =>
      DATABASE_ALLOWED_ROLES.includes(u.role) &&
      !['president', 'vp', 'secretary'].includes(u.role),
  );
  return { committees, users: eligibleUsers };
}
