import { useCallback, useEffect, useState } from 'react';
import { Page } from './kit';
import { useAuth } from '../../context/AuthContext';
import {
  createFeedback,
  flagFeedback,
  formatFeedbackDate,
  listFeedback,
  listReportedFeedback,
  removeFeedback,
} from '../../services/feedbackService';

const TARGET_TYPES = ['course', 'workshop', 'event', 'site_visit', 'session'];

export default function FeedbackPage() {
  const { currentUser, hasFullAccess } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reported, setReported] = useState([]);
  const [reportedLoading, setReportedLoading] = useState(false);
  const [reportedError, setReportedError] = useState('');
  const [form, setForm] = useState({ targetType: 'event', targetId: '', comment: '' });
  const [pending, setPending] = useState(false);
  const [actionStatus, setActionStatus] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const canFlag = ['committee_admin', 'president', 'vp', 'secretary'].includes(
    currentUser?.role,
  );
  const canModerate = hasFullAccess();

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      setItems(await listFeedback());
    } catch (error) {
      setLoadError(error?.message || 'Could not load feedback.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadReported = useCallback(async () => {
    if (!canModerate) return;
    setReportedLoading(true);
    setReportedError('');
    try {
      setReported(await listReportedFeedback());
    } catch (error) {
      setReportedError(error?.message || 'Could not load reported feedback.');
    } finally {
      setReportedLoading(false);
    }
  }, [canModerate]);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  useEffect(() => {
    loadReported();
  }, [loadReported]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (pending) return;
    setActionStatus(null);
    if (!currentUser) {
      setActionStatus({ type: 'error', message: 'Please log in to leave feedback.' });
      return;
    }
    const targetId = Number(form.targetId);
    if (!Number.isInteger(targetId) || targetId <= 0) {
      setActionStatus({ type: 'error', message: 'Target ID must be a positive integer.' });
      return;
    }
    if (!form.comment.trim()) {
      setActionStatus({ type: 'error', message: 'Please enter a comment.' });
      return;
    }
    setPending(true);
    try {
      const created = await createFeedback({
        target_type: form.targetType,
        target_id: targetId,
        comment: form.comment.trim(),
      });
      setItems((prev) => [created, ...prev]);
      setForm((prev) => ({ ...prev, targetId: '', comment: '' }));
      setActionStatus({ type: 'success', message: 'Feedback submitted.' });
    } catch (error) {
      setActionStatus({
        type: 'error',
        message: error?.message || 'Could not submit feedback.',
      });
    } finally {
      setPending(false);
    }
  };

  const handleFlag = async (id) => {
    if (busyId !== null) return;
    setActionStatus(null);
    setBusyId(id);
    try {
      await flagFeedback(id);
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isReported: true } : item)),
      );
      setActionStatus({
        type: 'info',
        message: 'Feedback flagged for President/VP review. It remains visible.',
      });
      if (canModerate) await loadReported();
    } catch (error) {
      setActionStatus({ type: 'error', message: error?.message || 'Could not flag feedback.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    if (busyId !== null) return;
    const confirmed = window.confirm(
      'Delete this comment? The backend removes the comment and the author account together. This cannot be undone.',
    );
    if (!confirmed) return;
    setActionStatus(null);
    setBusyId(id);
    try {
      await removeFeedback(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      setReported((prev) => prev.filter((item) => item.id !== id));
      setActionStatus({ type: 'success', message: 'Feedback deleted.' });
    } catch (error) {
      setActionStatus({ type: 'error', message: error?.message || 'Could not delete feedback.' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Page
      title="Feedback & Reviews"
      eyebrow="SHARE YOUR EXPERIENCE"
      description="Read community feedback, leave a review for a course, workshop, event, or session, and help moderators review flagged comments."
    >
      <section className="site-panel feedback-panel">
        <h2>Leave feedback</h2>
        {!currentUser && (
          <p className="api-status api-status--info">
            Log in to submit feedback. Reading feedback is public.
          </p>
        )}
        <form className="feedback-form" onSubmit={handleSubmit}>
          <label className="site-field">
            <span>Target type</span>
            <select
              value={form.targetType}
              onChange={(e) => setForm((prev) => ({ ...prev, targetType: e.target.value }))}
            >
              {TARGET_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </label>
          <label className="site-field">
            <span>Target ID</span>
            <input
              type="number"
              min="1"
              step="1"
              required
              placeholder="e.g. 12"
              value={form.targetId}
              onChange={(e) => setForm((prev) => ({ ...prev, targetId: e.target.value }))}
            />
          </label>
          <label className="site-field feedback-form__comment">
            <span>Comment</span>
            <textarea
              rows="3"
              required
              placeholder="What did you think?"
              value={form.comment}
              onChange={(e) => setForm((prev) => ({ ...prev, comment: e.target.value }))}
            />
          </label>
          <button
            className="site-btn site-btn--primary"
            type="submit"
            disabled={pending || !currentUser}
          >
            <i className="fa-solid fa-paper-plane"></i> {pending ? 'Sending…' : 'Submit feedback'}
          </button>
        </form>
        {actionStatus && (
          <p className={`api-status api-status--${actionStatus.type}`} role="status">
            {actionStatus.message}
          </p>
        )}
      </section>

      {canModerate && (
        <section className="site-panel feedback-panel">
          <h2>
            Reported feedback queue{' '}
            <span className="api-badge api-badge--backend">Backend</span>
          </h2>
          <p className="api-status api-status--info">
            Visible to President, VP, and Secretary. Deleting feedback also deletes the author
            account on the backend.
          </p>
          {reportedLoading && (
            <p className="api-status api-status--loading" role="status">
              Loading reported feedback…
            </p>
          )}
          {reportedError && (
            <p className="api-status api-status--error" role="alert">
              {reportedError}
            </p>
          )}
          {!reportedLoading && !reportedError && reported.length === 0 && (
            <p className="site-empty">No reported feedback awaiting review.</p>
          )}
          {reported.length > 0 && (
            <div className="feedback-list">
              {reported.map((item) => (
                <article className="site-card feedback-card" key={item.id}>
                  <div className="feedback-card__meta">
                    <span className="site-badge site-badge--event">
                      {item.targetType} #{item.targetId}
                    </span>
                    <span>Author user #{item.userId}</span>
                    <span>{formatFeedbackDate(item.createdAt)}</span>
                  </div>
                  <p>{item.comment}</p>
                  <div className="site-card__actions">
                    <button
                      type="button"
                      className="site-btn site-btn--secondary"
                      disabled={busyId !== null}
                      onClick={() => handleDelete(item.id)}
                    >
                      <i className="fa-solid fa-trash"></i> Delete feedback
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="site-panel feedback-panel">
        <h2>
          Community feedback{' '}
          <span className="api-badge api-badge--backend">Backend</span>
        </h2>
        {loading && (
          <p className="api-status api-status--loading" role="status">
            Loading feedback…
          </p>
        )}
        {loadError && (
          <p className="api-status api-status--error" role="alert">
            {loadError}
          </p>
        )}
        {!loading && !loadError && items.length === 0 && (
          <p className="site-empty">No feedback has been posted yet.</p>
        )}
        {items.length > 0 && (
          <div className="feedback-list">
            {items.map((item) => (
              <article className="site-card feedback-card" key={item.id}>
                <div className="feedback-card__meta">
                  <span className="site-badge site-badge--event">
                    {item.targetType} #{item.targetId}
                  </span>
                  <span>User #{item.userId}</span>
                  <span>{formatFeedbackDate(item.createdAt)}</span>
                  {item.isReported && (
                    <span className="api-badge api-badge--local">Flagged</span>
                  )}
                </div>
                <p>{item.comment}</p>
                {canFlag && !item.isReported && (
                  <div className="site-card__actions">
                    <button
                      type="button"
                      className="site-btn site-btn--secondary"
                      disabled={busyId !== null || item.userId === currentUser?.backendId}
                      onClick={() => handleFlag(item.id)}
                    >
                      <i className="fa-solid fa-flag"></i> Flag for review
                    </button>
                  </div>
                )}
                {canModerate && (
                  <div className="site-card__actions">
                    <button
                      type="button"
                      className="site-btn site-btn--secondary"
                      disabled={busyId !== null}
                      onClick={() => handleDelete(item.id)}
                    >
                      <i className="fa-solid fa-trash"></i> Delete feedback
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </Page>
  );
}
