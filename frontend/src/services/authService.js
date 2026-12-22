// ============================================================
// AUTH & PERMISSIONS SERVICE
// Migrated from js/global/admin-auth.js & js/global/navbar.js
//
// IMPORTANT:
// Currently uses MOCK user objects for frontend testing.
//
// Backend TODO:
// Once authentication is connected, currentUser should come from
// the authenticated session / API response and contain:
// {
//   role: "president" | "vp" | "secretary" | "committee_admin",
//   committee: "Web Development" | "Marketing" | ... | null,
//   permissions: { ... }
// }
// Backend MUST independently enforce all permissions.
// ============================================================

export const MOCK_ADMIN_USER = {
  role: 'president',
  committee: null,
  permissions: {},
};

// Alternative mock user for testing Committee Admin permissions:
export const MOCK_COMMITTEE_ADMIN_USER = {
  role: 'committee_admin',
  committee: 'Web Development',
  permissions: {
    view_courses: true,
    add_course: false,
    edit_course: false,
    delete_course: false,
    view_workshops: true,
    add_workshop: false,
    edit_workshop: false,
    delete_workshop: false,
    add_workshop_session: false,
    edit_workshop_session: false,
    delete_workshop_session: false,
    view_events: false,
    add_event: false,
    edit_event: false,
    delete_event: false,
    view_site_visits: true,
    add_site_visit: false,
    edit_site_visit: false,
    delete_site_visit: false,
    view_sessions: true,
    add_session: true,
    edit_session: true,
    delete_session: true,
    add_task: true,
    edit_task: true,
    delete_task: true,
    view_database: true,
    edit_database: false,
    view_users: false,
    view_student_progress: true,
    view_member_progress: true,
    view_attendance: true,
    edit_attendance: true,
    view_points: true,
    edit_points: true,
    view_feedback: false,
    view_access_control: false,
  },
};

// Mock user from js/pages/sessions/sessions.js
export const MOCK_SESSIONS_USER = {
  role: 'Committee Admin',
  committee: 'Marketing',
};

// Mock navbar role from js/global/navbar.js
export const MOCK_NAVBAR_ROLE = 'admin';

export const commonNavLinks = [
  { text: 'Home', to: '/student' },
  { text: 'Workshops & Courses', to: '/admin/courses-workshops' },
  { text: 'Events & Site Visits', to: '#' },
];

export const navLinksByRole = {
  guest: [
    { text: 'Home', to: '/guest' },
    { text: 'Workshops & Courses', to: '#' },
    { text: 'Events & Site Visits', to: '#' },
    { text: 'About', to: '#' },
    { text: 'Team', to: '#' },
    { text: 'Contact Us', to: '#' },
  ],
  student: [
    { text: 'Home', to: '/student' },
    { text: 'Workshops & Courses', to: '#' },
    { text: 'Events & Site Visits', to: '#' },
    { text: 'About', to: '#' },
    { text: 'Team', to: '#' },
    { text: 'Contact Us', to: '#' },
  ],
  member: [
    { text: 'Home', to: '/member' },
    { text: 'Workshops & Courses', to: '#' },
    { text: 'Events & Site Visits', to: '#' },
    { text: 'Sessions', to: '/sessions' },
    { text: 'Database', to: '#' },
    { text: 'About', to: '#' },
    { text: 'Team', to: '#' },
    { text: 'Contact Us', to: '#' },
  ],
  admin: [
    ...commonNavLinks,
    { text: 'Sessions', to: '/admin/sessions' },
    { text: 'Database', to: '#' },
    { text: 'About', to: '#' },
    { text: 'Team', to: '#' },
    { text: 'Contact Us', to: '#' },
  ],
};

export const userNavLinksByRole = {
  guest: [
    { text: 'Login', to: '/auth' },
    { text: 'Sign Up', to: '/auth?mode=signup' },
  ],
  student: [
    { text: 'Profile', to: '/student/profile' },
    { text: 'Logout', to: '/auth' },
  ],
  member: [
    { text: 'Profile', to: '/member/profile' },
    { text: 'Logout', to: '/auth' },
  ],
  admin: [
    { text: 'Dashboard', to: '/admin/dashboard' },
    { text: 'Logout', to: '/auth' },
  ],
};

export const managementConfig = [
  { key: 'view_courses', label: 'Courses', to: '/admin/courses-workshops' },
  { key: 'view_workshops', label: 'Workshops', to: '/admin/courses-workshops' },
  { keys: ['view_events', 'view_site_visits'], label: 'Events & Site Visits', to: '#' },
  { key: 'view_sessions', label: 'Sessions', to: '/admin/sessions' },
  { key: 'view_database', label: 'Database', to: '#' },
  { key: 'view_users', label: 'Users', to: '#' },
  { key: 'view_student_progress', label: 'Student Progress', to: '#' },
  { key: 'view_member_progress', label: 'Member Progress', to: '/admin/member-progress' },
  { key: 'view_attendance', label: 'Attendance', to: '/admin/attendance' },
  { key: 'view_points', label: 'Points', to: '/admin/points' },
  { key: 'view_feedback', label: 'Feedback Reports', to: '#' },
  { key: 'view_access_control', label: 'Access Control', to: '#' },
];

export const quickActionsConfig = [
  { key: 'add_course', label: 'Add Course', to: '/admin/courses-workshops' },
  { key: 'add_workshop', label: 'Add Workshop', to: '/admin/courses-workshops' },
  { key: 'add_event', label: 'Add Event', to: '#' },
  { key: 'add_site_visit', label: 'Add Site Visit', to: '#' },
  { key: 'add_session', label: 'Add Session', to: '/admin/sessions' },
  { key: 'add_task', label: 'Add Task', to: '/admin/sessions' },
];

export function hasFullAccess(user) {
  if (!user || !user.role) return false;
  return ['president', 'vp', 'secretary'].includes(user.role);
}

export function can(user, permissionKey) {
  if (!user) return false;
  if (hasFullAccess(user)) return true;
  return Boolean(user.permissions && user.permissions[permissionKey]);
}

export function canAny(user, ...permissionKeys) {
  return permissionKeys.some((key) => can(user, key));
}

export function canAll(user, ...permissionKeys) {
  return permissionKeys.every((key) => can(user, key));
}

export function getUserRole(user = MOCK_ADMIN_USER) {
  return user?.role || null;
}

export function getUserCommittee(user = MOCK_ADMIN_USER) {
  return user?.committee || null;
}

export function isCommitteeAdmin(user = MOCK_ADMIN_USER) {
  return user?.role === 'committee_admin';
}

export function isPresident(user = MOCK_ADMIN_USER) {
  return user?.role === 'president';
}

export function isVP(user = MOCK_ADMIN_USER) {
  return user?.role === 'vp';
}

export function isSecretary(user = MOCK_ADMIN_USER) {
  return user?.role === 'secretary';
}
