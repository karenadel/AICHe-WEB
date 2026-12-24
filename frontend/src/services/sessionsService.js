// ============================================================
// SESSIONS & TASKS SERVICE
// Migrated from js/pages/sessions/sessions.js
//
// Backend TODO: Replace demo items and members with API endpoints.
// ============================================================

export const COMMITTEES = ['Marketing', 'OC', 'Technical', 'Web Development', 'PR', 'QC'];

export const seedSessionItems = [
  {
    id: 1,
    type: 'session',
    title: 'Marketing Team Introduction',
    description: 'An introduction to the committee workflow and responsibilities.',
    date: '2026-10-22',
    material: '',
    owner: 'Marketing',
    visibility: 'specific',
    targetCommittees: ['Marketing'],
    status: 'Upcoming',
  },
  {
    id: 2,
    type: 'task',
    title: 'Create a Campaign Brief',
    description: 'Prepare a short brief for the upcoming campaign.',
    date: '2026-10-17',
    deadline: '2026-10-24',
    material: '',
    owner: 'Marketing',
    visibility: 'specific',
    targetCommittees: ['Marketing'],
    status: 'Open',
  },
  {
    id: 3,
    type: 'session',
    title: 'Communication Skills',
    description: 'A public session about collaboration and communication.',
    date: '2026-10-15',
    material: '',
    owner: 'OC',
    visibility: 'public',
    targetCommittees: [],
    status: 'Completed',
  },
  {
    id: 4,
    type: 'task',
    title: 'Research Content Ideas',
    description: 'Research content ideas for the next month.',
    date: '2026-10-16',
    deadline: '2026-10-21',
    material: '',
    owner: 'Technical',
    visibility: 'public',
    targetCommittees: [],
    status: 'Open',
  },
  {
    id: 5,
    type: 'session',
    title: 'Content Planning Workshop',
    description: 'Planning and reviewing the content calendar.',
    date: '2026-10-28',
    material: '',
    owner: 'Marketing',
    visibility: 'specific',
    targetCommittees: ['Marketing', 'PR'],
    status: 'Upcoming',
  },
  {
    id: 6,
    type: 'task',
    title: 'Landing Page Review',
    description: 'Review the draft landing page and submit feedback.',
    date: '2026-10-17',
    deadline: '2026-10-27',
    material: '',
    owner: 'Web Development',
    visibility: 'specific',
    targetCommittees: ['Web Development'],
    status: 'Open',
  },
];

export const seedSessionMembers = [
  {
    username: 'ahmed',
    name: 'Ahmed',
    committee: 'Marketing',
    attendance: 'on-time',
    tasks: 'on-time',
    engagement: 'active',
    bonus: 0,
    totalPoints: 12,
  },
  {
    username: 'sara',
    name: 'Sara',
    committee: 'Marketing',
    attendance: 'late-15',
    tasks: 'on-time',
    engagement: 'active',
    bonus: 1,
    totalPoints: 9,
  },
  {
    username: 'mariam',
    name: 'Mariam',
    committee: 'PR',
    attendance: 'absent-excused',
    tasks: 'late',
    engagement: 'not-engaged',
    bonus: 0,
    totalPoints: 6,
  },
  {
    username: 'omar',
    name: 'Omar',
    committee: 'OC',
    attendance: 'absent-unexcused',
    tasks: 'not-submitted',
    engagement: 'not-engaged',
    bonus: 0,
    totalPoints: 4,
  },
  {
    username: 'youssef',
    name: 'Youssef',
    committee: 'Technical',
    attendance: 'on-time',
    tasks: 'on-time',
    engagement: 'active',
    bonus: 0,
    totalPoints: 15,
  },
  {
    username: 'laila',
    name: 'Laila',
    committee: 'Web Development',
    attendance: 'late-over-15',
    tasks: 'late',
    engagement: 'active',
    bonus: 0,
    totalPoints: 7,
  },
];

export const ATTENDANCE_POINTS = {
  'on-time': 2,
  'late-15': 1,
  'late-over-15': 0,
  'absent-excused': 0,
  'absent-unexcused': -1,
};

export const TASK_POINTS = {
  'on-time': 2,
  late: 0,
  'not-submitted': -1,
};

export const ENGAGEMENT_POINTS = {
  active: 1,
  'not-engaged': 0,
};

export const STATUS_LABELS = {
  'on-time': 'On time',
  'late-15': 'Late (≤15 min)',
  'late-over-15': 'Late (>15 min)',
  'absent-excused': 'Absent with excuse',
  'absent-unexcused': 'Absent without excuse',
  late: 'After deadline',
  'not-submitted': 'Not submitted',
  active: 'Active / Engaged',
  'not-engaged': 'Not engaged',
};

export function pointsForMember(member) {
  return (
    (ATTENDANCE_POINTS[member.attendance] || 0) +
    (TASK_POINTS[member.tasks] || 0) +
    (ENGAGEMENT_POINTS[member.engagement] || 0) +
    Number(member.bonus || 0)
  );
}

// ============================================================
// BACKEND SESSIONS (verified against /openapi.json)
// GET/POST /api/sessions/, GET /api/sessions/{id},
// POST /api/sessions/{id}/scoring.
// Update/delete and linked tasks are not documented, so those
// fields are kept in a separate local overlay (LOCAL_KEYS.sessionExtras).
// ============================================================

