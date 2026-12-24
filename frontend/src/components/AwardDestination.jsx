import { useState } from 'react';
import { awardKey, eligibleMemberships, resolveAwardContext } from '../services/activityContext';

export function useAwardSelections() {
  const [selections, setSelections] = useState({});
  return { selections, setSelections };
}

export function AwardDestination({ store, kind, activityId, memberId, selections, setSelections }) {
  if (!activityId) return null;
  const key = awardKey(kind, activityId, memberId);
  const eligible = eligibleMemberships(store, kind, activityId, memberId);
  const resolved = resolveAwardContext(store, kind, activityId, memberId);
  const selected = selections[key] || resolved.membershipIds.filter((id) => eligible.some((m) => m.id === id));
  if (!eligible.length) return <small>No eligible membership for this activity date.</small>;
  if (eligible.length === 1 && resolved.membershipIds.includes(eligible[0].id)) {
    return <small>Points destination · {eligible[0].committee}</small>;
  }
  return <fieldset style={{ border: 0, padding: 0, margin: '4px 0' }}>
    <legend>Points destination</legend>
    {eligible.map((m) => <label key={m.id} style={{ display: 'block' }}>
      <input type="checkbox" checked={selected.includes(m.id)}
        disabled={store.awardContexts?.[key]?.membershipIds.includes(m.id)}
        onChange={(e) => setSelections((prev) => ({ ...prev, [key]: e.target.checked
          ? [...selected, m.id] : selected.filter((id) => id !== m.id) }))} />
      {m.committee} · {m.joinedAt || 'Date unknown'}
    </label>)}
  </fieldset>;
}
