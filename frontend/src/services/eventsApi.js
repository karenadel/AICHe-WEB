// ============================================================
// EVENTS API
// Contracts from /openapi.json (tag: Events).
// ============================================================

import { apiGet, apiPost } from './apiClient';

const base = '/api/events';

export function listEventsRequest() {
  return apiGet(`${base}/`);
}

export function createEventRequest(payload) {
  return apiPost(`${base}/`, payload);
}

export function registerForEventRequest(eventId) {
  return apiPost(`${base}/${encodeURIComponent(eventId)}/register`);
}

export function markEventAttendanceRequest(eventId, payload) {
  return apiPost(`${base}/${encodeURIComponent(eventId)}/attendance`, payload);
}
