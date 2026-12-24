import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import MemberSidebar from '../../components/sidebar/MemberSidebar';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { AwardDestination, useAwardSelections } from '../../components/AwardDestination';
import { awardKey, eligibleMemberships, writeAwardContext } from '../../services/activityContext';
import { getMemberships } from '../../services/membershipRecords';
import {
  COMMITTEES,
  EVENT_ATTENDANCE_POINTS,
  MEETING_ATTENDANCE_POINTS,
  STATUS_LABELS,
  getMemberScoreForSession,
  readChapterStore,
  resetChapterStore,
  saveChapterStore,
} from '../../services/chapterStore';
import { listEventsRequest, markEventAttendanceRequest } from '../../services/eventsApi';
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/member-progress.css';

export default function AttendancePage() {
  useDocumentTitle('Attendance — AIChE Cairo');
  const { currentUser, can, hasFullAccess, isQC } = useAuth();
  const [store, setStore] = useState(() => readChapterStore());
  const [backendEvents, setBackendEvents] = useState([]);
  const [backendEventsLoading, setBackendEventsLoading] = useState(true);
  const [backendEventsError, setBackendEventsError] = useState('');
  const [attEventId, setAttEventId] = useState('');
  const [attUserId, setAttUserId] = useState('');
  const [attStatus, setAttStatus] = useState('attended');
  const [attPending, setAttPending] = useState(false);
  const [attResult, setAttResult] = useState(null);
  const awardSelections = useAwardSelections();

  useEffect(() => {
    let cancelled = false;
    setBackendEventsLoading(true);
    setBackendEventsError('');
    listEventsRequest()
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        setBackendEvents(list);
        setAttEventId((prev) =>
          prev || (list[0]?.id !== undefined ? String(list[0].id) : ''),
        );
      })
      .catch((error) => {
        if (!cancelled) {
          setBackendEvents([]);
          setBackendEventsError(error?.message || 'Could not load backend events.');
        }
      })
      .finally(() => {
        if (!cancelled) setBackendEventsLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const handleBackendAttendance = async (event) => {
    event.preventDefault();
    if (attPending) return;
    setAttResult(null);
    const eventId = Number(attEventId);
    const userId = Number(attUserId);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      setAttResult({ type: 'error', message: 'Choose a backend event.' });
      return;
    }
    if (!Number.isInteger(userId) || userId <= 0) {
      setAttResult({ type: 'error', message: 'User ID must be a positive integer.' });
      return;
    }
    setAttPending(true);
    try {
      await markEventAttendanceRequest(eventId, { user_id: userId, status: attStatus });
      setAttUserId('');
      setAttResult({
        type: 'success',
        message: `Attendance recorded on the backend for user #${userId} at event #${eventId}.`,
      });
    } catch (error) {
      setAttResult({
        type: 'error',
        message:
          error?.status === 403
            ? 'Your account is not allowed to record backend event attendance.'
            : error?.message || 'Could not record backend attendance.',
      });
    } finally {
      setAttPending(false);
    }
  };

  const canView = can('view_attendance');
  const canEdit = can('edit_attendance') || isQC() || hasFullAccess();
  const showAll = hasFullAccess() || isQC();

  const [mode, setMode] = useState('events'); // 'events' | 'sessions'
  const scopedSessions = (store.sessions || []).filter(
    (s) =>
      showAll ||
      s.visibility === 'public' ||
      s.owner === currentUser?.committee ||
      (s.targetCommittees || []).includes(currentUser?.committee),
  );
  const events = store.events || [];

  const [selectedEventId, setSelectedEventId] = useState(() => events[0]?.id || '');
  const [selectedSessionId, setSelectedSessionId] = useState(
    () => scopedSessions[0]?.id || '',
  );
  const [committeeFilter, setCommitteeFilter] = useState('all');

  const availableCommittees = COMMITTEES.filter(
    (c) => showAll || !currentUser?.committee || c === currentUser.committee,
  );

  const currentSession = scopedSessions.find((s) => s.id === selectedSessionId);
  const shownMembers = (store.members || []).filter((m) => {
    const memberships = getMemberships(store).filter((p) => p.memberId === m.id &&
      (showAll || !currentUser?.committee || p.committee === currentUser.committee) &&
      (committeeFilter === 'all' || p.committee === committeeFilter));
    const kind = mode === 'sessions' ? 'session' : 'event';
    const id = mode === 'sessions' ? selectedSessionId : selectedEventId;
    const recorded = (mode === 'sessions' ? store.sessionScores : store.eventAttendance)?.[`${id}:${m.id}`];
    return memberships.some((p) => p.status === 'Active' &&
      eligibleMemberships(store, kind, id, m.id).some((e) => e.id === p.id)) || Boolean(recorded && memberships.length);
  });

  const prepareAward = (kind, id, memberId) => {
    try { return writeAwardContext(store, kind, id, memberId, awardSelections.selections[awardKey(kind, id, memberId)]); }
    catch (error) { alert(error.message); return null; }
  };

  const handleEventAttendanceChange = (memberId, statusValue) => {
    if (!canEdit) {
      alert('Your account cannot edit attendance.');
      return;
    }
    const key = `${selectedEventId}:${memberId}`;
    const base = statusValue ? prepareAward('event', selectedEventId, memberId) : store;
    if (!base) return;
    const nextEventAttendance = { ...(store.eventAttendance || {}) };
    if (statusValue) {
      nextEventAttendance[key] = {
        ...(store.eventAttendance?.[key] || {}),
        status: statusValue,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
    } else if (store.awardContexts?.[awardKey('event', selectedEventId, memberId)]) {
      nextEventAttendance[key] = { ...store.eventAttendance?.[key], status: '', updatedAt: new Date().toISOString().slice(0, 10) };
    } else {
      delete nextEventAttendance[key];
    }
    const nextStore = { ...base, eventAttendance: nextEventAttendance };
    if (saveChapterStore(nextStore)) setStore(nextStore);
  };

  const handleSessionAttendanceChange = (memberId, statusValue) => {
    if (!canEdit) {
      alert('Your account cannot edit attendance.');
      return;
    }
    const key = `${selectedSessionId}:${memberId}`;
    const base = prepareAward('session', selectedSessionId, memberId);
    if (!base) return;
    const existing = getMemberScoreForSession(store, selectedSessionId, memberId);
    const nextStore = {
      ...base,
      sessionScores: {
        ...(store.sessionScores || {}),
        [key]: {
          ...(store.sessionScores?.[key] || {}),
          ...existing,
          attendance: statusValue,
          updatedAt: new Date().toISOString().slice(0, 10),
        },
      },
    };
    if (saveChapterStore(nextStore)) setStore(nextStore);
  };

  const handleReset = () => {
    const fresh = resetChapterStore();
    if (fresh) setStore(fresh);
  };

  return (
    <div className="admin-layout-scope page-member-progress">
      <Navbar />
      <Link to="/admin/dashboard" className="back-link">
        ←Back to Dashboard
      </Link>
      <main className="dashboard-layout">
        <MemberSidebar />
        <section className="dashboard">
          {!canView ? (
            <>
              <h1>Access unavailable</h1>
              <p>Your account cannot view attendance.</p>
            </>
          ) : (
            <>
              <header className="dashboard__header">
                <span className="eyebrow">Attendance</span>
                <h1>
                  Attendance <span className="api-badge api-badge--local">Local workspace</span>
                </h1>
                <p>
                  Record event and session attendance. All changes update member points
                  and history across the shared store (local workspace data). The backend
                  event attendance endpoint needs numeric user IDs, and no members list
                  endpoint is documented, so this page stays local.
                </p>
                <div style={{ marginTop: '10px' }}>
                  <button className="action-btn" type="button" onClick={handleReset}>
                    Reset demo data
                  </button>
                </div>
              </header>
              <section className="panel">
                <div className="toolbar">
                  <label>
                    Type
                    <select value={mode} onChange={(e) => setMode(e.target.value)}>
                      <option value="events">Events</option>
                      <option value="sessions">Sessions / Meetings</option>
                    </select>
                  </label>

                  {mode === 'events' ? (
                    <label>
                      Event
                      <select
                        value={selectedEventId}
                        onChange={(e) => setSelectedEventId(e.target.value)}
                      >
                        {events.map((ev) => (
                          <option key={ev.id} value={ev.id}>
                            {ev.name} ({ev.date})
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <label>
                      Session
                      <select
                        id="sessionFilter"
                        value={selectedSessionId}
                        onChange={(e) => setSelectedSessionId(e.target.value)}
                      >
                        {scopedSessions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title} ({s.owner})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  <label>
                    Committee
                    <select
                      id="committeeFilter"
                      value={committeeFilter}
                      onChange={(e) => setCommitteeFilter(e.target.value)}
                    >
                      <option value="all">All committees</option>
                      {availableCommittees.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Committee</th>
                        <th>Attendance status</th>
                        <th>Points</th>
                        <th>Updated</th>
                      </tr>
                    </thead>
                    <tbody id="attendanceRows">
                      {shownMembers.length > 0 ? (
                        shownMembers.map((m) => {
                          if (mode === 'events') {
                            const rec =
                              store.eventAttendance?.[`${selectedEventId}:${m.id}`];
                            const status = rec?.status || '';
                            const pts = EVENT_ATTENDANCE_POINTS[status] || 0;
                            return (
                              <tr key={m.id}>
                                <td>{m.name}</td>
                                <td>{getMemberships(store).filter((p) => p.memberId === m.id && p.status === 'Active').map((p) => p.committee).join(', ')}</td>
                                <td>
                                  {canEdit && <AwardDestination {...awardSelections} store={store} kind="event" activityId={selectedEventId} memberId={m.id} />}
                                  <select
                                    disabled={!canEdit}
                                    value={status}
                                    onChange={(e) =>
                                      handleEventAttendanceChange(m.id, e.target.value)
                                    }
                                  >
                                    {Object.keys(EVENT_ATTENDANCE_POINTS).map((opt) => (
                                      <option key={opt} value={opt}>
                                        {STATUS_LABELS[opt]}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td>
                                  {status ? `${pts > 0 ? '+' : ''}${pts}` : '0'}
                                </td>
                                <td>{rec?.updatedAt || '—'}</td>
                              </tr>
                            );
                          }

                          const sc = getMemberScoreForSession(
                            store,
                            selectedSessionId,
                            m.id,
                          );
                          const pts = MEETING_ATTENDANCE_POINTS[sc.attendance] || 0;
                          return (
                            <tr key={m.id}>
                              <td>{m.name}</td>
                              <td>{getMemberships(store).filter((p) => p.memberId === m.id && p.status === 'Active').map((p) => p.committee).join(', ')}</td>
                              <td>
                                {canEdit && <AwardDestination {...awardSelections} store={store} kind="session" activityId={selectedSessionId} memberId={m.id} />}
                                <select
                                  disabled={!canEdit}
                                  value={sc.attendance}
                                  onChange={(e) =>
                                    handleSessionAttendanceChange(m.id, e.target.value)
                                  }
                                >
                                  {Object.keys(MEETING_ATTENDANCE_POINTS).map((opt) => (
                                    <option key={opt} value={opt}>
                                      {STATUS_LABELS[opt]}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td>
                                {sc.attendance ? `${pts > 0 ? '+' : ''}${pts}` : '0'}
                              </td>
                              <td>{sc.updatedAt || '—'}</td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={5}>No members for this selection.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <p className="note">
                  {mode === 'events'
                    ? 'Event points: attended +2, excused 0, unexcused −1.'
                    : 'Meeting points: on time +2, late up to 15 min +1, later 0, excused 0, unexcused −1.'}
                </p>
              </section>

              <section className="panel">
                <h2>
                  Backend event attendance{' '}
                  <span className="api-badge api-badge--backend">Backend</span>
                </h2>
                <p className="api-status api-status--info">
                  Uses POST /api/events/{{event_id}}/attendance with a numeric user ID. The backend
                  does not yet expose a members list endpoint, so the user ID must be entered
                  manually. Local attendance above is not affected.
                </p>
                {backendEventsLoading && (
                  <p className="api-status api-status--loading" role="status">
                    Loading backend events…
                  </p>
                )}
                {backendEventsError && (
                  <p className="api-status api-status--error" role="alert">
                    {backendEventsError}
                  </p>
                )}
                {!backendEventsLoading && !backendEventsError && backendEvents.length === 0 && (
                  <p className="site-empty">No backend events are available.</p>
                )}
                {backendEvents.length > 0 && (
                  <form onSubmit={handleBackendAttendance}>
                    <div className="toolbar">
                      <label>
                        Backend event
                        <select
                          value={attEventId}
                          onChange={(e) => setAttEventId(e.target.value)}
                        >
                          {backendEvents.map((ev) => (
                            <option key={ev.id} value={ev.id}>
                              {ev.title} ({String(ev.date || '').slice(0, 10)})
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        User ID
                        <input
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={attUserId}
                          onChange={(e) => setAttUserId(e.target.value)}
                          placeholder="Numeric user ID"
                        />
                      </label>
                      <label>
                        Status
                        <select value={attStatus} onChange={(e) => setAttStatus(e.target.value)}>
                          <option value="attended">Attended</option>
                          <option value="excused">Excused</option>
                          <option value="unexcused">Unexcused</option>
                        </select>
                      </label>
                    </div>
                    <button className="action-btn" type="submit" disabled={attPending}>
                      {attPending ? 'Recording…' : 'Record backend attendance'}
                    </button>
                  </form>
                )}
                {attResult && (
                  <p className={`api-status api-status--${attResult.type}`} role="status">
                    {attResult.message}
                  </p>
                )}
              </section>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
