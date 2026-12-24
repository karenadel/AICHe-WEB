// ============================================================
// UNIFIED CHAPTER STORE (localStorage: "aiche.chapterStore.v1")
// Single source of truth for Sessions, Tasks, Attendance,
// Points, Member Progress, Member Home, and Member Profile.
// ============================================================

import { MOCK_USERS } from './mockUsers.js';
import { CHAPTER_STORE_KEY, ChapterDataError, getChapterStorage, readChapterSnapshot, saveChapterSnapshot, backupChapterRaw } from './chapterStorage';
import { getMemberships } from './membershipRecords';
import { HISTORICAL_FIELDS } from './chapterValidation';
export { CHAPTER_STORE_KEY } from './chapterStorage';


export const COMMITTEES = [
  'Marketing',
  'OC',
  'Technical',
  'Web Development',
  'PR',
  'QC',
];

// Fixed point rules
export const MEETING_ATTENDANCE_POINTS = {
  '': 0,
  'on-time': 2,
  'late-15': 1,
  'late-over-15': 0,
  'absent-excused': 0,
  'absent-unexcused': -1,
};

export const TASK_STATUS_POINTS = {
  '': 0,
  'on-time': 2,
  late: 0,
  'not-submitted': -1,
};

export const ENGAGEMENT_STATUS_POINTS = {
  '': 0,
  active: 1,
  'not-engaged': 0,
};

export const EVENT_ATTENDANCE_POINTS = {
  '': 0,
  attended: 2,
  excused: 0,
  unexcused: -1,
};

export const STATUS_LABELS = {
  '': 'Not recorded',
  'on-time': 'On time',
  'late-15': 'Late (≤15 min)',
  'late-over-15': 'Late (>15 min)',
  'absent-excused': 'Excused absence',
  'absent-unexcused': 'Unexcused absence',
  late: 'Late',
  'not-submitted': 'Not submitted',
  active: 'Engaged',
  'not-engaged': 'Not engaged',
  attended: 'Attended',
  excused: 'Excused',
  unexcused: 'Unexcused',
};

export const SEED_MEMBERS = MOCK_USERS.filter((u) => u.role === 'member').map((u) => ({
  id: u.id,
  memberId: u.memberId,
  username: u.username,
  name: u.name,
  email: u.email,
  phone: u.phone,
  university: u.university,
  major: u.major,
  joinDate: u.joinDate,
  committee: u.committee,
  photo: u.photo,
}));

