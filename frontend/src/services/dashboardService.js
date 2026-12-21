// ============================================================
// ADMIN DASHBOARD SERVICE
// Migrated from js/pages/admin/dashboard.js
//
// TODO(Backend):
// Replace mockStats with GET /dashboard/stats
// Replace mockActivity with GET /dashboard/recent-activity
// ============================================================

export const mockStats = [
  {
    label: 'Total Students',
    value: 248,
    iconClass: 'stat-icon--students',
  },
  {
    label: 'Total Members',
    value: 96,
    iconClass: 'stat-icon--members',
  },
  {
    label: 'Total Courses',
    value: 18,
    iconClass: 'stat-icon--courses',
  },
  {
    label: 'Total Workshops',
    value: 12,
    iconClass: 'stat-icon--workshops',
  },
  {
    label: 'Total Events',
    value: 15,
    iconClass: 'stat-icon--events',
  },
  {
    label: 'Total Site Visits',
    value: 6,
    iconClass: 'stat-icon--sitevisits',
  },
];

export const mockActivity = [
  {
    type: 'student',
    message: 'New student enrolled — Ahmed Mohamed',
    created_at: '10 minutes ago',
  },
  {
    type: 'session',
    message: 'Web Development Committee added a new session',
    created_at: '35 minutes ago',
  },
  {
    type: 'event',
    message: 'Marketing Committee registered a new event',
    created_at: '1 hour ago',
  },
  {
    type: 'task',
    message: 'Technical Committee added a task',
    created_at: '2 hours ago',
  },
];

export function getDashboardStats() {
  return mockStats;
}

export function getRecentActivity() {
  return mockActivity;
}
