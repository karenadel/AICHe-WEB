// ============================================================
// ACCESS PERMISSIONS API
// Contracts from /openapi.json (tag: Access):
// - GET  /api/access-permissions/ (auth)
// - POST /api/access-permissions/ (auth; President/VP/Secretary)
// Body: { section_name, committee_id, can_edit }
// ============================================================

import { apiGet, apiPost } from './apiClient';

const base = '/api/access-permissions';

export function listAccessPermissionsRequest() {
  return apiGet(`${base}/`);
}

export function setAccessPermissionRequest({ section_name, committee_id, can_edit }) {
  return apiPost(`${base}/`, {
    section_name,
    committee_id: Number(committee_id),
    can_edit: Boolean(can_edit),
  });
}
