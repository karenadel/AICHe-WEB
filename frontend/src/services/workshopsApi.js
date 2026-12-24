// ============================================================
// WORKSHOPS API
// Contracts from /openapi.json (tag: Workshops).
// Note: updating workshop sessions is not documented; callers
// preserve that feature locally.
// ============================================================

import { apiDelete, apiGet, apiPost, apiPut } from './apiClient';

const base = '/api/workshops';

export function listWorkshopsRequest() {
  return apiGet(`${base}/`);
}

export function createWorkshopRequest(payload) {
  return apiPost(`${base}/`, payload);
}

export function getWorkshopRequest(workshopId) {
  return apiGet(`${base}/${encodeURIComponent(workshopId)}`);
}

export function updateWorkshopRequest(workshopId, payload) {
  return apiPut(`${base}/${encodeURIComponent(workshopId)}`, payload);
}

export function deleteWorkshopRequest(workshopId) {
  return apiDelete(`${base}/${encodeURIComponent(workshopId)}`);
}

export function listWorkshopSessionsRequest(workshopId) {
  return apiGet(`${base}/${encodeURIComponent(workshopId)}/sessions`);
}

export function addWorkshopSessionRequest(workshopId, payload) {
  return apiPost(`${base}/${encodeURIComponent(workshopId)}/sessions`, payload);
}

export function deleteWorkshopSessionRequest(workshopId, sessionId) {
  return apiDelete(
    `${base}/${encodeURIComponent(workshopId)}/sessions/${encodeURIComponent(sessionId)}`,
  );
}
