import { useCallback, useEffect, useState } from 'react';
import { Page } from './kit';
import { useAuth } from '../../context/AuthContext';
import {
  createManualCertificate,
  formatCertificateDate,
  generateCertificate,
  getCertificate,
  listCertificates,
} from '../../services/certificatesService';

const SOURCE_TYPES = ['course', 'workshop', 'event', 'session'];

export default function CertificatesPage() {
  const { currentUser, hasFullAccess } = useAuth();
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [generateForm, setGenerateForm] = useState({ sourceType: 'course', sourceId: '' });
  const [manualForm, setManualForm] = useState({ username: '', title: '' });
  const [generatePending, setGeneratePending] = useState(false);
  const [manualPending, setManualPending] = useState(false);
  const [status, setStatus] = useState(null);

  const canIssueManual =
    hasFullAccess() ||
    ['committee_admin', 'president', 'vp', 'secretary'].includes(currentUser?.role);

  const loadCertificates = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setCertificates(await listCertificates());
    } catch (error) {
      setLoadError(
        error?.status === 403
          ? 'Your account cannot view certificates.'
          : error?.message || 'Could not load certificates.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCertificates();
  }, [loadCertificates]);

  const openDetail = async (id) => {
    setDetailLoading(true);
    setDetailError('');
    try {
      setDetail(await getCertificate(id));
    } catch (error) {
      setDetail(null);
      setDetailError(error?.message || 'Could not load certificate details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleGenerate = async (event) => {
    event.preventDefault();
    if (generatePending) return;
    setStatus(null);
    const sourceId = Number(generateForm.sourceId);
    if (!Number.isInteger(sourceId) || sourceId <= 0) {
      setStatus({ type: 'error', message: 'Source ID must be a positive integer.' });
      return;
    }
    setGeneratePending(true);
    try {
      const created = await generateCertificate({
        source_type: generateForm.sourceType,
        source_id: sourceId,
      });
      setCertificates((prev) => [created, ...prev]);
      setGenerateForm((prev) => ({ ...prev, sourceId: '' }));
      setStatus({
        type: 'success',
        message: 'Certificate generated for a completed activity.',
      });
    } catch (error) {
      setStatus({
        type: 'error',
        message:
          error?.message ||
          'Could not generate the certificate. The user must first complete the activity.',
      });
    } finally {
      setGeneratePending(false);
    }
  };

  const handleManual = async (event) => {
    event.preventDefault();
    if (manualPending) return;
    setStatus(null);
    if (!manualForm.username.trim() || !manualForm.title.trim()) {
      setStatus({ type: 'error', message: 'Username and certificate title are required.' });
      return;
    }
    setManualPending(true);
    try {
      const created = await createManualCertificate({
        username: manualForm.username.trim(),
        title: manualForm.title.trim(),
      });
      setCertificates((prev) => [created, ...prev]);
      setManualForm({ username: '', title: '' });
      setStatus({ type: 'success', message: 'Manual certificate issued.' });
    } catch (error) {
      setStatus({ type: 'error', message: error?.message || 'Could not issue the manual certificate.' });
    } finally {
      setManualPending(false);
    }
  };

  return (
    <Page
      title="Certificates"
      eyebrow="ACHIEVEMENTS"
      description="View issued certificates, generate a certificate for a completed course, workshop, event, or session, and let committee heads issue manual certificates."
    >
      <section className="site-panel feedback-panel">
        <h2>
          My certificates{' '}
          <span className="api-badge api-badge--backend">Backend</span>
        </h2>
        {loading && (
          <p className="api-status api-status--loading" role="status">
            Loading certificates…
          </p>
        )}
        {loadError && (
          <p className="api-status api-status--error" role="alert">
            {loadError}
          </p>
        )}
        {!loading && !loadError && certificates.length === 0 && (
          <p className="site-empty">No certificates issued yet.</p>
        )}
        {certificates.length > 0 && (
          <div className="feedback-list">
            {certificates.map((cert) => (
              <article className="feedback-card" key={cert.id}>
                <div className="feedback-card__meta">
                  <span className="site-badge site-badge--event">{cert.type}</span>
                  <span>Source #{cert.sourceId}</span>
                  <span>Issued {formatCertificateDate(cert.issuedAt)}</span>
                </div>
                <div className="site-card__actions" style={{ marginTop: 0 }}>
                  <button
                    type="button"
                    className="site-btn site-btn--secondary"
                    onClick={() => openDetail(cert.id)}
                  >
                    <i className="fa-solid fa-circle-info"></i> View details
                  </button>
                  {cert.pdfUrl && (
                    <a
                      className="site-btn site-btn--primary"
                      href={cert.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <i className="fa-solid fa-download"></i> Download PDF
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {(detailLoading || detailError || detail) && (
          <div style={{ marginTop: 16 }}>
            {detailLoading && (
              <p className="api-status api-status--loading" role="status">
                Loading certificate details…
              </p>
            )}
            {detailError && (
              <p className="api-status api-status--error" role="alert">
                {detailError}
              </p>
            )}
            {detail && (
              <div className="api-status api-status--info">
                <strong>Certificate #{detail.id}</strong> · {detail.type} · user #{detail.userId} ·
                source #{detail.sourceId} · issued {formatCertificateDate(detail.issuedAt)}
                {detail.pdfUrl && (
                  <>
                    {' · '}
                    <a href={detail.pdfUrl} target="_blank" rel="noopener noreferrer">
                      Open PDF ↗
                    </a>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {status && (
        <p className={`api-status api-status--${status.type}`} role="status">
          {status.message}
        </p>
      )}

      <section className="site-panel feedback-panel">
        <h2>
          Generate certificate{' '}
          <span className="api-badge api-badge--backend">Backend</span>
        </h2>
        <p className="api-status api-status--info">
          The backend issues this certificate only when you have completed the selected activity.
        </p>
        <form className="feedback-form" onSubmit={handleGenerate}>
          <label className="site-field">
            <span>Source type</span>
            <select
              value={generateForm.sourceType}
              onChange={(e) => setGenerateForm((prev) => ({ ...prev, sourceType: e.target.value }))}
            >
              {SOURCE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label className="site-field">
            <span>Source ID</span>
            <input
              type="number"
              min="1"
              step="1"
              required
              placeholder="e.g. 5"
              value={generateForm.sourceId}
              onChange={(e) => setGenerateForm((prev) => ({ ...prev, sourceId: e.target.value }))}
            />
          </label>
          <button className="site-btn site-btn--primary" type="submit" disabled={generatePending}>
            <i className="fa-solid fa-award"></i> {generatePending ? 'Generating…' : 'Generate'}
          </button>
        </form>
      </section>

      {canIssueManual && (
        <section className="site-panel feedback-panel">
          <h2>
            Manual certificate{' '}
            <span className="api-badge api-badge--backend">Backend</span>
          </h2>
          <form className="feedback-form" onSubmit={handleManual}>
            <label className="site-field">
              <span>Username</span>
              <input
                type="text"
                required
                placeholder="Recipient username"
                value={manualForm.username}
                onChange={(e) => setManualForm((prev) => ({ ...prev, username: e.target.value }))}
              />
            </label>
            <label className="site-field">
              <span>Certificate title</span>
              <input
                type="text"
                required
                placeholder="e.g. Outstanding Volunteer"
                value={manualForm.title}
                onChange={(e) => setManualForm((prev) => ({ ...prev, title: e.target.value }))}
              />
            </label>
            <button className="site-btn site-btn--primary" type="submit" disabled={manualPending}>
              <i className="fa-solid fa-certificate"></i> {manualPending ? 'Issuing…' : 'Issue'}
            </button>
          </form>
        </section>
      )}
    </Page>
  );
}
