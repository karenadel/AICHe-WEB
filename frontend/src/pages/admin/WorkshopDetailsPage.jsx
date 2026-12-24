import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import Footer from '../../components/footer/Footer';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useModalEscape } from '../../hooks/useModalEscape';
import { usePermissionGuard } from '../../hooks/usePermissionGuard';
import {
  addWorkshopSession,
  deleteWorkshop,
  deleteWorkshopSession,
  getWorkshopById,
  updateWorkshop,
} from '../../services/workshopsService';
import { LOCAL_KEYS, readLocalMap, writeLocalMap } from '../../services/localData';
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/workshop-management-details.css';

function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatTime(timeString) {
  if (!timeString) return '—';
  const parts = timeString.split(':');
  if (parts.length < 2) return timeString;
  const hours = Number(parts[0]);
  const minutes = parts[1];
  if (Number.isNaN(hours)) return timeString;
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const displayHour = hours % 12 || 12;
  return `${displayHour}:${minutes} ${suffix}`;
}

export default function WorkshopDetailsPage() {
  useDocumentTitle('Workshop Management — AICHE Cairo');
  const { can } = useAuth();
  const allowed = usePermissionGuard('view_workshops');
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const workshopId = searchParams.get('id');
  const [workshop, setWorkshop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionStatus, setActionStatus] = useState(null);

  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [sessionForm, setSessionForm] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    mode: 'In-person',
    location: '',
    materials: '',
  });
  const sessionTitleRef = useRef(null);

  const [workshopModalOpen, setWorkshopModalOpen] = useState(false);
  const [workshopForm, setWorkshopForm] = useState({
    name: '',
    description: '',
    instructor: '',
    image: '',
  });
  const workshopNameRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    if (!workshopId) {
      setWorkshop(null);
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    setLoadError('');
    getWorkshopById(workshopId)
      .then((data) => {
        if (cancelled) return;
        const edits = readLocalMap(LOCAL_KEYS.workshopSessionEdits);
        const sessions = (data?.sessions || []).map((session) =>
          edits[session.id] ? { ...session, ...edits[session.id], localEdit: true } : session,
        );
        setWorkshop(data ? { ...data, sessions } : null);
      })
      .catch((error) => {
        if (cancelled) return;
        setWorkshop(null);
        setLoadError(error?.message || 'Could not load the workshop.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [workshopId]);

  useEffect(() => {
    if (sessionModalOpen || workshopModalOpen) {
      document.body.classList.add('modal-open');
    } else {
      document.body.classList.remove('modal-open');
    }
    return () => document.body.classList.remove('modal-open');
  }, [sessionModalOpen, workshopModalOpen]);

  const closeSessionModal = () => {
    setSessionModalOpen(false);
    setEditingSessionId(null);
    setSessionForm({
      title: '',
      description: '',
      date: '',
      time: '',
      mode: 'In-person',
      location: '',
      materials: '',
    });
  };

  const closeWorkshopModal = () => {
    setWorkshopModalOpen(false);
    setWorkshopForm({
      name: '',
      description: '',
      instructor: '',
      image: '',
    });
  };

  useModalEscape(sessionModalOpen, closeSessionModal);
  useModalEscape(workshopModalOpen, closeWorkshopModal);

  if (!allowed) return null;

  const openSessionModal = (session = null) => {
    setEditingSessionId(session ? session.id : null);
    setSessionForm({
      title: session?.title || '',
      description: session?.description || '',
      date: session?.date || '',
      time: session?.time || '',
      mode: session?.mode || 'In-person',
      location: session?.location || '',
      materials: session?.materials || '',
    });
    setSessionModalOpen(true);
    setTimeout(() => sessionTitleRef.current?.focus(), 0);
  };

  const handleSessionSubmit = async (event) => {
    event.preventDefault();
    if (!workshop) return;

    const sessionData = {
      title: sessionForm.title.trim(),
      description: sessionForm.description.trim(),
      date: sessionForm.date.trim(),
      time: sessionForm.time.trim(),
      mode: sessionForm.mode.trim(),
      location: sessionForm.location.trim(),
      materials: sessionForm.materials.trim(),
    };

    if (!sessionData.title) {
      alert('Please enter the session title.');
      return;
    }
    if (!sessionData.description) {
      alert('Please enter the session description.');
      return;
    }
    if (!sessionData.date) {
      alert('Please select the session date.');
      return;
    }
    if (!sessionData.time) {
      alert('Please select the session time.');
      return;
    }
    if (!sessionData.mode) {
      alert('Please select the session mode.');
      return;
    }
    if (!sessionData.location) {
      alert('Please enter the location or online link.');
      return;
    }

    if (editingSessionId !== null) {
      if (!can('edit_workshop_session')) {
        alert("You don't have permission to edit sessions.");
        return;
      }
      const exists = workshop.sessions.some(
        (item) => String(item.id) === String(editingSessionId),
      );
      if (!exists) {
        alert('Session not found.');
        return;
      }
      // The backend only documents add/delete for workshop sessions, so edits are
      // preserved in a dedicated local overlay and clearly marked in the UI.
      const edits = readLocalMap(LOCAL_KEYS.workshopSessionEdits);
      edits[editingSessionId] = sessionData;
      if (!writeLocalMap(LOCAL_KEYS.workshopSessionEdits, edits)) {
        alert('Could not save the local session edit in browser storage.');
        return;
      }
      setWorkshop((prev) => ({
        ...prev,
        sessions: prev.sessions.map((item) =>
          String(item.id) === String(editingSessionId)
            ? { ...item, ...sessionData, localEdit: true }
            : item,
        ),
      }));
      setActionStatus({
        type: 'info',
        message: 'Session edit saved locally. The backend does not support updating workshop sessions.',
      });
      closeSessionModal();
      return;
    }

    if (!can('add_workshop_session')) {
      alert("You don't have permission to add sessions.");
      return;
    }
    try {
      const created = await addWorkshopSession(workshop.id, sessionData);
      setWorkshop((prev) => ({
        ...prev,
        sessions: [...prev.sessions, created],
        sessionsCount: (prev.sessionsCount || prev.sessions.length) + 1,
      }));
      setActionStatus({ type: 'success', message: 'Session added to backend.' });
      closeSessionModal();
    } catch (error) {
      setActionStatus({ type: 'error', message: error?.message || 'Could not add the session.' });
    }
  };

  const handleEditSession = (session) => {
    if (!can('edit_workshop_session')) {
      alert("You don't have permission to edit sessions.");
      return;
    }
    openSessionModal(session);
  };

  const handleDeleteSession = async (session) => {
    if (!can('delete_workshop_session')) {
      alert("You don't have permission to delete sessions.");
      return;
    }
    if (!window.confirm(`Are you sure you want to delete "${session.title}"?`)) return;
    try {
      await deleteWorkshopSession(workshop.id, session.id);
      const edits = readLocalMap(LOCAL_KEYS.workshopSessionEdits);
      if (Object.prototype.hasOwnProperty.call(edits, session.id)) {
        delete edits[session.id];
        writeLocalMap(LOCAL_KEYS.workshopSessionEdits, edits);
      }
      setWorkshop((prev) => ({
        ...prev,
        sessions: prev.sessions.filter((item) => String(item.id) !== String(session.id)),
        sessionsCount: Math.max(0, (prev.sessionsCount ?? prev.sessions.length) - 1),
      }));
      setActionStatus({ type: 'success', message: 'Session deleted.' });
    } catch (error) {
      setActionStatus({ type: 'error', message: error?.message || 'Could not delete the session.' });
    }
  };

  const handleOpenEditWorkshop = () => {
    if (!workshop) return;
    if (!can('edit_workshop')) {
      alert("You don't have permission to edit this workshop.");
      return;
    }
    setWorkshopForm({
      name: workshop.name,
      description: workshop.description,
      instructor: workshop.instructor,
      image: workshop.imageUrl || '',
    });
    setWorkshopModalOpen(true);
    setTimeout(() => workshopNameRef.current?.focus(), 0);
  };

  const handleWorkshopSubmit = async (event) => {
    event.preventDefault();
    if (!workshop) return;
    if (!can('edit_workshop')) {
      alert("You don't have permission to edit this workshop.");
      return;
    }

    const name = workshopForm.name.trim();
    const description = workshopForm.description.trim();
    const instructor = workshopForm.instructor.trim();

    if (!name) {
      alert('Please enter the workshop title.');
      return;
    }
    if (!description) {
      alert('Please enter the workshop description.');
      return;
    }
    if (!instructor) {
      alert('Please enter the instructor or speaker.');
      return;
    }

    try {
      const saved = await updateWorkshop(workshop.id, workshopForm);
      setWorkshop((prev) => ({
        ...prev,
        ...saved,
        sessions: prev.sessions,
        sessionsCount: prev.sessionsCount,
      }));
      setActionStatus({ type: 'success', message: 'Workshop updated successfully.' });
      closeWorkshopModal();
    } catch (error) {
      setActionStatus({ type: 'error', message: error?.message || 'Could not update the workshop.' });
    }
  };

  const handleDeleteWorkshop = async () => {
    if (!workshop) return;
    if (!can('delete_workshop')) {
      alert("You don't have permission to delete this workshop.");
      return;
    }
    if (!window.confirm(`Are you sure you want to delete "${workshop.name}"?`)) return;
    try {
      await deleteWorkshop(workshop.id);
      navigate('/admin/courses-workshops');
    } catch (error) {
      setActionStatus({ type: 'error', message: error?.message || 'Could not delete the workshop.' });
    }
  };

  return (
    <div className="admin-layout-scope page-workshop-details">
      <Navbar />

      <main className="dashboard">
        <Link to="/admin/courses-workshops" className="back-link">
          ← Back to Workshops
        </Link>

        {loading ? (
          <p className="api-status api-status--loading" role="status">Loading workshop…</p>
        ) : loadError ? (
          <p className="api-status api-status--error" role="alert">{loadError}</p>
        ) : !workshop ? (
          <section className="dashboard__header">
            <span className="eyebrow"> Workshop Management </span>
            <div className="workshop-header">
              <div className="workshop-header__content">
                <h1 id="workshopTitle">Workshop not found</h1>
                <p id="workshopDescription">
                  The requested workshop could not be found.
                </p>
              </div>
            </div>
          </section>
        ) : (
          <>
            <section className="dashboard__header">
              <span className="eyebrow"> Workshop Management </span>

              <div className="workshop-header">
                <div className="workshop-header__content">
                  <h1 id="workshopTitle">{workshop.name}</h1>
                  <p id="workshopDescription">{workshop.description}</p>
                </div>

                <div className="workshop-header__actions">
                  {can('edit_workshop') && (
                    <button
                      type="button"
                      className="action-btn"
                      id="editWorkshopBtn"
                      onClick={handleOpenEditWorkshop}
                    >
                      Edit Workshop
                    </button>
                  )}

                  {can('delete_workshop') && (
                    <button
                      type="button"
                      className="action-btn action-btn--danger"
                      id="deleteWorkshopBtn"
                      onClick={handleDeleteWorkshop}
                    >
                      Delete Workshop
                    </button>
                  )}
                </div>
              </div>
            </section>

            {actionStatus && (
              <p className={`api-status api-status--${actionStatus.type}`} role="status">
                {actionStatus.message}
              </p>
            )}

            <section className="workshop-info panel">
              <h2>Workshop Info</h2>
              <div className="workshop-info__grid">
                <div className="info-item">
                  <span className="info-label"> Instructor / Speaker </span>
                  <p id="workshopInstructor">{workshop.instructor}</p>
                </div>
                <div className="info-item">
                  <span className="info-label"> Number of Sessions </span>
                  <p id="workshopSessionCount">{workshop.sessions.length}</p>
                </div>
              </div>
            </section>

            <section className="workshop-sessions panel">
              <div className="workshop-sessions__header">
                <div>
                  <span className="section-eyebrow"> Workshop Content </span>
                  <h2>Sessions</h2>
                </div>

                {can('add_workshop_session') && (
                  <button
                    type="button"
                    className="action-btn"
                    id="addSessionBtn"
                    onClick={() => {
                      if (!can('add_workshop_session')) {
                        alert("You don't have permission to add sessions.");
                        return;
                      }
                      openSessionModal();
                    }}
                  >
                    + Add Session
                  </button>
                )}
              </div>

              <ol className="sessions-list" id="sessionsList">
                {!workshop.sessions || workshop.sessions.length === 0 ? (
                  <li className="session-item session-item--empty">
                    <p>No sessions added yet.</p>
                  </li>
                ) : (
                  workshop.sessions.map((session) => (
                    <li
                      className="session-item"
                      key={session.id}
                      data-session-id={session.id}
                    >
                      <div className="session-item__content">
                        <p className="session-item__title">
                          {session.title}
                          {session.localEdit && (
                            <span className="api-badge api-badge--local">Local edit</span>
                          )}
                        </p>
                        <p className="session-item__description">{session.description}</p>
                        <p className="session-item__meta">
                          <span>{formatDate(session.date)}</span>
                          <span>{formatTime(session.time)}</span>
                          <span className="session-item__mode">{session.mode}</span>
                          <span>{session.location}</span>
                        </p>
                        {session.materials && (
                          <p className="session-item__materials">
                            Materials:{' '}
                            <a
                              href={session.materials}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              View Materials
                            </a>
                          </p>
                        )}
                      </div>

                      <div className="session-item__actions">
                        {can('edit_workshop_session') && (
                          <button
                            type="button"
                            className="session-action-btn"
                            onClick={() => handleEditSession(session)}
                          >
                            Edit
                          </button>
                        )}
                        {can('delete_workshop_session') && (
                          <button
                            type="button"
                            className="session-action-btn session-action-btn--delete"
                            onClick={() => handleDeleteSession(session)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </li>
                  ))
                )}
              </ol>
            </section>

            <section className="certificate-settings panel" id="certificateSection">
              <div className="certificate-settings__header">
                <div>
                  <span className="section-eyebrow"> Completion </span>
                  <h2>Certificate</h2>
                </div>
                <span className="status-badge status-badge--enabled" id="certificateStatus">
                  {workshop.certificateEnabled ? 'Enabled' : 'Not provided by backend'}
                </span>
              </div>

              <p>
                Attendance-based certificate. A student can receive the certificate
                after completing the required workshop attendance conditions.
              </p>

              <div className="certificate-settings__rule">
                <div className="certificate-rule">
                  <strong> Online </strong>
                  <span> Student completes the required session. </span>
                </div>
                <div className="certificate-rule">
                  <strong> Offline </strong>
                  <span> Admin marks the student as Present. </span>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* ADD / EDIT SESSION MODAL */}
      <div
        className="modal"
        id="sessionModal"
        hidden={!sessionModalOpen}
        aria-hidden={!sessionModalOpen}
      >
        <div className="modal__overlay" onClick={closeSessionModal}></div>
        <div
          className="modal__content"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sessionModalTitle"
        >
          <div className="modal__header">
            <div>
              <span className="section-eyebrow"> Workshop Session </span>
              <h2 id="sessionModalTitle">
                {editingSessionId !== null ? 'Edit Session' : 'Add Session'}
              </h2>
            </div>
            <button
              type="button"
              className="modal__close"
              id="closeSessionModalBtn"
              aria-label="Close"
              onClick={closeSessionModal}
            >
              ×
            </button>
          </div>

          <form id="sessionForm" noValidate onSubmit={handleSessionSubmit}>
            <div className="form-group">
              <label htmlFor="sessionTitle"> Session Title </label>
              <input
                ref={sessionTitleRef}
                type="text"
                id="sessionTitle"
                name="sessionTitle"
                placeholder="Enter session title"
                required
                value={sessionForm.title}
                onChange={(e) =>
                  setSessionForm({ ...sessionForm, title: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="sessionDescription"> Session Description </label>
              <textarea
                id="sessionDescription"
                name="sessionDescription"
                rows="4"
                placeholder="Enter session description"
                required
                value={sessionForm.description}
                onChange={(e) =>
                  setSessionForm({ ...sessionForm, description: e.target.value })
                }
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="sessionDate"> Date </label>
                <input
                  type="date"
                  id="sessionDate"
                  name="sessionDate"
                  required
                  value={sessionForm.date}
                  onChange={(e) =>
                    setSessionForm({ ...sessionForm, date: e.target.value })
                  }
                />
              </div>

              <div className="form-group">
                <label htmlFor="sessionTime"> Time </label>
                <input
                  type="time"
                  id="sessionTime"
                  name="sessionTime"
                  required
                  value={sessionForm.time}
                  onChange={(e) =>
                    setSessionForm({ ...sessionForm, time: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="sessionMode"> Mode </label>
              <select
                id="sessionMode"
                name="sessionMode"
                required
                value={sessionForm.mode}
                onChange={(e) =>
                  setSessionForm({ ...sessionForm, mode: e.target.value })
                }
              >
                <option value="In-person">In-person</option>
                <option value="Online">Online</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="sessionLocation"> Location / Online Link </label>
              <input
                type="text"
                id="sessionLocation"
                name="sessionLocation"
                placeholder="Enter location or online link"
                required
                value={sessionForm.location}
                onChange={(e) =>
                  setSessionForm({ ...sessionForm, location: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="sessionMaterials"> Materials </label>
              <input
                type="text"
                id="sessionMaterials"
                name="sessionMaterials"
                placeholder="Materials link (optional)"
                value={sessionForm.materials}
                onChange={(e) =>
                  setSessionForm({ ...sessionForm, materials: e.target.value })
                }
              />
            </div>

            <div className="modal__actions">
              <button
                type="button"
                className="action-btn action-btn--secondary"
                id="cancelSessionBtn"
                onClick={closeSessionModal}
              >
                Cancel
              </button>
              <button type="submit" className="action-btn">
                Save Session
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* EDIT WORKSHOP MODAL */}
      <div
        className="modal"
        id="workshopModal"
        hidden={!workshopModalOpen}
        aria-hidden={!workshopModalOpen}
      >
        <div className="modal__overlay" onClick={closeWorkshopModal}></div>
        <div
          className="modal__content"
          role="dialog"
          aria-modal="true"
          aria-labelledby="workshopModalTitle"
        >
          <div className="modal__header">
            <div>
              <span className="section-eyebrow"> Workshop </span>
              <h2 id="workshopModalTitle">Edit Workshop</h2>
            </div>
            <button
              type="button"
              className="modal__close"
              id="closeWorkshopModalBtn"
              aria-label="Close"
              onClick={closeWorkshopModal}
            >
              ×
            </button>
          </div>

          <form id="workshopForm" noValidate onSubmit={handleWorkshopSubmit}>
            <div className="form-group">
              <label htmlFor="workshopName"> Workshop Title </label>
              <input
                ref={workshopNameRef}
                type="text"
                id="workshopName"
                name="workshopName"
                required
                value={workshopForm.name}
                onChange={(e) =>
                  setWorkshopForm({ ...workshopForm, name: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="workshopFormDescription"> Description </label>
              <textarea
                id="workshopFormDescription"
                name="workshopFormDescription"
                rows="5"
                required
                value={workshopForm.description}
                onChange={(e) =>
                  setWorkshopForm({ ...workshopForm, description: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="workshopFormInstructor"> Instructor / Speaker </label>
              <input
                type="text"
                id="workshopFormInstructor"
                name="workshopFormInstructor"
                required
                value={workshopForm.instructor}
                onChange={(e) =>
                  setWorkshopForm({ ...workshopForm, instructor: e.target.value })
                }
              />
            </div>

            <div className="modal__actions">
              <button
                type="button"
                className="action-btn action-btn--secondary"
                id="cancelWorkshopBtn"
                onClick={closeWorkshopModal}
              >
                Cancel
              </button>
              <button type="submit" className="action-btn">
                Save Changes
              </button>
            </div>
          </form>
        </div>
      </div>

      <Footer text="© 2026 AICHE Cairo Student Chapter" />
    </div>
  );
}
