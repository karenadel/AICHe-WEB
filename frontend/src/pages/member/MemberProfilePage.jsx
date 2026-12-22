import Navbar from '../../components/navbar/Navbar';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { memberProfileData } from '../../services/memberProfileService';
import '../../styles/pages/member/member-profile.css';

export default function MemberProfilePage() {
  useDocumentTitle('AIChE Member Profile');
  const { personal, committee, points, progressItems, pointHistory, monthlyReports } =
    memberProfileData;

  return (
    <div className="page-member-profile">
      <Navbar role="member" variant="new" />

      <main className="profile-page">
        <section className="top-grid">
          <article className="card personal-card">
            <header className="card-header">
              <span className="header-icon">
                <i className="fa-solid fa-user"></i>
              </span>
              <h2>Personal Information</h2>
              <button className="edit-button" type="button">
                <i className="fa-solid fa-pen"></i> Edit
              </button>
            </header>
            <div className="personal-content">
              <div className="avatar-column">
                <img className="avatar" src={personal.photo} alt="Member profile photo" />
                <div className="member-id">{personal.memberId}</div>
              </div>
              <div className="details">
                <div className="first-column">
                  <div className="detail-row">
                    <i className="fa-solid fa-user"></i>
                    <span className="field">Full Name</span>
                    <strong>{personal.fullName}</strong>
                  </div>
                  <div className="detail-row">
                    <i className="fa-solid fa-envelope"></i>
                    <span className="field">Email</span>
                    <strong>{personal.email}</strong>
                  </div>
                  <div className="detail-row">
                    <i className="fa-solid fa-phone"></i>
                    <span className="field">Phone</span>
                    <strong>{personal.phone}</strong>
                  </div>
                </div>

                <div className="second-column">
                  <div className="detail-row">
                    <i className="fa-solid fa-graduation-cap"></i>
                    <span className="field">University</span>
                    <strong>{personal.university}</strong>
                  </div>
                  <div className="detail-row">
                    <i className="fa-solid fa-graduation-cap"></i>
                    <span className="field">Major</span>
                    <strong>{personal.major}</strong>
                  </div>
                  <div className="detail-row">
                    <i className="fa-solid fa-users"></i>
                    <span className="field">Role</span>
                    <strong>{personal.role}</strong>
                  </div>
                </div>
              </div>
            </div>
          </article>

          <article className="card committee-card">
            <header className="card-header">
              <span className="header-icon">
                <i className="fa-solid fa-people-group"></i>
              </span>
              <h2>Committee Information</h2>
            </header>
            <div className="committee-content">
              <div className="committee-symbol">
                <i className="fa-solid fa-people-group"></i>
              </div>
              <div className="committee-item">
                <span>Committee</span>
                <strong>{committee.name}</strong>
              </div>
              <div className="committee-item">
                <span>Position</span>
                <strong>{committee.position}</strong>
              </div>
              <div className="committee-item">
                <span>Join Date</span>
                <strong>{committee.joinDate}</strong>
              </div>
            </div>
          </article>
        </section>

        <section className="middle-grid">
          <article className="card points-card">
            <header className="card-header">
              <span className="header-icon">
                <i className="fa-solid fa-star"></i>
              </span>
              <h2>Points &amp; Rewards</h2>
            </header>
            <div className="points-content">
              <div className="big-star">
                <i className="fa-solid fa-star"></i>
              </div>
              <div className="points-number">
                <strong>{points.total}</strong>
                <span>Total Points</span>
              </div>
              <p>{points.note}</p>
            </div>
          </article>

          <article className="card progress-card">
            <header className="card-header">
              <span className="header-icon">
                <i className="fa-solid fa-chart-simple"></i>
              </span>
              <h2>Progress Overview</h2>
            </header>
            <div className="progress-list">
              {progressItems.map((item) => (
                <div key={item.id} className="progress-item">
                  <div className={`ring ${item.colorClass}`} style={{ '--progress': item.progress }}>
                    <span>{item.progress}%</span>
                  </div>
                  <strong>{item.label}</strong>
                  <small>{item.fraction}</small>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="bottom-grid">
          <article className="card history-card">
            <header className="card-header">
              <span className="header-icon">
                <i className="fa-regular fa-clock"></i>
              </span>
              <h2>Point History</h2>
            </header>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Activity</th>
                    <th>Description</th>
                    <th>Points</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody>
                  {pointHistory.map((row) => (
                    <tr key={row.id}>
                      <td>{row.date}</td>
                      <td>{row.activity}</td>
                      <td>{row.description}</td>
                      <td className={row.pointsClass}>{row.points}</td>
                      <td>
                        <span className={`status ${row.statusClass}`}>{row.type}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <article className="card reports-card">
            <header className="card-header">
              <span className="header-icon">
                <i className="fa-solid fa-file-lines"></i>
              </span>
              <h2>Monthly Reports</h2>
            </header>
            <div className="reports-list">
              <div className="report-row report-heading">
                <span>Month</span>
                <span>Status</span>
                <span>View</span>
              </div>
              {monthlyReports.map((report) => (
                <div key={report.id} className="report-row">
                  <span>{report.month}</span>
                  <span className="status completed">{report.status}</span>
                  <button className="view-button" type="button" aria-label={report.ariaLabel}>
                    <i className="fa-solid fa-eye"></i> View
                  </button>
                </div>
              ))}
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}
