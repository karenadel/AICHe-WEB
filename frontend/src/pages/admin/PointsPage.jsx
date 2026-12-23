import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import MemberSidebar from '../../components/sidebar/MemberSidebar';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  calculateMemberPoints,
  readChapterStore,
  resetChapterStore,
} from '../../services/chapterStore';
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/member-progress.css';

export default function PointsPage() {
  useDocumentTitle('Points — AIChE Cairo');
  const { currentUser, can, hasFullAccess, isQC } = useAuth();
  const [store, setStore] = useState(() => readChapterStore());

  const canView = can('view_points');
  const showAll = hasFullAccess() || isQC();

  const scopedMembers = (store.members || []).filter(
    (m) => showAll || !currentUser?.committee || m.committee === currentUser.committee,
  );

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
              <p>Your account cannot view points.</p>
            </>
          ) : (
            <>
              <header className="dashboard__header">
                <span className="eyebrow">Scoring</span>
                <h1>Points</h1>
                <p>
                  Totals are calculated automatically from recorded Session Attendance,
                  Tasks, Events, Engagement, and Bonus points.
                </p>
                <div style={{ marginTop: '10px' }}>
                  <button
                    className="action-btn"
                    type="button"
                    onClick={handleReset}
                  >
                    Reset demo data
                  </button>
                </div>
              </header>
              <section className="panel">
                <h2>Fixed point rules</h2>
                <ul className="note" style={{ lineHeight: 1.7, paddingLeft: '18px' }}>
                  <li>
                    <strong>Task:</strong> On time +2 · Late 0 · Not submitted −1
                  </li>
                  <li>
                    <strong>Meeting / Session:</strong> On time +2 · Late ≤15 min +1 ·
                    Late &gt;15 min 0 · Excused 0 · Unexcused −1
                  </li>
                  <li>
                    <strong>Event:</strong> Attended +2 · Excused 0 · Unexcused −1
                  </li>
                  <li>
                    <strong>Engagement:</strong> Engaged +1 · Not engaged 0
                  </li>
                  <li>
                    <strong>Bonus:</strong> Added by QC or Leadership in Sessions
                  </li>
                </ul>

                <div id="pointsTotals">
                  <h2>Member totals</h2>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Member</th>
                          <th>Committee</th>
                          <th>Attendance</th>
                          <th>Tasks</th>
                          <th>Events</th>
                          <th>Engagement</th>
                          <th>Bonus</th>
                          <th>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scopedMembers.map((m) => {
                          const pts = calculateMemberPoints(store, m.id);
                          return (
                            <tr key={m.id}>
                              <td>
                                <Link to={`/member/profile/${m.id}`}>{m.name}</Link>
                              </td>
                              <td>{m.committee}</td>
                              <td>{pts.attendance}</td>
                              <td>{pts.tasks}</td>
                              <td>{pts.events}</td>
                              <td>{pts.engagement}</td>
                              <td>{pts.bonus}</td>
                              <td>
                                <strong>{pts.total}</strong>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
