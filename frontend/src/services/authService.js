// ============================================================
// AUTH & PERMISSIONS SERVICE
// Migrated from js/global/admin-auth.js & js/global/navbar.js
// ============================================================

export const commonNavLinks = [
  { text: 'Home', to: '/guest' },
  { text: 'Workshops & Courses', to: '/workshops-courses' },
  { text: 'Events & Site Visits', to: '/events' },
];

export const navLinksByRole = {
  guest: [
    { text: 'Home', to: '/guest' },
    { text: 'Workshops & Courses', to: '/workshops-courses' },
    { text: 'Events & Site Visits', to: '/events' },
    { text: 'Feedback', to: '/feedback' },
    { text: 'About', to: '/about' },
    { text: 'Team', to: '/team' },
    { text: 'Contact Us', to: '/contact' },
  ],
  student: [
    { text: 'Home', to: '/student' },
    { text: 'Workshops & Courses', to: '/workshops-courses' },
    { text: 'Events & Site Visits', to: '/events' },
    { text: 'Feedback', to: '/feedback' },
    { text: 'About', to: '/about' },
    { text: 'Team', to: '/team' },
    { text: 'Contact Us', to: '/contact' },
  ],
  member: [
    { text: 'Home', to: '/member' },
    { text: 'Workshops & Courses', to: '/workshops-courses' },
    { text: 'Events & Site Visits', to: '/events' },
    { text: 'Feedback', to: '/feedback' },
    { text: 'Sessions', to: '/sessions' },
    { text: 'Database', to: '/database' },
    { text: 'About', to: '/about' },
    { text: 'Team', to: '/team' },
    { text: 'Contact Us', to: '/contact' },
  ],
  admin: [
    { text: 'Home', to: '/admin/dashboard' },
    { text: 'Workshops & Courses', to: '/admin/courses-workshops' },
    { text: 'Events & Site Visits', to: '/events' },
    { text: 'Feedback', to: '/admin/feedback' },
    { text: 'Sessions', to: '/admin/sessions' },
    { text: 'Database', to: '/database' },
    { text: 'About', to: '/about' },
    { text: 'Team', to: '/team' },
    { text: 'Contact Us', to: '/contact' },
  ],
};

export const userNavLinksByRole = {
  guest: [
    { text: 'Login', to: '/auth' },
    { text: 'Sign Up', to: '/auth?mode=signup' },
  ],
  student: [
    { text: 'Certificates', to: '/certificates' },
    { text: 'Profile', to: '/student/profile' },
    { text: 'Logout', to: '/guest', action: 'logout' },
  ],
  member: [
    { text: 'Certificates', to: '/certificates' },
    { text: 'Profile', to: '/member/profile' },
    { text: 'Logout', to: '/guest', action: 'logout' },
  ],
  admin: [
    { text: 'Certificates', to: '/certificates' },
    { text: 'Dashboard', to: '/admin/dashboard' },
    { text: 'Logout', to: '/guest', action: 'logout' },
  ],
};

export const managementConfig = [
  { key: 'view_courses', label: 'Courses', to: '/admin/courses-workshops' },
  { key: 'view_workshops', label: 'Workshops', to: '/admin/courses-workshops' },
  { keys: ['view_events', 'view_site_visits'], label: 'Events & Site Visits', to: '/events' },
  { key: 'view_sessions', label: 'Sessions', to: '/admin/sessions' },
  { key: 'view_database', label: 'Database', to: '/database' },
  { key: 'view_users', label: 'Users', to: '/admin/users' },
  { key: 'view_student_progress', label: 'Student Progress', to: '#' },
  { key: 'view_member_progress', label: 'Member Progress', to: '/admin/member-progress' },
  { key: 'view_attendance', label: 'Attendance', to: '/admin/attendance' },
  { key: 'view_points', label: 'Points', to: '/admin/points' },
  { key: 'view_feedback', label: 'Feedback Reports', to: '/admin/feedback' },
  { key: 'view_access_control', label: 'Access Control', to: '/admin/access' },
];

export const quickActionsConfig = [
  { key: 'add_course', label: 'Add Course', to: '/admin/courses-workshops' },
  { key: 'add_workshop', label: 'Add Workshop', to: '/admin/courses-workshops' },
  { key: 'add_event', label: 'Add Event', to: '/events' },
  { key: 'add_site_visit', label: 'Add Site Visit', to: '/events' },
  { key: 'add_session', label: 'Add Session', to: '/admin/sessions' },
  { key: 'add_task', label: 'Add Task', to: '/admin/sessions' },
];

export function hasFullAccess(user) {
  if (!user || !user.role) return false;
  return ['president', 'vp', 'secretary'].includes(user.role);
}

export function isQCUser(user) {
  return Boolean(user && user.role === 'committee_admin' && user.committee === 'QC');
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

export function getUserRole(user) {
  return user?.role || null;
}

export function getUserCommittee(user) {
  return user?.committee || null;
}

export function isCommitteeAdmin(user) {
  return user?.role === 'committee_admin';
}

export function isPresident(user) {
  return user?.role === 'president';
}

export function isVP(user) {
  return user?.role === 'vp';
}

export function isSecretary(user) {
  return user?.role === 'secretary';
}

// ============================================================
// BACKEND USER MAPPING
// Maps UserOut from GET /api/auth/me to the existing frontend
// user shape. Backend IDs are integers; `backendId` preserves
// the numeric ID for endpoints such as /api/points/{user_id}.
// ============================================================

const ADMIN_ROLE_SET = new Set(['committee_admin', 'president', 'vp', 'secretary']);

export function mapBackendUser(user) {
  if (!user) return null;
  const role = user.role || 'student';
  const navRole =
    role === 'student' ? 'student' : role === 'member' ? 'member' : ADMIN_ROLE_SET.has(role) ? 'admin' : 'guest';
  const homeRoute =
    navRole === 'admin' ? '/admin/dashboard' : navRole === 'member' ? '/member' : navRole === 'student' ? '/student' : '/guest';
  return {
    id: String(user.id),
    backendId: user.id,
    name: user.full_name || user.username || '',
    fullName: user.full_name || '',
    username: user.username || '',
    email: user.email || '',
    role,
    navRole,
    homeRoute,
    committee: user.committee ?? null,
    committeeId: user.committee_id ?? null,
    committee_id: user.committee_id ?? null,
    permissions: user.permissions && typeof user.permissions === 'object' ? user.permissions : {},
    photo: '/assets/images/logo.png',
    createdAt: user.created_at || null,
  };
}
