// ============================================================
// COURSES API
// Contracts from /openapi.json (tag: Courses).
// ============================================================

import { apiDelete, apiGet, apiPost, apiPut } from './apiClient';

const base = '/api/courses';

export function listCoursesRequest() {
  return apiGet(`${base}/`);
}

export function createCourseRequest(payload) {
  return apiPost(`${base}/`, payload);
}

export function getCourseRequest(courseId) {
  return apiGet(`${base}/${encodeURIComponent(courseId)}`);
}

export function updateCourseRequest(courseId, payload) {
  return apiPut(`${base}/${encodeURIComponent(courseId)}`, payload);
}

export function deleteCourseRequest(courseId) {
  return apiDelete(`${base}/${encodeURIComponent(courseId)}`);
}

export function listCoursePartsRequest(courseId) {
  return apiGet(`${base}/${encodeURIComponent(courseId)}/parts`);
}

export function addCoursePartRequest(courseId, payload) {
  return apiPost(`${base}/${encodeURIComponent(courseId)}/parts`, payload);
}

export function deleteCoursePartRequest(courseId, partId) {
  return apiDelete(
    `${base}/${encodeURIComponent(courseId)}/parts/${encodeURIComponent(partId)}`,
  );
}

export function completeCoursePartRequest(courseId, partId) {
  return apiPost(
    `${base}/${encodeURIComponent(courseId)}/parts/${encodeURIComponent(partId)}/complete`,
  );
}
