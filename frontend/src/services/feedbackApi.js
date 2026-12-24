// ============================================================
// FEEDBACK API
// Contracts from /openapi.json (tag: Feedback):
// - POST   /api/feedback/                      (auth)
// - GET    /api/feedback/?target_type=&target_id= (public)
// - GET    /api/feedback/reported              (auth; President/VP/Secretary)
// - POST   /api/feedback/{feedback_id}/report  (auth; flag)
// - DELETE /api/feedback/{feedback_id}         (auth; President/VP/Secretary)
// ============================================================

import { apiDelete, apiGet, apiPost } from './apiClient';

const base = '/api/feedback';

export function listFeedbackRequest({ targetType, targetId } = {}) {
  const params = new URLSearchParams();
  if (targetType) params.set('target_type', targetType);
  if (targetId !== undefined && targetId !== null && targetId !== '') {
    params.set('target_id', String(targetId));
  }
  const query = params.toString();
  return apiGet(`${base}/${query ? `?${query}` : ''}`, { auth: false });
}

export function createFeedbackRequest(payload) {
  return apiPost(`${base}/`, payload);
}

export function listReportedFeedbackRequest() {
  return apiGet(`${base}/reported`);
}

export function reportFeedbackRequest(feedbackId) {
  return apiPost(`${base}/${encodeURIComponent(feedbackId)}/report`);
}

export function deleteFeedbackRequest(feedbackId) {
  return apiDelete(`${base}/${encodeURIComponent(feedbackId)}`);
}
