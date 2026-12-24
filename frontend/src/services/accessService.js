// ============================================================
// ACCESS PERMISSIONS SERVICE
// Maps AccessPermissionOut { id, section_name, committee_id,
// can_edit, granted_by, updated_at }.
// ============================================================

import { listAccessPermissionsRequest, setAccessPermissionRequest } from './accessApi';

function unwrapItems(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

export function mapAccessPermissionFromApi(entry) {
  if (!entry) return null;
  return {
    id: entry.id,
    sectionName: entry.section_name || '',
    committeeId: entry.committee_id,
    canEdit: Boolean(entry.can_edit),
    grantedBy: entry.granted_by,
    updatedAt: entry.updated_at || '',
  };
}

export async function listAccessPermissions() {
  return unwrapItems(await listAccessPermissionsRequest()).map(mapAccessPermissionFromApi);
}

export async function setAccessPermission(payload) {
  return mapAccessPermissionFromApi(await setAccessPermissionRequest(payload));
}
