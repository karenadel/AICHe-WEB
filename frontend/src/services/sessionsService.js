// ============================================================
// SESSIONS & TASKS SERVICE
// Migrated from js/pages/sessions/sessions.js
//
// Backend TODO: Replace demo items and members with API endpoints.
// ============================================================

export const COMMITTEES = ['Marketing', 'OC', 'Technical', 'Web Development', 'PR', 'QC'];

export const seedSessionItems = [
  {
    id: 1,
    type: 'session',
    title: 'Marketing Team Introduction',
    description: 'An introduction to the committee workflow and responsibilities.',
    date: '2026-10-22',
    material: '',
    owner: 'Marketing',
    visibility: 'specific',
    targetCommittees: ['Marketing'],
    status: 'Upcoming',
  },
  {
    id: 2,
    type: 'task',
    title: 'Create a Campaign Brief',
    description: 'Prepare a short brief for the upcoming campaign.',
    date: '2026-10-17',
    deadline: '2026-10-24',
    material: '',
    owner: 'Marketing',
    visibility: 'specific',
    targetCommittees: ['Marketing'],
    status: 'Open',
  },
  {
    id: 3,
    type: 'session',
    title: 'Communication Skills',
    description: 'A public session about collaboration and communication.',
    date: '2026-10-15',
    material: '',
    owner: 'OC',
    visibility: 'public',
    targetCommittees: [],
    status: 'Completed',
  },
  {
    id: 4,
    type: 'task',
    title: 'Research Content Ideas',
    description: 'Research content ideas for the next month.',
    date: '2026-10-16',
    deadline: '2026-10-21',
    material: '',
    owner: 'Technical',
    visibility: 'public',
    targetCommittees: [],
    status: 'Open',
  },
  {
    id: 5,
    type: 'session',
    title: 'Content Planning Workshop',
    description: 'Planning and reviewing the content calendar.',
    date: '2026-10-28',
    material: '',
    owner: 'Marketing',
    visibility: 'specific',
    targetCommittees: ['Marketing', 'PR'],
    status: 'Upcoming',
  },
  {
    id: 6,
    type: 'task',
    title: 'Landing Page Review',
    description: 'Review the draft landing page and submit feedback.',
    date: '2026-10-17',
    deadline: '2026-10-27',
    material: '',
    owner: 'Web Development',
    visibility: 'specific',
    targetCommittees: ['Web Development'],
    status: 'Open',
  },
];

export const seedSessionMembers = [
  {
    username: 'ahmed',
    name: 'Ahmed',
    committee: 'Marketing',
    attendance: 'on-time',
    tasks: 'on-time',
    engagement: 'active',
    bonus: 0,
    totalPoints: 12,
  },
  {
    username: 'sara',
    name: 'Sara',
    committee: 'Marketing',
    attendance: 'late-15',
    tasks: 'on-time',
    engagement: 'active',
    bonus: 1,
    totalPoints: 9,
  },
  {
    username: 'mariam',
    name: 'Mariam',
    committee: 'PR',
    attendance: 'absent-excused',
    tasks: 'late',
    engagement: 'not-engaged',
    bonus: 0,
    totalPoints: 6,
  },
  {
    username: 'omar',
    name: 'Omar',
    committee: 'OC',
    attendance: 'absent-unexcused',
    tasks: 'not-submitted',
    engagement: 'not-engaged',
    bonus: 0,
    totalPoints: 4,
  },
  {
    username: 'youssef',
    name: 'Youssef',
    committee: 'Technical',
    attendance: 'on-time',
    tasks: 'on-time',
    engagement: 'active',
    bonus: 0,
    totalPoints: 15,
  },
  {
    username: 'laila',
    name: 'Laila',
    committee: 'Web Development',
    attendance: 'late-over-15',
    tasks: 'late',
    engagement: 'active',
    bonus: 0,
    totalPoints: 7,
  },
];

export const ATTENDANCE_POINTS = {
  'on-time': 2,
  'late-15': 1,
  'late-over-15': 0,
  'absent-excused': 0,
  'absent-unexcused': -1,
};

export const TASK_POINTS = {
  'on-time': 2,
  late: 0,
  'not-submitted': -1,
};

export const ENGAGEMENT_POINTS = {
  active: 1,
  'not-engaged': 0,
};

export const STATUS_LABELS = {
  'on-time': 'On time',
  'late-15': 'Late (≤15 min)',
  'late-over-15': 'Late (>15 min)',
  'absent-excused': 'Absent with excuse',
  'absent-unexcused': 'Absent without excuse',
  late: 'After deadline',
  'not-submitted': 'Not submitted',
  active: 'Active / Engaged',
  'not-engaged': 'Not engaged',
};

export function pointsForMember(member) {
  return (
    (ATTENDANCE_POINTS[member.attendance] || 0) +
    (TASK_POINTS[member.tasks] || 0) +
    (ENGAGEMENT_POINTS[member.engagement] || 0) +
    Number(member.bonus || 0)
  );
}
