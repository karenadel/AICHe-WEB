// ============================================================
// SESSIONS API
// Contracts from /openapi.json (tag: Sessions).
// ============================================================

import { apiGet, apiPost } from './apiClient';

const base = '/api/sessions';

export function listSessionsRequest() {
  return apiGet(`${base}/`);
}

export function createSessionRequest(payload) {
  return apiPost(`${base}/`, payload);
}

export function getSessionRequest(sessionId) {
  return apiGet(`${base}/${encodeURIComponent(sessionId)}`);
}

export function saveSessionScoringRequest(sessionId, payload) {
  return apiPost(`${base}/${encodeURIComponent(sessionId)}/scoring`, payload);
}
