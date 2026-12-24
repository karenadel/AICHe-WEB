import {
  calculateMemberPoints,
  getMemberScoreForSession,
  readChapterStore,
} from './chapterStore.js';
import { getMemberships } from './membershipRecords';
import { activityVisibleToMember } from './activityContext';
import { memberPointScopes } from './membershipPoints';

const baseContinueLearning = [
  {
    id: 1,
    type: 'Course',
    tagClass: 'green',
    image:
      'https://images.unsplash.com/photo-1516937941344-00b4e0337589?auto=format&fit=crop&w=900&q=85',
    alt: 'Industrial process plant',
    title: 'Process Safety Foundations',
    description:
      'Learn the key principles of process safety and risk management in chemical industries.',
    progress: 42,
    buttonText: 'Continue Learning',
    buttonClass: 'primary',
    href: '#learning',
  },
  {
    id: 2,
    type: 'Course',
    tagClass: 'green',
    image:
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=85',
    alt: 'Laptop and notebook',
    title: 'Data Analysis with Python',
    description:
      'Build practical skills in data analysis using Python for real-world engineering problems.',
    progress: 28,
    buttonText: 'Continue Learning',
    buttonClass: 'outline',
    href: '#learning',
  },
  {
    id: 3,
    type: 'Workshop',
    tagClass: 'orange',
    image:
      'https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=85',
    alt: 'Students at a workshop',
    title: 'Career Fair',
    description: 'Meet top companies and explore internship and job opportunities.',
    dateText: 'May 14, 2026 · 09:00 AM',
    locationText: 'Campus Grounds',
    buttonText: 'View Details',
    buttonClass: 'outline',
    href: '#events',
  },
];

const baseEvents = [
  {
    id: 1,
    type: 'Site Visit',
    tagClass: 'green',
    image:
      'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=700&q=85',
    alt: 'University campus',
    title: 'Al-Azhar University Visit',
    date: 'Apr 20, 2026 · 09:00 AM',
    location: 'Cairo, Egypt',
  },
  {
    id: 2,
    type: 'Event',
    tagClass: 'orange',
    image:
      'https://images.unsplash.com/photo-1564981797816-1043664bf78d?auto=format&fit=crop&w=700&q=85',
    alt: 'University building',
    title: 'AIChE Annual Forum',
    date: 'May 5, 2026 · 10:00 AM',
    location: 'AIChE HQ',
  },
  {
    id: 3,
    type: 'Site Visit',
    tagClass: 'green',
    image:
      'https://images.unsplash.com/photo-1516937941344-00b4e0337589?auto=format&fit=crop&w=700&q=85',
    alt: 'Petrochemical plant',
    title: 'Petrochemicals Plant Tour',
    date: 'May 18, 2026 · 08:30 AM',
    location: 'Alexandria',
  },
];

export function getMemberHomeData(currentUser) {
  const store = readChapterStore();
  const member =
    (store.members || []).find(
      (m) => m.id === currentUser?.id || m.username === currentUser?.username,
    ) || store.members[0];

  const totalPoints = calculateMemberPoints(store, member.id).total;
  const memberships = getMemberships(store).filter((m) => m.memberId === member.id);
  const scopes = memberPointScopes(store, member.id);
  const firstName = (member.name || 'Member').split(' ')[0];

  const visibleSessions = (store.sessions || [])
    .filter((s) => activityVisibleToMember(store, s, member.id))
    .slice(0, 3)
    .map((s) => {
      const sc = getMemberScoreForSession(store, s.id, member.id);
      const statusLabel = s.status || 'Upcoming';
      const statusClass =
        statusLabel === 'In Progress' ? 'progress-status' : 'done';
      return {
        id: s.id,
        title: s.title,
        committee: `Organized by ${s.owner || 'Unknown committee'}${s.visibility === 'public' ? ' · Public' : ''}`,
        date: `${s.date} · ${s.time || '10:00 AM'}`,
        status: sc.attendance ? `${statusLabel} ✓` : statusLabel,
        statusClass,
      };
    });

  const committeeSummary = [...new Set(memberships.filter((m) => m.status === 'Active').map((m) => m.committee))]
    .map((comm, idx) => {
      const sessCount = (store.sessions || []).filter((s) => s.owner === comm).length;
      const taskCount = (store.tasks || []).filter((t) => t.owner === comm).length;
      return {
        id: idx + 1,
        name: `${comm} Committee`,
        sessions: `${sessCount}`,
        tasks: `${taskCount}`,
        members: String(getMemberships(store).filter((m) => m.committee === comm && m.status === 'Active').length),
      };
    });

  return {
    memberName: `${firstName}!`,
    heroStats: [
      { id: 1, value: '3', label: 'Enrolled Courses', roundClass: 'sage' },
      { id: 2, value: String((store.events || []).length), label: 'Upcoming Events', roundClass: 'peach' },
      { id: 3, value: String(memberships.filter((m) => m.status === 'Active').length), label: 'Committee(s)', roundClass: 'sage' },
      { id: 4, value: String(totalPoints), label: 'Chapter points', roundClass: 'peach' },
    ],
    learningOverview: {
      enrolledCourses: 3,
      completedCourses: 1,
      certificatesEarned: (store.monthlyReports?.[member.id] || []).length,
      overallProgress: 33,
    },
    continueLearningCards: baseContinueLearning,
    upcomingEvents: baseEvents,
    sessions: visibleSessions,
    committees: committeeSummary,
    totalPoints,
    membershipPoints: scopes.periods,
  };
}
