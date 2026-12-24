import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import MemberSidebar from '../../components/sidebar/MemberSidebar';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  COMMITTEES,
  calculateMemberPoints,
  getMemberPointHistory,
  getMemberProgressStats,
  readChapterStore,
  resetChapterStore,
} from '../../services/chapterStore';
import { getMemberships } from '../../services/membershipRecords';
import { memberPointScopes, memberProgressScopes, membershipPointHistory } from '../../services/membershipPoints';
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/member-progress.css';

export default function MemberProgressPage() {
  useDocumentTitle('Member Progress — AIChE Cairo');
  const { currentUser, can, hasFullAccess, isQC } = useAuth();
  const [store, setStore] = useState(() => readChapterStore());
  const [memberFilter, setMemberFilter] = useState('all');
  const [committeeFilter, setCommitteeFilter] = useState('all');

  const canView = can('view_member_progress');
  const showAll = hasFullAccess() || isQC();

  const availableCommittees = COMMITTEES.filter(
    (c) => showAll || !currentUser?.committee || c === currentUser.committee,
  );
  const memberships = getMemberships(store);
  const availableMembers = (store.members || []).filter((m) => showAll || !currentUser?.committee ||
    memberships.some((p) => p.memberId === m.id && p.committee === currentUser.committee));
  const scope = showAll ? committeeFilter : currentUser?.committee || committeeFilter;
  const shown = availableMembers.filter((m) => (scope === 'all' || memberships.some((p) => p.memberId === m.id && p.committee === scope))
    && (memberFilter === 'all' || m.id === memberFilter));
  const rows = shown.flatMap((member) => scope === 'all' ? [{ member, membership: null, total: calculateMemberPoints(store, member.id).total }]
    : memberPointScopes(store, member.id).periods.filter((p) => p.membership.committee === scope)
      .map((p) => ({ member, membership: p.membership, total: p.total })));

  const avgPoints = shown.length
    ? Math.round(
        rows.reduce((sum, row) => sum + row.total, 0) / rows.length,
      )
    : 0;

  const history = rows.flatMap(({ member: m, membership }) =>
    (membership ? membershipPointHistory(store, m.id, membership.id) : getMemberPointHistory(store, m.id)).map((entry) => ({
      ...entry,
      memberName: m.name,
    })),
  );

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
              <p>Your account cannot view member progress.</p>
            </>
          ) : (
            <>
              <header className="dashboard__header">
                <span className="eyebrow">Members</span>
                <h1>
                  Member Progress <span className="api-badge api-badge--local">Local workspace</span>
                </h1>
                <div style={{ marginTop: '10px' }}>
                  <button className="action-btn" type="button" onClick={handleReset}>
                    Reset demo data
                  </button>
                </div>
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
                    <span>Point entries</span>
                    <strong>{history.length}</strong>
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
                        <th>Profile</th>
                      </tr>
                    </thead>
                    <tbody id="progressRows">
                      {shown.length > 0 ? (
                        rows.map(({ member: m, membership, total }) => {
                          const stats = memberProgressScopes(store, m.id, membership?.id);
                          const sess = stats.find((s) => s.label === 'Sessions');
                          const tasks = stats.find((s) => s.label === 'Tasks');
                          const quizzes = stats.find((s) => s.label === 'Quizzes');
                          const exams = stats.find((s) => s.label === 'Exams');
                          return (
                            <tr key={membership?.id || m.id}>
                              <td>{m.name}</td>
                              <td>{membership ? `${membership.committee} · ${membership.status}` : 'Chapter-wide'}</td>
                              <td>{sess?.fraction}</td>
                              <td>{tasks?.fraction}</td>
                              <td>{quizzes?.fraction}</td>
                              <td>{exams?.fraction}</td>
                              <td>
                                <strong>{total}</strong>
                              </td>
                              <td>
                                <Link to={`/member/profile/${m.id}`}>Open profile</Link>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={8}>No member records for this selection.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <h2>Point history</h2>
                <div id="history" className="history">
                  {history.length > 0 ? (
                    history.map((r) => (
                      <div key={r.id}>
                        <strong>{r.memberName}</strong>
                        <span>
                          {r.reason} · {r.activity} · {r.points > 0 ? '+' : ''}
                          {r.points} points
                        </span>
                        <time>{r.date}</time>
                      </div>
                    ))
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
