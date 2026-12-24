// ============================================================
// COMMITTEE DATABASE API (flat rows)
// Contracts from /openapi.json (tag: Database):
// - GET    /api/committees/{committee_id}/database?skip&limit
// - POST   /api/committees/{committee_id}/database
// - PUT    /api/committees/{committee_id}/database/{row_id}
// - DELETE /api/committees/{committee_id}/database/{row_id}
// All require Bearer auth; committee_id/row_id are integers.
// ============================================================

import { apiDelete, apiGet, apiPost, apiPut } from './apiClient';

const base = (committeeId) => `/api/committees/${encodeURIComponent(committeeId)}/database`;

export function listCommitteeDatabaseRequest(committeeId, { skip = 0, limit = 50 } = {}) {
  const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
  return apiGet(`${base(committeeId)}?${params.toString()}`);
}

export function createDatabaseRowRequest(committeeId, payload) {
  return apiPost(`${base(committeeId)}`, payload);
}

export function updateDatabaseRowRequest(committeeId, rowId, payload) {
  return apiPut(`${base(committeeId)}/${encodeURIComponent(rowId)}`, payload);
}

export function deleteDatabaseRowRequest(committeeId, rowId) {
  return apiDelete(`${base(committeeId)}/${encodeURIComponent(rowId)}`);
}