function buildDefaultStore() {
  return {
    members: SEED_MEMBERS,
    sessions: [
      {
        id: 'sess_pub_1',
        type: 'session',
        title: 'Communication & Collaboration Skills',
        description: 'A public chapter-wide session on teamwork and effective communication.',
        date: '2026-10-15',
        time: '02:00 PM',
        material: 'https://example.com/communication-slides',
        materialFileName: '',
        owner: 'OC',
        visibility: 'public',
        targetCommittees: [],
        status: 'Completed',
      },
      {
        id: 'sess_mkt_1',
        type: 'session',
        title: 'Marketing Team Introduction',
        description: 'Introduction to campaign workflows, branding, and content calendar.',
        date: '2026-10-18',
        time: '10:00 AM',
        material: '',
        materialFileName: 'Marketing_Onboarding.pdf',
        owner: 'Marketing',
        visibility: 'specific',
        targetCommittees: ['Marketing'],
        status: 'Completed',
      },
      {
        id: 'sess_oc_1',
        type: 'session',
        title: 'Event Logistics & Operations',
        description: 'Planning venue setup, schedules, and on-ground coordination.',
        date: '2026-10-19',
        time: '11:30 AM',
        material: '',
        materialFileName: '',
        owner: 'OC',
        visibility: 'specific',
        targetCommittees: ['OC'],
        status: 'Completed',
      },
      {
        id: 'sess_tech_1',
        type: 'session',
        title: 'Process Safety Basics',
        description: 'Hazard identification, HAZOP fundamentals, and chemical plant safety.',
        date: '2026-10-20',
        time: '10:00 AM',
        material: 'https://example.com/process-safety',
        materialFileName: '',
        owner: 'Technical',
        visibility: 'specific',
        targetCommittees: ['Technical'],
        status: 'Completed',
      },
      {
        id: 'sess_web_1',
        type: 'session',
        title: 'React & Vite Architecture',
        description: 'Component structure, routing, and state management for chapter portal.',
        date: '2026-10-21',
        time: '04:00 PM',
        material: '',
        materialFileName: 'React_Workshop.pdf',
        owner: 'Web Development',
        visibility: 'specific',
        targetCommittees: ['Web Development'],
        status: 'In Progress',
      },
      {
        id: 'sess_pr_1',
        type: 'session',
        title: 'External Relations & Partnerships',
        description: 'Outreach strategies, sponsorship decks, and speaker invitations.',
        date: '2026-10-22',
        time: '01:00 PM',
        material: '',
        materialFileName: '',
        owner: 'PR',
        visibility: 'specific',
        targetCommittees: ['PR'],
        status: 'Completed',
      },
      {
        id: 'sess_qc_1',
        type: 'session',
        title: 'Quality Assurance & Scoring Rubric',
        description: 'Standardizing member evaluation, attendance tracking, and monthly reports.',
        date: '2026-10-23',
        time: '03:00 PM',
        material: '',
        materialFileName: 'QC_Rubric.pdf',
        owner: 'QC',
        visibility: 'specific',
        targetCommittees: ['QC'],
        status: 'Completed',
      },
    ],
    tasks: [
      {
        id: 'task_mkt_1',
        type: 'task',
        title: 'Create a Campaign Brief',
        description: 'Prepare a short brief for the upcoming chapter recruitment campaign.',
        date: '2026-10-18',
        deadline: '2026-10-25',
        material: '',
        materialFileName: '',
        owner: 'Marketing',
        visibility: 'specific',
        targetCommittees: ['Marketing'],
        sessionId: 'sess_mkt_1',
        status: 'Open',
      },
      {
        id: 'task_oc_1',
        type: 'task',
        title: 'Venue Checklist Draft',
        description: 'Prepare the equipment and safety checklist for the Annual Forum.',
        date: '2026-10-19',
        deadline: '2026-10-26',
        material: '',
        materialFileName: '',
        owner: 'OC',
        visibility: 'specific',
        targetCommittees: ['OC'],
        sessionId: 'sess_oc_1',
        status: 'Open',
      },
      {
        id: 'task_tech_1',
        type: 'task',
        title: 'HAZOP Case Study',
        description: 'Analyze the distillation column case study and submit risk matrix.',
        date: '2026-10-20',
        deadline: '2026-10-27',
        material: '',
        materialFileName: '',
        owner: 'Technical',
        visibility: 'specific',
        targetCommittees: ['Technical'],
        sessionId: 'sess_tech_1',
        status: 'Open',
      },
      {
        id: 'task_web_1',
        type: 'task',
        title: 'Landing Page Review',
        description: 'Review the draft landing page and submit responsive fixes.',
        date: '2026-10-21',
        deadline: '2026-10-28',
        material: '',
        materialFileName: '',
        owner: 'Web Development',
        visibility: 'specific',
        targetCommittees: ['Web Development'],
        sessionId: 'sess_web_1',
        status: 'Open',
      },
      {
        id: 'task_pr_1',
        type: 'task',
        title: 'Sponsor Outreach List',
        description: 'Compile 10 target companies and draft initial outreach emails.',
        date: '2026-10-22',
        deadline: '2026-10-29',
        material: '',
        materialFileName: '',
        owner: 'PR',
        visibility: 'specific',
        targetCommittees: ['PR'],
        sessionId: 'sess_pr_1',
        status: 'Open',
      },
      {
        id: 'task_qc_1',
        type: 'task',
        title: 'October Audit Sheet',
        description: 'Verify attendance and task logs across all committees.',
        date: '2026-10-23',
        deadline: '2026-10-30',
        material: '',
        materialFileName: '',
        owner: 'QC',
        visibility: 'specific',
        targetCommittees: ['QC'],
        sessionId: 'sess_qc_1',
        status: 'Open',
      },
    ],
    events: [
      { id: 'ev_1', name: 'AIChE Annual Forum', date: '2026-10-20', location: 'AIChE HQ' },
      { id: 'ev_2', name: 'Tech Talk: Future of Chemical Engineering', date: '2026-10-22', location: 'Main Auditorium' },
      { id: 'ev_3', name: 'Petrochemicals Plant Tour', date: '2026-11-05', location: 'Alexandria' },
    ],
    // Keyed by `${sessionId}:${memberId}`
    sessionScores: {
      'sess_pub_1:m_pr': { attendance: 'on-time', engagement: 'active', bonus: 1, updatedAt: '2026-10-15' },
      'sess_pub_1:m_mkt': { attendance: 'late-15', engagement: 'active', bonus: 0, updatedAt: '2026-10-15' },
      'sess_pub_1:m_tech': { attendance: 'on-time', engagement: 'active', bonus: 0, updatedAt: '2026-10-15' },
      'sess_mkt_1:m_mkt': { attendance: 'on-time', engagement: 'active', bonus: 1, updatedAt: '2026-10-18' },
      'sess_oc_1:m_oc': { attendance: 'late-15', engagement: 'not-engaged', bonus: 0, updatedAt: '2026-10-19' },
      'sess_tech_1:m_tech': { attendance: 'on-time', engagement: 'active', bonus: 1, updatedAt: '2026-10-20' },
      'sess_web_1:m_web': { attendance: 'on-time', engagement: 'active', bonus: 0, updatedAt: '2026-10-21' },
      'sess_pr_1:m_pr': { attendance: 'on-time', engagement: 'active', bonus: 1, updatedAt: '2026-10-22' },
      'sess_qc_1:m_qc': { attendance: 'on-time', engagement: 'active', bonus: 0, updatedAt: '2026-10-23' },
    },
    // Keyed by `${taskId}:${memberId}`
    taskStatuses: {
      'task_mkt_1:m_mkt': { status: 'on-time', updatedAt: '2026-10-19' },
      'task_oc_1:m_oc': { status: 'late', updatedAt: '2026-10-20' },
      'task_tech_1:m_tech': { status: 'on-time', updatedAt: '2026-10-21' },
      'task_web_1:m_web': { status: 'on-time', updatedAt: '2026-10-22' },
      'task_pr_1:m_pr': { status: 'on-time', updatedAt: '2026-10-23' },
      'task_qc_1:m_qc': { status: 'on-time', updatedAt: '2026-10-24' },
    },
    // Keyed by `${eventId}:${memberId}`
    eventAttendance: {
      'ev_1:m_pr': { status: 'attended', updatedAt: '2026-10-20' },
      'ev_1:m_tech': { status: 'attended', updatedAt: '2026-10-20' },
      'ev_2:m_mkt': { status: 'attended', updatedAt: '2026-10-22' },
    },
    // Keyed by memberId
    monthlyReports: {
      m_pr: [
        { id: 'rep_1', month: 'October 2026', status: 'Completed', fileName: 'Ereny_Oct_2026_Report.pdf', uploadedBy: 'qc@demo.aiche', uploadedAt: '2026-10-25' },
        { id: 'rep_2', month: 'September 2026', status: 'Completed', fileName: 'Ereny_Sep_2026_Report.pdf', uploadedBy: 'qc@demo.aiche', uploadedAt: '2026-09-30' },
      ],
      m_mkt: [
        { id: 'rep_3', month: 'October 2026', status: 'Completed', fileName: 'Sara_Oct_2026_Report.pdf', uploadedBy: 'qc@demo.aiche', uploadedAt: '2026-10-25' },
      ],
    },
    progressMeta: {
      m_mkt: { lectures: [3, 4], quizzes: [2, 4], exams: [1, 2] },
      m_oc: { lectures: [2, 4], quizzes: [1, 4], exams: [1, 2] },
      m_tech: { lectures: [4, 4], quizzes: [3, 4], exams: [2, 2] },
      m_web: { lectures: [3, 4], quizzes: [2, 4], exams: [1, 2] },
      m_pr: { lectures: [3, 4], quizzes: [2, 4], exams: [1, 2] },
      m_qc: { lectures: [4, 4], quizzes: [3, 4], exams: [1, 2] },
    },
  };
}

