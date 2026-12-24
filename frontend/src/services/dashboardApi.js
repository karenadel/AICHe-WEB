// ============================================================
// DASHBOARD API
// GET /api/dashboard/stats and /api/dashboard/recent-activity.
// OpenAPI declares the response schema as {}; actual keys below
// were verified against the live backend (see tests/README notes).
// ============================================================

import { apiGet } from './apiClient';

export function getDashboardStatsRequest() {
  return apiGet('/api/dashboard/stats');
}

export function getRecentActivityRequest() {
  return apiGet('/api/dashboard/recent-activity');
}
