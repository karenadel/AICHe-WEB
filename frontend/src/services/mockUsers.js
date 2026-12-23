// ============================================================
// MOCK DEMO ACCOUNTS
// Password for all accounts: Demo@123
// ============================================================

export const DEMO_PASSWORD = 'Demo@123';

export const MOCK_USERS = [
  // Students
  {
    id: 'stu1',
    email: 'student@demo.aiche',
    username: 'sarah.ahmed',
    name: 'Sarah Ahmed',
    role: 'student',
    navRole: 'student',
    committee: null,
    homeRoute: '/student',
    photo:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=240&q=85',
    permissions: {},
  },
  {
    id: 'stu2',
    email: 'student2@demo.aiche',
    username: 'youssef.tarek',
    name: 'Youssef Tarek',
    role: 'student',
    navRole: 'student',
    committee: null,
    homeRoute: '/student',
    photo:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=85',
    permissions: {},
  },

  // Members
  {
    id: 'm_mkt',
    memberId: 'M00101',
    email: 'member.marketing@demo.aiche',
    username: 'sara',
    name: 'Sara Ali',
    role: 'member',
    navRole: 'member',
    committee: 'Marketing',
    homeRoute: '/member',
    phone: '+20 111 234 5601',
    university: 'Cairo University',
    major: 'Chemical Engineering',
    joinDate: 'Sep 2025',
    photo:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=320&q=85',
    permissions: {},
  },
  {
    id: 'm_oc',
    memberId: 'M00102',
    email: 'member.oc@demo.aiche',
    username: 'omar',
    name: 'Omar Hassan',
    role: 'member',
    navRole: 'member',
    committee: 'OC',
    homeRoute: '/member',
    phone: '+20 111 234 5602',
    university: 'Cairo University',
    major: 'Chemical Engineering',
    joinDate: 'Sep 2025',
    photo:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=320&q=85',
    permissions: {},
  },
  {
    id: 'm_tech',
    memberId: 'M00103',
    email: 'member.technical@demo.aiche',
    username: 'ahmed',
    name: 'Ahmed Hassan',
    role: 'member',
    navRole: 'member',
    committee: 'Technical',
    homeRoute: '/member',
    phone: '+20 111 234 5603',
    university: 'Cairo University',
    major: 'Chemical Engineering',
    joinDate: 'Sep 2025',
    photo:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=320&q=85',
    permissions: {},
  },
  {
    id: 'm_web',
    memberId: 'M00104',
    email: 'member.web@demo.aiche',
    username: 'laila',
    name: 'Laila Khaled',
    role: 'member',
    navRole: 'member',
    committee: 'Web Development',
    homeRoute: '/member',
    phone: '+20 111 234 5604',
    university: 'Cairo University',
    major: 'Chemical Engineering',
    joinDate: 'Sep 2025',
    photo:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=320&q=85',
    permissions: {},
  },
  {
    id: 'm_pr',
    memberId: 'M00123',
    email: 'member.pr@demo.aiche',
    username: 'ereny',
    name: 'Ereny Emad',
    role: 'member',
    navRole: 'member',
    committee: 'PR',
    homeRoute: '/member',
    phone: '+20 111 234 5678',
    university: 'Cairo University',
    major: 'Chemical Engineering',
    joinDate: 'Sep 2025',
    photo:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=320&q=85',
    permissions: {},
  },
  {
    id: 'm_qc',
    memberId: 'M00106',
    email: 'member.qc@demo.aiche',
    username: 'mariam',
    name: 'Mariam Adel',
    role: 'member',
    navRole: 'member',
    committee: 'QC',
    homeRoute: '/member',
    phone: '+20 111 234 5606',
    university: 'Cairo University',
    major: 'Chemical Engineering',
    joinDate: 'Sep 2025',
    photo:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=320&q=85',
    permissions: {},
  },

  // Committee Admins
  ...[
    { id: 'adm_mkt', email: 'marketing@demo.aiche', name: 'Marketing Admin', committee: 'Marketing' },
    { id: 'adm_oc', email: 'oc@demo.aiche', name: 'OC Admin', committee: 'OC' },
    { id: 'adm_tech', email: 'technical@demo.aiche', name: 'Technical Admin', committee: 'Technical' },
    { id: 'adm_web', email: 'web@demo.aiche', name: 'Web Dev Admin', committee: 'Web Development' },
    { id: 'adm_pr', email: 'pr@demo.aiche', name: 'PR Admin', committee: 'PR' },
    { id: 'adm_qc', email: 'qc@demo.aiche', name: 'QC Admin', committee: 'QC' },
  ].map((adm) => ({
    ...adm,
    username: adm.email.split('@')[0],
    role: 'committee_admin',
    navRole: 'admin',
    homeRoute: '/admin/dashboard',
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
      add_session: adm.committee !== 'QC',
      edit_session: adm.committee !== 'QC',
      delete_session: false,
      add_task: adm.committee !== 'QC',
      edit_task: adm.committee !== 'QC',
      delete_task: false,
      view_database: true,
      edit_database: false,
      view_users: false,
      view_student_progress: true,
      view_member_progress: true,
      view_attendance: true,
      edit_attendance: adm.committee === 'QC',
      view_points: true,
      edit_points: adm.committee === 'QC',
      view_feedback: false,
      view_access_control: false,
    },
  })),

  // Leadership
  {
    id: 'lead_pres',
    email: 'president@demo.aiche',
    username: 'president',
    name: 'Chapter President',
    role: 'president',
    navRole: 'admin',
    committee: null,
    homeRoute: '/admin/dashboard',
    permissions: {},
  },
  {
    id: 'lead_vp',
    email: 'vp@demo.aiche',
    username: 'vp',
    name: 'Vice President',
    role: 'vp',
    navRole: 'admin',
    committee: null,
    homeRoute: '/admin/dashboard',
    permissions: {},
  },
  {
    id: 'lead_sec',
    email: 'secretary@demo.aiche',
    username: 'secretary',
    name: 'Chapter Secretary',
    role: 'secretary',
    navRole: 'admin',
    committee: null,
    homeRoute: '/admin/dashboard',
    permissions: {},
  },
];

export function authenticateUser(identifier, password) {
  const normalized = String(identifier || '').trim().toLowerCase();
  if (!normalized || password !== DEMO_PASSWORD) {
    return null;
  }
  return (
    MOCK_USERS.find(
      (u) =>
        u.email.toLowerCase() === normalized ||
        u.username.toLowerCase() === normalized,
    ) || null
  );
}
