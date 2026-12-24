// ============================================================
// WORKSHOPS SERVICE (backend-backed)
// Maps WorkshopOut / WorkshopSessionOut from /api/workshops to
// the existing frontend workshop view model.
// ============================================================

import {
  addWorkshopSessionRequest,
  createWorkshopRequest,
  deleteWorkshopRequest,
  deleteWorkshopSessionRequest,
  getWorkshopRequest,
  listWorkshopsRequest,
  updateWorkshopRequest,
} from './workshopsApi';

export const DEFAULT_WORKSHOP_IMAGE =
  'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1000&q=80';

export function mapSessionFromApi(session) {
  if (!session) return null;
  const raw = String(session.date || '');
  const datePart = raw.includes('T') ? raw.slice(0, 10) : raw;
  const timePart = raw.includes('T') ? raw.slice(11, 16) : '';
  return {
    id: session.id,
    workshopId: session.workshop_id,
    title: session.title,
    description: session.description || '',
    date: datePart,
    time: timePart,
    mode: session.mode || 'online',
    location: session.location_or_link || '',
    materials: session.materials_url || '',
    backendDate: raw,
  };
}

export function mapWorkshopFromApi(workshop) {
  if (!workshop) return null;
  const sessions = Array.isArray(workshop.sessions) ? workshop.sessions.map(mapSessionFromApi) : [];
  return {
    id: workshop.id,
    name: workshop.title,
    description: workshop.description || '',
    instructor: workshop.instructor || '',
    image: workshop.image_url || DEFAULT_WORKSHOP_IMAGE,
    imageUrl: workshop.image_url || '',
    sessions,
    sessionsCount:
      Number.isFinite(workshop.sessions_count) && workshop.sessions_count > 0
        ? workshop.sessions_count
        : sessions.length,
  };
}

export function workshopPayloadFromForm(form) {
  const image = (form.image || '').trim();
  return {
    title: form.name.trim(),
    description: form.description.trim(),
    instructor: form.instructor.trim(),
    image_url: image || null,
  };
}

export function sessionPayloadFromForm(form) {
  const date = form.date ? new Date(`${form.date}T${form.time || '00:00'}:00`) : null;
  return {
    title: form.title.trim(),
    description: form.description.trim() || null,
    date: date && !Number.isNaN(date.getTime()) ? date.toISOString() : form.date,
    mode: form.mode || 'online',
    location_or_link: form.location.trim(),
    materials_url: (form.materials || '').trim() || null,
  };
}

export async function listWorkshops() {
  const data = await listWorkshopsRequest();
  return Array.isArray(data) ? data.map(mapWorkshopFromApi) : [];
}

export async function createWorkshop(form) {
  return mapWorkshopFromApi(await createWorkshopRequest(workshopPayloadFromForm(form)));
}

export async function getWorkshopById(workshopId) {
  return mapWorkshopFromApi(await getWorkshopRequest(workshopId));
}

export async function updateWorkshop(workshopId, form) {
  return mapWorkshopFromApi(await updateWorkshopRequest(workshopId, workshopPayloadFromForm(form)));
}

export async function deleteWorkshop(workshopId) {
  return deleteWorkshopRequest(workshopId);
}

export async function addWorkshopSession(workshopId, form) {
  return mapSessionFromApi(
    await addWorkshopSessionRequest(workshopId, sessionPayloadFromForm(form)),
  );
}

export async function deleteWorkshopSession(workshopId, sessionId) {
  return deleteWorkshopSessionRequest(workshopId, sessionId);
}
