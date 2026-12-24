// ============================================================
// POINTS SERVICE
// GET /api/points/{user_id}/total  -> TotalPointsOut
// GET /api/points/{user_id}/history -> PointEntryOut[]
// ============================================================

import { getPointHistoryRequest, getPointsTotalRequest } from './pointsApi';

export function mapPointEntryFromApi(entry) {
  if (!entry) return null;
  return {
    id: entry.id,
    userId: entry.user_id,
    sourceType: entry.source_type,
    sourceId: entry.source_id,
    points: entry.points,
    reason: entry.reason || '',
    createdAt: entry.created_at || '',
  };
}

export async function fetchBackendUserPoints(backendUserId) {
  const [total, history] = await Promise.all([
    getPointsTotalRequest(backendUserId),
    getPointHistoryRequest(backendUserId),
  ]);
  return {
    total: Number(total?.total_points) || 0,
    history: Array.isArray(history) ? history.map(mapPointEntryFromApi) : [],
  };
}

export function formatPointDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