export function readChapterStore() {
  return readChapterSnapshot(getChapterStorage(), buildDefaultStore);
}

export function persistChapterStore(store) {
  return saveChapterSnapshot(getChapterStorage(), store);
}

export function saveChapterStore(store) {
  try {
    persistChapterStore(store);
    return true;
  } catch (err) {
    if (typeof window !== 'undefined') window.alert(err.message || 'Chapter data could not be saved.');
    else console.error(err);
    return false;
  }
}

export function resetChapterStore() {
  try {
    const storage = getChapterStorage();
    const current = readChapterSnapshot(storage);
    if (current.memberships !== undefined || current.membershipActivity !== undefined || getMemberships(current).length) {
      throw new ChapterDataError('RESET_PROTECTED', 'Demo reset is unavailable when explicit or legacy membership history exists.');
    }
    if (HISTORICAL_FIELDS.some((field) => Object.keys(current[field] || {}).length) ||
        ['sessions', 'tasks', 'events'].some((field) => current[field].length)) {
      throw new ChapterDataError('RESET_PROTECTED', 'Demo reset is unavailable while chapter activity or reports exist.');
    }
    const seed = buildDefaultStore();
    if (current.members.length && JSON.stringify(current.members) !== JSON.stringify(seed.members)) {
      throw new Error('Demo reset is unavailable when member records differ from the demo seed.');
    }
    if (typeof window !== 'undefined' && !window.confirm('Reset chapter demo sessions, tasks, events, scores, attendance, reports and progress to the seed data? A backup will be retained.')) {
      return null;
    }
    // The snapshot raw value is checked again by saveChapterSnapshot before writing.
    let raw;
    try { raw = storage.getItem(CHAPTER_STORE_KEY); }
    catch (cause) { throw new ChapterDataError('STORAGE_READ_FAILED', 'Could not read storage before reset. Nothing was reset.', { cause }); }
    backupChapterRaw(storage, raw, 'aiche.chapterStore.beforeReset.v1');
    const fresh = { ...current, ...seed };
    saveChapterSnapshot(storage, fresh);
    return fresh;
  } catch (err) {
    if (typeof window !== 'undefined') window.alert(err.message || 'Chapter data could not be reset.');
    return null;
  }
}

