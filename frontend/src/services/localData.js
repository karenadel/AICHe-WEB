// ============================================================
// LOCAL WORKSPACE OVERRIDES
// Small, explicit localStorage namespaces for frontend features
// that the backend does not support. Kept separate from the
// backend-managed data flow and never seeded with mock records.
// ============================================================

export const LOCAL_KEYS = {
  workshopSessionEdits: 'aiche.local.workshopSessionEdits.v1',
  sessionExtras: 'aiche.local.sessionExtras.v1',
};

export function readLocalMap(key) {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

export function writeLocalMap(key, value) {
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