import {
  createSessionRequest,
  getSessionRequest,
  listSessionsRequest,
  saveSessionScoringRequest,
} from './sessionsApi';
import { LOCAL_KEYS, readLocalMap, writeLocalMap } from './localData';

function statusLabelFromApi(status) {
  const normalized = String(status || 'scheduled').toLowerCase();
  if (normalized === 'completed') return 'Completed';
  if (normalized === 'in_progress' || normalized === 'in progress') return 'In Progress';
  if (normalized === 'cancelled' || normalized === 'canceled') return 'Cancelled';
  return 'Upcoming';
}

function statusPayloadFromLabel(label) {
  if (label === 'Completed') return 'completed';
  if (label === 'In Progress') return 'in_progress';
  return 'scheduled';
}

function formatTimeFromIso(raw) {
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function isoFromFormDate(date, time) {
  const timeMatch = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec((time || '').trim());
  let hours = 12;
  let minutes = 0;
  if (timeMatch) {
    hours = Number(timeMatch[1]);
    minutes = Number(timeMatch[2]);
    const suffix = (timeMatch[3] || '').toUpperCase();
    if (suffix === 'PM' && hours < 12) hours += 12;
    if (suffix === 'AM' && hours === 12) hours = 0;
  }
  const composed = `${date}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
  const parsed = new Date(composed);
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  const fallback = new Date(date);
  return Number.isNaN(fallback.getTime()) ? date : fallback.toISOString();
}

export function mapBackendSessionFromApi(session, extras = {}) {
  const rawDate = session.date || '';
  const merged = { ...extras };
  return {
    id: `api_${session.id}`,
    backendId: session.id,
    source: 'backend',
    type: 'session',
    title: merged.title ?? session.title,
    description: merged.description ?? session.description ?? '',
    date: merged.date ?? rawDate.slice(0, 10),
    rawDate,
    time: merged.time ?? formatTimeFromIso(rawDate),
    deadline: '',
    sessionId: '',
    material: merged.material ?? '',
    materialFileName: merged.materialFileName ?? '',
    owner: merged.owner || `Committee #${session.committee_id}`,
    visibility:
      (merged.visibility ?? session.visibility) === 'public' ? 'public' : 'specific',
    targetCommittees: Array.isArray(merged.targetCommittees) ? merged.targetCommittees : [],
    status: merged.status ?? statusLabelFromApi(session.status),
    committeeId: session.committee_id,
    createdBy: session.created_by,
    localOverlay: Object.keys(extras).length > 0,
  };
}

export async function listBackendSessions() {
  const data = await listSessionsRequest();
  const items = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
  const overlays = readLocalMap(LOCAL_KEYS.sessionExtras);
  return items.map((session) => mapBackendSessionFromApi(session, overlays[`api_${session.id}`] || {}));
}

export async function createBackendSession(form, owner) {
  const payload = {
    title: form.title.trim(),
    description: form.description.trim(),
    date: isoFromFormDate(form.date, form.time),
    visibility: form.visibility === 'public' ? 'public' : 'specific',
    status: statusPayloadFromLabel(form.status),
  };
  const created = await createSessionRequest(payload);
  const id = `api_${created.id}`;
  const extras = {
    time: form.time || '',
    material: form.material || '',
    materialFileName: form.materialFileName || '',
    owner: owner || `Committee #${created.committee_id}`,
    targetCommittees:
      form.visibility === 'public' ? [] : [...(form.targetCommittees || [])],
    status: form.status || 'Upcoming',
  };
  // Only store the unsupported fields locally; backend remains the source of truth.
  const overlays = readLocalMap(LOCAL_KEYS.sessionExtras);
  overlays[id] = extras;
  writeLocalMap(LOCAL_KEYS.sessionExtras, overlays);
  return mapBackendSessionFromApi(created, extras);
}

export function overlayBackendSession(session, form) {
  const overlays = readLocalMap(LOCAL_KEYS.sessionExtras);
  const extras = {
    title: form.title.trim(),
    description: form.description.trim(),
    date: form.date,
    time: form.type === 'session' ? form.time : '',
    material: form.material || '',
    materialFileName: form.materialFileName || '',
    owner: form.owner,
    targetCommittees:
      form.visibility === 'public' ? [] : [...(form.targetCommittees || [])],
    status: form.status || 'Upcoming',
    visibility: form.visibility,
  };
  overlays[session.id] = extras;
  if (!writeLocalMap(LOCAL_KEYS.sessionExtras, overlays)) {
    throw new Error('Could not save the local session overlay in browser storage.');
  }
  return mapBackendSessionFromApi(
    {
      id: session.backendId,
      committee_id: session.committeeId,
      title: session.title,
      description: session.description,
      date: session.rawDate,
      visibility: session.visibility,
      status: session.status,
      created_by: session.createdBy,
    },
    extras,
  );
}

export async function getBackendSessionDetail(backendId) {
  return getSessionRequest(backendId);
}

export async function saveBackendSessionScoring(backendId, payload) {
  return saveSessionScoringRequest(backendId, payload);
}
