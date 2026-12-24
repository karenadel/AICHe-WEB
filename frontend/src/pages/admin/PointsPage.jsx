import { useEffect, useState } from 'react';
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
import { memberPointScopes } from '../../services/membershipPoints';
import { fetchBackendUserPoints, formatPointDate } from '../../services/pointsService';
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/member-progress.css';

export default function PointsPage() {
  useDocumentTitle('Points — AIChE Cairo');
  const { currentUser, can, hasFullAccess, isQC } = useAuth();
  const [store, setStore] = useState(() => readChapterStore());
  const [scope, setScope] = useState('chapter');
  const [backendPoints, setBackendPoints] = useState({ loading: true, error: '', total: 0, history: [] });

  useEffect(() => {
    let cancelled = false;
    const backendId = currentUser?.backendId;
    if (!backendId) {
      setBackendPoints({ loading: false, error: 'No backend user ID is available for this session.', total: 0, history: [] });
      return undefined;
    }
    setBackendPoints((prev) => ({ ...prev, loading: true, error: '' }));
    fetchBackendUserPoints(backendId)
      .then((data) => {
        if (!cancelled) setBackendPoints({ loading: false, error: '', ...data });
      })
      .catch((error) => {
        if (cancelled) return;
        setBackendPoints({
          loading: false,
          error:
            error?.status === 403
              ? 'Your account is not allowed to read these points from the backend.'
              : error?.message || 'Could not load backend points.',
          total: 0,
          history: [],
        });
      });
    return () => { cancelled = true; };
  }, [currentUser?.backendId]);

  const canView = can('view_points');
  const showAll = hasFullAccess() || isQC();

  const selectedScope = showAll ? scope : currentUser?.committee || 'chapter';
  const rows = (store.members || []).flatMap((member) => {
    const scopes = memberPointScopes(store, member.id);
    if (selectedScope === 'chapter') return [{ member, key: member.id, label: 'Chapter-wide', total: scopes.chapter.total }];
    return scopes.periods.filter(({ membership }) => membership.committee === selectedScope)
      .map(({ membership, total }) => ({ member, key: membership.id,
        label: `${membership.committee} · ${membership.status} · ${membership.joinedAt || 'Unknown start'}`, total }));
  });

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
                <h2>
                  Your backend points{' '}
                  <span className="api-badge api-badge--backend">Backend</span>
                </h2>
                {backendPoints.loading && (
                  <p className="api-status api-status--loading" role="status">
                    Loading your points from the backend…
                  </p>
                )}
                {backendPoints.error && (
                  <p className="api-status api-status--error" role="alert">
                    {backendPoints.error}
                  </p>
                )}
                {!backendPoints.loading && !backendPoints.error && (
                  <>
                    <p className="api-status api-status--success">
                      Total points: <strong>{backendPoints.total}</strong>
                    </p>
                    {backendPoints.history.length > 0 ? (
                      <div className="table-wrap">
                        <table>
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Source</th>
                              <th>Reason</th>
                              <th>Points</th>
                            </tr>
                          </thead>
                          <tbody>
                            {backendPoints.history.map((entry) => (
                              <tr key={entry.id}>
                                <td>{formatPointDate(entry.createdAt)}</td>
                                <td>{entry.sourceType}</td>
                                <td>{entry.reason}</td>
                                <td>{entry.points > 0 ? `+${entry.points}` : entry.points}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="site-empty">No backend point history yet.</p>
                    )}
                  </>
                )}
              </section>

              <section className="panel">
                <h2>
                  Local workspace points{' '}
                  <span className="api-badge api-badge--local">Local</span>
                </h2>
                <p>
                  These totals include local sessions, tasks, events, and scoring rules. The
                  backend does not expose a members list or period-scope points endpoint.
                </p>
                <h3>Fixed point rules</h3>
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
                  {showAll && <label>Points scope{' '}
                    <select value={scope} onChange={(e) => setScope(e.target.value)}>
                      <option value="chapter">Chapter-wide</option>
                      {['Web Development', 'QC', 'OC', 'Marketing', 'PR', 'Technical', 'General Committee'].map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </label>}
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Member</th>
                          <th>Points scope</th>
                          <th>Total points</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map(({ member: m, key, label, total }) => {
                          return (
                            <tr key={key}>
                              <td>
                                <Link to={`/member/profile/${m.id}`}>{m.name}</Link>
                              </td>
                              <td>{label}</td>
                              <td>
                                <strong>{total}</strong>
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
