// ============================================================
// ADMIN DASHBOARD SERVICE
// Backend integration for GET /api/dashboard/stats and
// GET /api/dashboard/recent-activity.
//
// OpenAPI leaves both response schemas undocumented ({}). The keys
// below match the verified live response:
//   stats:    { students, members, courses, workshops, events, site_visits }
//   activity: [{ id, type, message, created_at }]
// ============================================================

import { getDashboardStatsRequest, getRecentActivityRequest } from './dashboardApi';

const STAT_DEFINITIONS = [
  { key: 'students', label: 'Total Students', iconClass: 'stat-icon--students' },
  { key: 'members', label: 'Total Members', iconClass: 'stat-icon--members' },
  { key: 'courses', label: 'Total Courses', iconClass: 'stat-icon--courses' },
  { key: 'workshops', label: 'Total Workshops', iconClass: 'stat-icon--workshops' },
  { key: 'events', label: 'Total Events', iconClass: 'stat-icon--events' },
  { key: 'site_visits', label: 'Total Site Visits', iconClass: 'stat-icon--sitevisits' },
];

export function mapStatsFromApi(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  return STAT_DEFINITIONS.filter((def) => data[def.key] !== undefined).map((def) => ({
    label: def.label,
    value: data[def.key],
    iconClass: def.iconClass,
  }));
}

export function formatActivityTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function mapActivityFromApi(data) {
  const list = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
  return list.map((item) => ({
    id: item.id,
    type: item.type || 'activity',
    message: item.message || '',
    created_at: formatActivityTime(item.created_at),
  }));
}

export async function fetchDashboardStats() {
  return mapStatsFromApi(await getDashboardStatsRequest());
}

export async function fetchRecentActivity() {
  return mapActivityFromApi(await getRecentActivityRequest());
}
