import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import MemberSidebar from '../../components/sidebar/MemberSidebar';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  POINT_CATEGORIES,
  getMemberTotalPoints,
  isMemberInScope,
  readProgressData,
  saveProgressData,
} from '../../services/memberProgressService';
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/member-progress.css';

export default function PointsPage() {
  useDocumentTitle('Points — AIChE Cairo');
  const { currentUser, can } = useAuth();
  const [data, setData] = useState(() => readProgressData());
  const [rulesForm, setRulesForm] = useState(() => {
    const initial = {};
    POINT_CATEGORIES.forEach((cat) => {
      initial[cat] = Number(data.rules?.[cat]) || 0;
    });
    return initial;
  });

  const scopedMembers = data.members.filter((m) => isMemberInScope(currentUser, m));

  const [awardMember, setAwardMember] = useState(() => scopedMembers[0]?.id || '');
  const [awardCategory, setAwardCategory] = useState(POINT_CATEGORIES[0]);
  const [awardValue, setAwardValue] = useState('');
  const [awardReason, setAwardReason] = useState('');

  const canView = can('view_points');

  const handleRulesSubmit = (event) => {
    event.preventDefault();
    if (!can('edit_points')) {
      alert('Your account cannot change point settings.');
      return;
    }
    const latest = readProgressData();
    const nextRules = { ...latest.rules };
    POINT_CATEGORIES.forEach((cat) => {
      nextRules[cat] = Number(rulesForm[cat]) || 0;
    });
    const updated = { ...latest, rules: nextRules };
    saveProgressData(updated);
    setData(updated);
    alert('Point settings saved.');
  };

  const handleAwardSubmit = (event) => {
    event.preventDefault();
    if (!can('edit_points')) {
      alert('Your account cannot add point entries.');
      return;
    }
    const val = Number(awardValue);
    const reason = awardReason.trim();
    if (!Number.isFinite(val) || awardValue === '' || !reason) return;

    const latest = readProgressData();
    const updated = {
      ...latest,
      records: [
        ...latest.records,
        {
          memberId: awardMember,
          category: awardCategory,
          points: val,
          reason,
          date: new Date().toISOString().slice(0, 10),
        },
      ],
    };
    saveProgressData(updated);
    setData(updated);
    setAwardValue('');
    setAwardReason('');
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
                  Transparent provisional defaults. Adjust category values here; all awards
                  remain visible in point history.
                </p>
              </header>
              <section className="panel">
                <h2>Point categories and defaults</h2>
                <form id="rulesForm" className="rules-grid" onSubmit={handleRulesSubmit}>
                  {POINT_CATEGORIES.map((cat) => (
                    <label key={cat}>
                      {cat} default{' '}
                      <input
                        type="number"
                        name={cat}
                        step="1"
                        value={rulesForm[cat]}
                        onChange={(e) =>
                          setRulesForm((prev) => ({ ...prev, [cat]: e.target.value }))
                        }
                      />
                    </label>
                  ))}
                </form>
                <button className="action-btn" type="submit" form="rulesForm">
                  Save point settings
                </button>

                <h2>Record points</h2>
                <form
                  id="awardForm"
                  className="toolbar award-form"
                  onSubmit={handleAwardSubmit}
                >
                  <label>
                    Member
                    <select
                      id="awardMember"
                      value={awardMember}
                      onChange={(e) => setAwardMember(e.target.value)}
                    >
                      {scopedMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} — {m.committee}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Category
                    <select
                      id="awardCategory"
                      value={awardCategory}
                      onChange={(e) => setAwardCategory(e.target.value)}
                    >
                      {POINT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Points
                    <input
                      id="awardValue"
                      type="number"
                      step="1"
                      required
                      value={awardValue}
                      onChange={(e) => setAwardValue(e.target.value)}
                    />
                  </label>
                  <label>
                    Description
                    <input
                      id="awardReason"
                      maxLength={120}
                      required
                      placeholder="e.g. submitted task on time"
                      value={awardReason}
                      onChange={(e) => setAwardReason(e.target.value)}
                    />
                  </label>
                  <button className="action-btn" type="submit">
                    Add entry
                  </button>
                </form>

                <div id="pointsTotals">
                  <h2>Member totals</h2>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Member</th>
                          <th>Committee</th>
                          {POINT_CATEGORIES.map((cat) => (
                            <th key={cat}>{cat}</th>
                          ))}
                          <th>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scopedMembers.map((m) => (
                          <tr key={m.id}>
                            <td>{m.name}</td>
                            <td>{m.committee}</td>
                            {POINT_CATEGORIES.map((cat) => {
                              const catSum = data.records
                                .filter((r) => r.memberId === m.id && r.category === cat)
                                .reduce((sum, r) => sum + Number(r.points), 0);
                              return <td key={cat}>{catSum}</td>;
                            })}
                            <td>
                              <strong>{getMemberTotalPoints(data, m.id)}</strong>
                            </td>
                          </tr>
                        ))}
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
