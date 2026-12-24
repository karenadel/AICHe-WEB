// ============================================================
// CERTIFICATES API
// Contracts from /openapi.json (tag: Certificates):
// - GET  /api/certificates/               -> { items: CertificateOut[] }
// - GET  /api/certificates/{certificate_id}
// - POST /api/certificates/generate       { source_type, source_id }
// - POST /api/certificates/manual         { username, title }
// ============================================================

import { apiGet, apiPost } from './apiClient';

const base = '/api/certificates';

export function listCertificatesRequest() {
  return apiGet(`${base}/`);
}

export function getCertificateRequest(certificateId) {
  return apiGet(`${base}/${encodeURIComponent(certificateId)}`);
}

export function generateCertificateRequest(payload) {
  return apiPost(`${base}/generate`, payload);
}

export function createManualCertificateRequest(payload) {
  return apiPost(`${base}/manual`, payload);
}
