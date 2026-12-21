import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import MemberSidebar from '../../components/sidebar/MemberSidebar';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  ATTENDANCE_STATUS_POINTS,
  PROGRESS_COMMITTEES,
  getScopedMembers,
  isCommitteeInScope,
  readProgressData,
  saveProgressData,
} from '../../services/memberProgressService';
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/member-progress.css';

export default function AttendancePage() {
  useDocumentTitle('Attendance — AIChE Cairo');
  const { currentUser, can } = useAuth();
  const [data, setData] = useState(() => readProgressData());

  const scopedSessions = data.sessions.filter((s) =>
    isCommitteeInScope(currentUser, s.committee),
  );
  const availableCommittees = PROGRESS_COMMITTEES.filter((c) =>
    isCommitteeInScope(currentUser, c),
  );

  const [sessionFilter, setSessionFilter] = useState(() => scopedSessions[0]?.id || '');
  const [committeeFilter, setCommitteeFilter] = useState('all');

  const canView = can('view_attendance');

  const currentSession = scopedSessions.find((s) => s.id === sessionFilter);
  const shownMembers = getScopedMembers(data, currentUser, committeeFilter).filter(
    (m) => !currentSession || m.committee === currentSession.committee,
  );

  const handleAttendanceChange = (memberId, statusValue) => {
    if (!can('edit_attendance')) {
      alert('Your account cannot edit attendance.');
      return;
    }
    const key = `${sessionFilter}:${memberId}`;
    const latest = readProgressData();
    const old = latest.attendance[key];
    let nextRecords = latest.records;
    if (old) {
      nextRecords = nextRecords.filter((r) => r.id !== old.recordId);
    }
    const nextAttendance = { ...latest.attendance };
    if (statusValue) {
      const date = new Date().toISOString().slice(0, 10);
      const recordId = `attendance-${key}`;
      const pts = ATTENDANCE_STATUS_POINTS[statusValue];
      nextRecords = [
        ...nextRecords,
        {
          id: recordId,
          memberId,
          category: 'Attendance',
          points: pts,
          reason: `${currentSession ? currentSession.name : 'Session'}: ${statusValue}`,
          date,
        },
      ];
      nextAttendance[key] = {
        status: statusValue,
        points: pts,
        date,
        recordId,
      };
    } else {
      delete nextAttendance[key];
    }

    const updated = {
      ...latest,
      records: nextRecords,
      attendance: nextAttendance,
    };
    saveProgressData(updated);
    setData(updated);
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
                <span className="eyebrow">Sessions</span>
                <h1>Attendance</h1>
                <p>
                  Record attendance separately for each session. Changes update member
                  progress and points history.
                </p>
              </header>
              <section className="panel">
                <div className="toolbar">
                  <label>
                    Session
                    <select
                      id="sessionFilter"
                      value={sessionFilter}
                      onChange={(e) => setSessionFilter(e.target.value)}
                    >
                      {scopedSessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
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
                          const key = `${sessionFilter}:${m.id}`;
                          const rec = data.attendance[key];
                          return (
                            <tr key={m.id}>
                              <td>{m.name}</td>
                              <td>{m.committee}</td>
                              <td>
                                <select
                                  value={rec ? rec.status : ''}
                                  onChange={(e) =>
                                    handleAttendanceChange(m.id, e.target.value)
                                  }
                                >
                                  <option value="">Not recorded</option>
                                  {Object.keys(ATTENDANCE_STATUS_POINTS).map((status) => (
                                    <option key={status} value={status}>
                                      {status}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td>
                                {rec ? `${rec.points > 0 ? '+' : ''}${rec.points}` : '—'}
                              </td>
                              <td>{rec ? rec.date : '—'}</td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={5}>No members for this session.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <p className="note">
                  Default meeting values: on time +2, late up to 15 minutes +1, late over
                  15 minutes 0, excused absence 0, unexcused absence −1.
                </p>
              </section>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
