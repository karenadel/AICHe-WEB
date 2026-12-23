import {
  calculateMemberPoints,
  getMemberPointHistory,
  getMemberProgressStats,
  readChapterStore,
  saveChapterStore,
} from './chapterStore.js';

export function getMemberProfileData(targetMemberId, currentUser) {
  const store = readChapterStore();
  const member =
    (targetMemberId &&
      (store.members || []).find(
        (m) => m.id === targetMemberId || m.username === targetMemberId,
      )) ||
    (store.members || []).find(
      (m) => m.id === currentUser?.id || m.username === currentUser?.username,
    ) ||
    store.members[0];

  const pointsSummary = calculateMemberPoints(store, member.id);
  const progressItems = getMemberProgressStats(store, member);
  const pointHistory = getMemberPointHistory(store, member.id).map((entry) => ({
    id: entry.id,
    date: entry.date,
    activity: entry.activity,
    description: entry.reason,
    points: `${entry.points > 0 ? '+' : ''}${entry.points}`,
    pointsClass: entry.points >= 0 ? 'earned-points' : 'deducted-points',
    type: entry.type,
    statusClass: entry.points >= 0 ? 'earned' : 'deducted',
  }));
  const monthlyReports = store.monthlyReports?.[member.id] || [];

  return {
    member,
    personal: {
      photo: member.photo,
      memberId: `Member ID: ${member.memberId}`,
      fullName: member.name,
      email: member.email,
      phone: member.phone,
      university: member.university,
      major: member.major,
      role: 'Member',
    },
    committee: {
      name: member.committee,
      position: 'Member',
      joinDate: member.joinDate,
    },
    points: {
      total: pointsSummary.total,
      note: 'Points are calculated automatically based on your activities, sessions, tasks, events, and bonus.',
    },
    progressItems,
    pointHistory,
    monthlyReports,
  };
}

export function addMemberMonthlyReport(memberId, { month, fileName, uploadedBy }) {
  const store = readChapterStore();
  const existing = store.monthlyReports?.[memberId] || [];
  const nextReport = {
    id: `rep_${Date.now()}`,
    month: month.trim(),
    status: 'Completed',
    fileName: fileName.trim(),
    uploadedBy: uploadedBy || 'qc@demo.aiche',
    uploadedAt: new Date().toISOString().slice(0, 10),
  };
  const nextStore = {
    ...store,
    monthlyReports: {
      ...(store.monthlyReports || {}),
      [memberId]: [nextReport, ...existing],
    },
  };
  saveChapterStore(nextStore);
  return nextStore;
}
