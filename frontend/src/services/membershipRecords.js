export const COMMITTEES = [
  { id: 'web-development', name: 'Web Development' },
  { id: 'qc', name: 'QC' },
  { id: 'oc', name: 'OC' },
  { id: 'marketing', name: 'Marketing' },
  { id: 'pr', name: 'PR' },
  { id: 'technical', name: 'Technical' },
  { id: 'general', name: 'General Committee' },
];

function validDate(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  // Existing demo records use month/year, while new records use ISO timestamps.
  if (/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4}$/.test(value)) return true;
  if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?Z)?$/.test(value) || !Number.isFinite(Date.parse(value))) return false;
  return new Date(value).toISOString().slice(0, 10) === value.slice(0, 10);
}

export function validateMemberships(store) {
  if (store.memberships === undefined) return;
  if (!Array.isArray(store.memberships)) throw new Error('Membership data has an unsupported format.');
  const ids = new Set();
  const active = new Set();
  const members = new Set((store.members || []).map((m) => m?.id));
  for (const m of store.memberships) {
    if (!m || typeof m.id !== 'string' || !m.id.trim() || ids.has(m.id) ||
        typeof m.memberId !== 'string' || !members.has(m.memberId) ||
        !COMMITTEES.some((c) => c.id === m.committeeId && c.name === m.committee) ||
        !['Active', 'Ended'].includes(m.status) || typeof m.position !== 'string' || !m.position.trim() ||
        (m.joinedAt != null && !validDate(m.joinedAt)) ||
        (m.status === 'Active' && m.endedAt != null) ||
        (m.status === 'Ended' && (!validDate(m.endedAt) ||
          (m.joinedAt != null && Date.parse(m.endedAt) < Date.parse(m.joinedAt))))) {
      throw new Error('Membership records need review before they can be used.');
    }
    ids.add(m.id);
    if (m.status === 'Active') {
      const pair = JSON.stringify([m.memberId, m.committeeId]);
      if (active.has(pair)) throw new Error('Duplicate active memberships need review.');
      active.add(pair);
    }
  }
}

export function getMemberships(store) {
  validateMemberships(store);
  if (Array.isArray(store.memberships)) return store.memberships;
  const records = (store.members || []).flatMap((member) => {
    if (member?.committee == null || member.committee === '') return [];
    const committee = COMMITTEES.find((c) => c.name === member?.committee);
    if (!member?.id || !committee) throw new Error('A legacy membership needs review.');
    return {
      id: `legacy:${member.id}:${committee.id}`, memberId: member.id,
      committeeId: committee.id, committee: committee.name,
      position: member.position || 'Member', status: 'Active',
      joinedAt: member.joinDate || null, endedAt: null,
    };
  });
  validateMemberships({ ...store, memberships: records });
  return records;
}
