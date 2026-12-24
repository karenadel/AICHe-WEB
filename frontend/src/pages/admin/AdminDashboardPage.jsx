import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import Footer from '../../components/footer/Footer';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { quickActionsConfig } from '../../services/authService';
import { fetchDashboardStats, fetchRecentActivity } from '../../services/dashboardService';
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/dashboard.css';

export default function AdminDashboardPage() {
  useDocumentTitle('Admin Dashboard — AIChE Cairo');
  const { currentUser, can, isCommitteeAdmin, isPresident, isVP, isSecretary } = useAuth();

  let title = 'Admin Dashboard';
  let eyebrow = 'Administration';
  let description = 'Overview of AIChE activities, users, and content.';
  let roleLabel = 'Administrator';

  if (isCommitteeAdmin()) {
    title = `${currentUser.committee} Committee Dashboard`;
    eyebrow = `${currentUser.committee} Committee`;
    description = `Manage ${currentUser.committee} activities, sessions, tasks, and progress.`;
    roleLabel = 'Committee Admin';
  } else if (isPresident()) {
    eyebrow = 'Upper Management';
    roleLabel = 'President';
  } else if (isVP()) {
    eyebrow = 'Upper Management';
    roleLabel = 'Vice President';
  } else if (isSecretary()) {
    eyebrow = 'Upper Management';
    roleLabel = 'Secretary';
  }

  const [stats, setStats] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError('');
      try {
        const [nextStats, nextActivities] = await Promise.all([
          fetchDashboardStats(),
          fetchRecentActivity(),
        ]);
        if (cancelled) return;
        setStats(nextStats);
        setActivities(nextActivities);
      } catch (error) {
        if (cancelled) return;
        setLoadError(
          error?.status === 401
            ? 'Your session has expired. Please sign in again.'
            : error?.message || 'Could not load dashboard data from the backend.',
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const memberToolLinks = [
    {
      key: 'view_member_progress',
      label: 'Member Progress',
      detail: 'Review sessions, tasks, and points',
      to: '/admin/member-progress',
    },
    {
      key: 'view_attendance',
      label: 'Attendance',
      detail: 'Record attendance for each session',
      to: '/admin/attendance',
    },
    {
      key: 'view_points',
      label: 'Points',
      detail: 'Review totals and scoring settings',
      to: '/admin/points',
    },
  ].filter((item) => can(item.key));

  const visibleActions = quickActionsConfig.filter((action) => can(action.key));

  return (
    <div className="admin-layout-scope page-admin-dashboard">
      <Navbar />

      <main className="dashboard">
        <section className="dashboard__header welcome">
          <div className="welcome__content">
            <span className="eyebrow" id="dashboardEyebrow">
              {eyebrow}
            </span>
            <h1 id="dashboardTitle">{title}</h1>
            <p id="dashboardDescription">{description}</p>
          </div>

          <div className="welcome__user">
            <span className="welcome__role-label">Logged in as</span>
            <strong id="dashboardRole">{roleLabel}</strong>
          </div>
        </section>

        {(loading || loadError) && (
          <div className="api-status-stack">
            {loading && (
              <p className="api-status api-status--loading" role="status">
                Loading dashboard statistics…
              </p>
            )}
            {loadError && (
              <p className="api-status api-status--error" role="alert">
                {loadError}
              </p>
            )}
          </div>
        )}

        {memberToolLinks.length > 0 && (
          <section className="dashboard__section member-tools" id="memberTools">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Member Management</span>
                <h2>Progress, attendance &amp; points</h2>
              </div>
            </div>
            <nav
              className="member-tools__links"
              id="memberToolsLinks"
              aria-label="Member management pages"
            >
              {memberToolLinks.map((item) => (
                <Link key={item.key} className="member-tools__link" to={item.to}>
                  <span className="member-tools__label">{item.label}</span>
                  <span className="member-tools__detail">{item.detail}</span>
                  <span className="member-tools__arrow" aria-hidden="true">
                    →
                  </span>
                </Link>
              ))}
            </nav>
          </section>
        )}

        <section className="dashboard__section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Overview</span>
              <h2>Chapter Statistics</h2>
            </div>
          </div>

          <div className="dashboard__stats" id="statsGrid">
            {loading ? (
              <p className="activity-empty">Loading statistics…</p>
            ) : stats.length > 0 ? (
              stats.map((stat) => (
                <div className="stat-card" key={stat.label}>
                  <div className={`stat-icon ${stat.iconClass}`} aria-hidden="true"></div>
                  <div className="stat-text">
                    <h3>{stat.label}</h3>
                    <p>{stat.value}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="activity-empty">No statistics available.</p>
            )}
          </div>
        </section>

        <section className="dashboard__section dashboard__actions">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Actions</span>
              <h2>Quick Actions</h2>
            </div>
          </div>

          <div className="actions-grid" id="quickActions">
            {visibleActions.length > 0 ? (
              visibleActions.map((action) =>
                action.to === '#' ? (
                  <a
                    key={action.key}
                    href="#"
                    className="action-btn"
                    onClick={(e) => e.preventDefault()}
                  >
                    {action.label}
                  </a>
                ) : (
                  <Link key={action.key} to={action.to} className="action-btn">
                    {action.label}
                  </Link>
                ),
              )
            ) : (
              <p className="actions-empty">
                No quick actions are available for your account.
              </p>
            )}
          </div>
        </section>

        <section className="dashboard__section dashboard__activity">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Activity</span>
              <h2>Recent Activity</h2>
            </div>
          </div>

          <div className="activity-list" id="activityList">
            {loading ? (
              <p className="activity-empty">Loading recent activity…</p>
            ) : activities.length > 0 ? (
              activities.map((item, idx) => (
                <div key={item.id || idx} className={`activity-item activity-item--${item.type}`}>
                  <p className="activity-message">{item.message}</p>
                  <span className="activity-time">{item.created_at}</span>
                </div>
              ))
            ) : (
              <p className="activity-empty">No recent activity.</p>
            )}
          </div>
        </section>
      </main>

      <Footer text="© 2026 AIChE Cairo Student Chapter" />
    </div>
  );
}
