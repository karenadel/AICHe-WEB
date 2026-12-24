// ============================================================
// CERTIFICATES SERVICE
// Maps CertificateOut { id, user_id, type, source_id, pdf_url,
// issued_at }. The backend does not include a title/recipient name
// on CertificateOut, so the UI displays type/source/date only.
// ============================================================

import {
  createManualCertificateRequest,
  generateCertificateRequest,
  getCertificateRequest,
  listCertificatesRequest,
} from './certificatesApi';

export function mapCertificateFromApi(cert) {
  if (!cert) return null;
  return {
    id: cert.id,
    userId: cert.user_id,
    type: cert.type || '',
    sourceId: cert.source_id,
    pdfUrl: cert.pdf_url || '',
    issuedAt: cert.issued_at || '',
  };
}

export async function listCertificates() {
  const data = await listCertificatesRequest();
  const items = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [];
  return items.map(mapCertificateFromApi);
}

export async function getCertificate(certificateId) {
  return mapCertificateFromApi(await getCertificateRequest(certificateId));
}

export async function generateCertificate({ source_type, source_id }) {
  return mapCertificateFromApi(
    await generateCertificateRequest({ source_type, source_id: Number(source_id) }),
  );
}

export async function createManualCertificate({ username, title }) {
  return mapCertificateFromApi(await createManualCertificateRequest({ username, title }));
}

export function formatCertificateDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
