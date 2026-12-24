// ============================================================
// POINTS & REPORTS API
// Contracts from /openapi.json (tags: Points, Reports).
// ============================================================

import { apiGet, apiPost } from './apiClient';

export function getPointsTotalRequest(userId) {
  return apiGet(`/api/points/${encodeURIComponent(userId)}/total`);
}

export function getPointHistoryRequest(userId) {
  return apiGet(`/api/points/${encodeURIComponent(userId)}/history`);
}

export function listMemberReportsRequest(memberId) {
  return apiGet(`/api/reports/members/${encodeURIComponent(memberId)}`);
}

export function createMonthlyReportRequest(memberId, payload) {
  return apiPost(`/api/reports/members/${encodeURIComponent(memberId)}/monthly-report`, payload);
}
