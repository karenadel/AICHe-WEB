// ============================================================
// MEMBER PROGRESS, ATTENDANCE & POINTS SERVICE
// Migrated from js/pages/admin/member-progress.js,
// js/pages/admin/attendance.js, and js/pages/admin/points.js
//
// Persistence: localStorage key "aiche.memberProgress.v1"
// Backend TODO: Replace with REST API endpoints for member
// progress, session attendance, and points records/rules.
// ============================================================

export const PROGRESS_STORAGE_KEY = 'aiche.memberProgress.v1';

export const PROGRESS_COMMITTEES = [
  'Technical',
  'Marketing',
  'OC',
  'QC',
  'PR',
  'Web Development',
];

export const POINT_CATEGORIES = ['Tasks', 'Attendance', 'Events', 'Engagement', 'Bonus'];

export const ATTENDANCE_STATUS_POINTS = {
  'Attended on time': 2,
  'Late (up to 15 min)': 1,
  'Late (over 15 min)': 0,
  'Absent with excuse': 0,
  'Absent without excuse': -1,
};

export const DEFAULT_PROGRESS_DATA = {
  members: [
    { id: 'm1', name: 'Ahmed Hassan', committee: 'Technical' },
    { id: 'm2', name: 'Sara Ali', committee: 'Marketing' },
    { id: 'm3', name: 'Omar Khaled', committee: 'Web Development' },
    { id: 'm4', name: 'Mariam Adel', committee: 'QC' },
  ],
  sessions: [
    { id: 's1', name: 'Technical Weekly — 12 Oct', committee: 'Technical' },
    { id: 's2', name: 'Marketing Planning — 15 Oct', committee: 'Marketing' },
    { id: 's3', name: 'Web Team Review — 19 Oct', committee: 'Web Development' },
  ],
  rules: { Tasks: 2, Attendance: 2, Events: 2, Engagement: 1, Bonus: 1 },
  records: [
    {
      memberId: 'm1',
      category: 'Tasks',
      points: 2,
      reason: 'Task submitted on time',
      date: '2026-10-12',
    },
    {
      memberId: 'm1',
      category: 'Engagement',
      points: 1,
      reason: 'Active and engaged',
      date: '2026-10-12',
    },
    {
      memberId: 'm2',
      category: 'Tasks',
      points: -1,
      reason: 'Task not submitted',
      date: '2026-10-15',
    },
    {
      memberId: 'm3',
      category: 'Bonus',
      points: 1,
      reason: 'Supported another committee',
      date: '2026-10-19',
    },
  ],
  attendance: {},
};

export function readProgressData() {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (error) {
    console.warn('Could not read progress data', error);
  }
  return JSON.parse(JSON.stringify(DEFAULT_PROGRESS_DATA));
}

export function saveProgressData(data) {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.warn('Could not save progress data', error);
  }
}

export function isMemberInScope(user, member) {
  if (!user) return true;
  if (['president', 'vp', 'secretary'].includes(user.role)) return true;
  if (user.role !== 'committee_admin' || !user.committee) return true;
  return user.committee === member.committee;
}

export function isCommitteeInScope(user, committee) {
  if (!user) return true;
  if (user.role !== 'committee_admin' || !user.committee) return true;
  return committee === user.committee;
}

export function getMemberTotalPoints(data, memberId) {
  return data.records
    .filter((record) => record.memberId === memberId)
    .reduce((sum, record) => sum + Number(record.points || 0), 0);
}

export function getScopedMembers(data, user, committeeFilter = 'all') {
  return data.members.filter(
    (member) =>
      isMemberInScope(user, member) &&
      (committeeFilter === 'all' || member.committee === committeeFilter),
  );
}