export function getMemberScoreForSession(store, sessionId, memberId) {
  const rec = store.sessionScores?.[`${sessionId}:${memberId}`];
  return {
    attendance: rec?.attendance || '',
    engagement: rec?.engagement || '',
    bonus: Number(rec?.bonus || 0),
    updatedAt: rec?.updatedAt || '',
  };
}

export function getMemberTaskStatus(store, taskId, memberId) {
  const rec = store.taskStatuses?.[`${taskId}:${memberId}`];
  return {
    status: rec?.status || '',
    updatedAt: rec?.updatedAt || '',
  };
}

export function getSessionPointsForMember(store, session, memberId) {
  const sc = getMemberScoreForSession(store, session.id, memberId);
  const attPts = MEETING_ATTENDANCE_POINTS[sc.attendance] || 0;
  const engPts = ENGAGEMENT_STATUS_POINTS[sc.engagement] || 0;
  const linkedTasks = (store.tasks || []).filter((t) => t.sessionId === session.id);
  const taskPts = linkedTasks.reduce((sum, t) => {
    const ts = getMemberTaskStatus(store, t.id, memberId);
    return sum + (TASK_STATUS_POINTS[ts.status] || 0);
  }, 0);
  return attPts + engPts + taskPts + sc.bonus;
}

export function calculateMemberPoints(store, memberId) {
  let attendance = 0;
  let engagement = 0;
  let bonus = 0;
  let tasks = 0;
  let events = 0;

  (store.sessions || []).forEach((s) => {
    const sc = store.sessionScores?.[`${s.id}:${memberId}`];
    if (sc) {
      attendance += MEETING_ATTENDANCE_POINTS[sc.attendance] || 0;
      engagement += ENGAGEMENT_STATUS_POINTS[sc.engagement] || 0;
      bonus += Number(sc.bonus || 0);
    }
  });

  (store.tasks || []).forEach((t) => {
    const ts = store.taskStatuses?.[`${t.id}:${memberId}`];
    if (ts) {
      tasks += TASK_STATUS_POINTS[ts.status] || 0;
    }
  });

  (store.events || []).forEach((ev) => {
    const ea = store.eventAttendance?.[`${ev.id}:${memberId}`];
    if (ea) {
      events += EVENT_ATTENDANCE_POINTS[ea.status] || 0;
    }
  });

  return {
    attendance,
    tasks,
    events,
    engagement,
    bonus,
    total: attendance + tasks + events + engagement + bonus,
  };
}

