import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import MemberSidebar from '../../components/sidebar/MemberSidebar';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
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
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/member-progress.css';

export default function AttendancePage() {
  useDocumentTitle('Attendance — AIChE Cairo');
  const { currentUser, can, hasFullAccess, isQC } = useAuth();
  const [store, setStore] = useState(() => readChapterStore());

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
    if (!showAll && currentUser?.committee && m.committee !== currentUser.committee) {
      return false;
    }
    if (committeeFilter !== 'all' && m.committee !== committeeFilter) {
      return false;
    }
    if (mode === 'sessions' && currentSession && currentSession.visibility !== 'public') {
      const targets = currentSession.targetCommittees?.length
        ? currentSession.targetCommittees
        : [currentSession.owner];
      return targets.includes(m.committee);
    }
    return true;
  });

  const handleEventAttendanceChange = (memberId, statusValue) => {
    if (!canEdit) {
      alert('Your account cannot edit attendance.');
      return;
    }
    const key = `${selectedEventId}:${memberId}`;
    const nextEventAttendance = { ...(store.eventAttendance || {}) };
    if (statusValue) {
      nextEventAttendance[key] = {
        status: statusValue,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
    } else {
      delete nextEventAttendance[key];
    }
    const nextStore = { ...store, eventAttendance: nextEventAttendance };
    saveChapterStore(nextStore);
    setStore(nextStore);
  };

  const handleSessionAttendanceChange = (memberId, statusValue) => {
    if (!canEdit) {
      alert('Your account cannot edit attendance.');
      return;
    }
    const key = `${selectedSessionId}:${memberId}`;
    const existing = getMemberScoreForSession(store, selectedSessionId, memberId);
    const nextStore = {
      ...store,
      sessionScores: {
        ...(store.sessionScores || {}),
        [key]: {
          ...existing,
          attendance: statusValue,
          updatedAt: new Date().toISOString().slice(0, 10),
        },
      },
    };
    saveChapterStore(nextStore);
    setStore(nextStore);
  };

  const handleReset = () => {
    setStore(resetChapterStore());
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
                <h1>Attendance</h1>
                <p>
                  Record event and session attendance. All changes update member points
                  and history across the shared store.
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
                                <td>{m.committee}</td>
                                <td>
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
                              <td>{m.committee}</td>
                              <td>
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
            </>
          )}
        </section>
      </main>
    </div>
  );
}
