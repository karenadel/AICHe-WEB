import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import MemberSidebar from '../../components/sidebar/MemberSidebar';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  PROGRESS_COMMITTEES,
  getMemberTotalPoints,
  getScopedMembers,
  isCommitteeInScope,
  isMemberInScope,
  readProgressData,
} from '../../services/memberProgressService';
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/member-progress.css';

export default function MemberProgressPage() {
  useDocumentTitle('Member Progress — AIChE Cairo');
  const { currentUser, can } = useAuth();
  const [data] = useState(() => readProgressData());
  const [memberFilter, setMemberFilter] = useState('all');
  const [committeeFilter, setCommitteeFilter] = useState('all');

  const canView = can('view_member_progress');

  const availableCommittees = PROGRESS_COMMITTEES.filter((c) =>
    isCommitteeInScope(currentUser, c),
  );
  const availableMembers = data.members.filter((m) => isMemberInScope(currentUser, m));
  const shown = getScopedMembers(data, currentUser, committeeFilter).filter(
    (m) => memberFilter === 'all' || m.id === memberFilter,
  );

  const avgPoints = shown.length
    ? Math.round(
        shown.reduce((sum, m) => sum + getMemberTotalPoints(data, m.id), 0) /
          shown.length,
      )
    : 0;

  const history = data.records
    .filter(
      (r) =>
        (memberFilter === 'all' || r.memberId === memberFilter) &&
        shown.some((m) => m.id === r.memberId),
    )
    .slice()
    .reverse();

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
              <p>Your account cannot view member progress.</p>
            </>
          ) : (
            <>
              <header className="dashboard__header">
                <span className="eyebrow">Members</span>
                <h1>Member Progress</h1>
              </header>
              <section className="panel">
                <div className="toolbar">
                  <label>
                    Member
                    <select
                      id="memberFilter"
                      value={memberFilter}
                      onChange={(e) => setMemberFilter(e.target.value)}
                    >
                      <option value="all">All members</option>
                      {availableMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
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

                <div id="memberSummary" className="summary-grid">
                  <article>
                    <span>Members shown</span>
                    <strong>{shown.length}</strong>
                  </article>
                  <article>
                    <span>Average points</span>
                    <strong>{avgPoints}</strong>
                  </article>
                  <article>
                    <span>Attendance records</span>
                    <strong>{Object.keys(data.attendance).length}</strong>
                  </article>
                </div>

                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Committee</th>
                        <th>Sessions</th>
                        <th>Tasks</th>
                        <th>Quizzes</th>
                        <th>Exams</th>
                        <th>Total points</th>
                      </tr>
                    </thead>
                    <tbody id="progressRows">
                      {shown.length > 0 ? (
                        shown.map((m) => {
                          const attKeys = Object.keys(data.attendance).filter(
                            (k) => k.slice(-m.id.length - 1) === `:${m.id}`,
                          );
                          const presentCount = attKeys.filter(
                            (k) => data.attendance[k].status.indexOf('Attended') === 0,
                          ).length;
                          const taskCount = data.records.filter(
                            (r) => r.memberId === m.id && r.category === 'Tasks',
                          ).length;

                          return (
                            <tr key={m.id}>
                              <td>{m.name}</td>
                              <td>{m.committee}</td>
                              <td>
                                {presentCount} / {attKeys.length}
                              </td>
                              <td>{taskCount} / —</td>
                              <td>—</td>
                              <td>—</td>
                              <td>
                                <strong>{getMemberTotalPoints(data, m.id)}</strong>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={7}>No member records for this selection.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <h2>Point history</h2>
                <div id="history" className="history">
                  {history.length > 0 ? (
                    history.map((r, idx) => {
                      const member = data.members.find((x) => x.id === r.memberId);
                      return (
                        <div key={r.id || idx}>
                          <strong>{member ? member.name : 'Member'}</strong>
                          <span>
                            {r.reason} · {r.category} · {r.points > 0 ? '+' : ''}
                            {r.points} points
                          </span>
                          <time>{r.date}</time>
                        </div>
                      );
                    })
                  ) : (
                    <p>No point history yet.</p>
                  )}
                </div>
              </section>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