export function getMemberPointHistory(store, memberId) {
  const entries = [];

  (store.sessions || []).forEach((s) => {
    const sc = store.sessionScores?.[`${s.id}:${memberId}`];
    if (!sc) return;
    const date = sc.updatedAt || s.date;
    if (sc.attendance) {
      const pts = MEETING_ATTENDANCE_POINTS[sc.attendance] || 0;
      entries.push({
        id: `att-${s.id}-${memberId}`,
        date,
        activity: 'Session Attendance',
        description: `${s.title} — ${STATUS_LABELS[sc.attendance]}`,
        reason: `${s.title} — ${STATUS_LABELS[sc.attendance]}`,
        points: pts,
        type: pts >= 0 ? 'Earned' : 'Deducted',
      });
    }
    if (sc.engagement) {
      const pts = ENGAGEMENT_STATUS_POINTS[sc.engagement] || 0;
      entries.push({
        id: `eng-${s.id}-${memberId}`,
        date,
        activity: 'Engagement',
        description: `${s.title} — ${STATUS_LABELS[sc.engagement]}`,
        reason: `${s.title} — ${STATUS_LABELS[sc.engagement]}`,
        points: pts,
        type: pts >= 0 ? 'Earned' : 'Deducted',
      });
    }
    if (Number(sc.bonus) > 0) {
      const pts = Number(sc.bonus);
      entries.push({
        id: `bon-${s.id}-${memberId}`,
        date,
        activity: 'Bonus',
        description: `${s.title} — Bonus awarded by QC/Leadership`,
        reason: `${s.title} — Bonus awarded`,
        points: pts,
        type: 'Earned',
      });
    }
  });

  (store.tasks || []).forEach((t) => {
    const ts = store.taskStatuses?.[`${t.id}:${memberId}`];
    if (!ts || !ts.status) return;
    const pts = TASK_STATUS_POINTS[ts.status] || 0;
    entries.push({
      id: `tsk-${t.id}-${memberId}`,
      date: ts.updatedAt || t.date,
      activity: 'Task',
      description: `${t.title} — ${STATUS_LABELS[ts.status]}`,
      reason: `${t.title} — ${STATUS_LABELS[ts.status]}`,
      points: pts,
      type: pts >= 0 ? 'Earned' : 'Deducted',
    });
  });

  (store.events || []).forEach((ev) => {
    const ea = store.eventAttendance?.[`${ev.id}:${memberId}`];
    if (!ea || !ea.status) return;
    const pts = EVENT_ATTENDANCE_POINTS[ea.status] || 0;
    entries.push({
      id: `evt-${ev.id}-${memberId}`,
      date: ea.updatedAt || ev.date,
      activity: 'Event',
      description: `${ev.name} — ${STATUS_LABELS[ea.status]}`,
      reason: `${ev.name} — ${STATUS_LABELS[ea.status]}`,
      points: pts,
      type: pts >= 0 ? 'Earned' : 'Deducted',
    });
  });

  return entries.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

export function getMemberProgressStats(store, member) {
  const relevantSessions = (store.sessions || []).filter(
    (s) =>
      s.visibility === 'public' ||
      s.owner === member.committee ||
      (s.targetCommittees || []).includes(member.committee),
  );
  const attendedSessions = relevantSessions.filter((s) => {
    const st = store.sessionScores?.[`${s.id}:${member.id}`]?.attendance;
    return st === 'on-time' || st === 'late-15' || st === 'late-over-15';
  }).length;

  const relevantTasks = (store.tasks || []).filter(
    (t) =>
      t.visibility === 'public' ||
      t.owner === member.committee ||
      (t.targetCommittees || []).includes(member.committee),
  );
  const completedTasks = relevantTasks.filter((t) => {
    const st = store.taskStatuses?.[`${t.id}:${member.id}`]?.status;
    return st === 'on-time' || st === 'late';
  }).length;

  const meta = store.progressMeta?.[member.id] || {
    lectures: [2, 4],
    quizzes: [2, 4],
    exams: [1, 2],
  };

  const pct = (done, total) => (total > 0 ? Math.round((done / total) * 100) : 0);

  return [
    {
      id: 1,
      label: 'Sessions',
      fraction: `${attendedSessions} / ${relevantSessions.length}`,
      progress: pct(attendedSessions, relevantSessions.length),
      colorClass: 'blue',
    },
    {
      id: 2,
      label: 'Lectures',
      fraction: `${meta.lectures[0]} / ${meta.lectures[1]}`,
      progress: pct(meta.lectures[0], meta.lectures[1]),
      colorClass: 'gold',
    },
    {
      id: 3,
      label: 'Tasks',
      fraction: `${completedTasks} / ${relevantTasks.length}`,
      progress: pct(completedTasks, relevantTasks.length),
      colorClass: 'green',
    },
    {
      id: 4,
      label: 'Quizzes',
      fraction: `${meta.quizzes[0]} / ${meta.quizzes[1]}`,
      progress: pct(meta.quizzes[0], meta.quizzes[1]),
      colorClass: 'purple',
    },
    {
      id: 5,
      label: 'Exams',
      fraction: `${meta.exams[0]} / ${meta.exams[1]}`,
      progress: pct(meta.exams[0], meta.exams[1]),
      colorClass: 'red',
    },
  ];
}
