// ============================================================
// FEEDBACK SERVICE
// Maps FeedbackOut { id, user_id, target_type, target_id,
// comment, is_reported, is_deleted, created_at }.
// Permission checks remain server-side.
// ============================================================

import {
  createFeedbackRequest,
  deleteFeedbackRequest,
  listFeedbackRequest,
  listReportedFeedbackRequest,
  reportFeedbackRequest,
} from './feedbackApi';

export function mapFeedbackFromApi(entry) {
  if (!entry) return null;
  return {
    id: entry.id,
    userId: entry.user_id,
    targetType: entry.target_type || '',
    targetId: entry.target_id,
    comment: entry.comment || '',
    isReported: Boolean(entry.is_reported),
    isDeleted: Boolean(entry.is_deleted),
    createdAt: entry.created_at || '',
  };
}

function unwrapItems(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return [];
}

export async function listFeedback(filters) {
  return unwrapItems(await listFeedbackRequest(filters)).map(mapFeedbackFromApi);
}

export async function createFeedback({ target_type, target_id, comment }) {
  return mapFeedbackFromApi(
    await createFeedbackRequest({
      target_type,
      target_id: Number(target_id),
      comment,
    }),
  );
}

export async function listReportedFeedback() {
  return unwrapItems(await listReportedFeedbackRequest()).map(mapFeedbackFromApi);
}

export async function flagFeedback(feedbackId) {
  return reportFeedbackRequest(feedbackId);
}

export async function removeFeedback(feedbackId) {
  return deleteFeedbackRequest(feedbackId);
}

export function formatFeedbackDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
