import { useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  addMemberMonthlyReport,
  getMemberProfileData,
} from '../../services/memberProfileService';
import '../../styles/pages/member/member-profile.css';

export default function MemberProfilePage() {
  useDocumentTitle('AIChE Member Profile');
  const { memberId } = useParams();
  const { currentUser, isQC, hasFullAccess } = useAuth();
  const [, setRefreshTick] = useState(0);

  const [reportMonth, setReportMonth] = useState('November 2026');
  const [reportFileName, setReportFileName] = useState('');
  const fileInputRef = useRef(null);

  const canUploadReport = isQC() || hasFullAccess();
  const isMemberViewingSelf = currentUser?.role === 'member' && !memberId;

  const {
    member,
    personal,
    committee,
    points,
    progressItems,
    pointHistory,
    monthlyReports,
  } = getMemberProfileData(memberId, currentUser);

  const handleReportUpload = (event) => {
    event.preventDefault();
    if (!canUploadReport || !reportFileName.trim() || !reportMonth.trim()) return;
    addMemberMonthlyReport(member.id, {
      month: reportMonth,
      fileName: reportFileName,
      uploadedBy: currentUser?.email,
    });
    setReportFileName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setRefreshTick((t) => t + 1);
  };

  return (
    <div className="page-member-profile">
      <Navbar
        role={isMemberViewingSelf ? 'member' : undefined}
        variant={isMemberViewingSelf ? 'new' : undefined}
      />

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
                  {pointHistory.length > 0 ? (
                    pointHistory.map((row) => (
                      <tr key={row.id}>
                        <td>{row.date}</td>
                        <td>{row.activity}</td>
                        <td>{row.description}</td>
                        <td className={row.pointsClass}>{row.points}</td>
                        <td>
                          <span className={`status ${row.statusClass}`}>{row.type}</span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5}>No recorded point history yet.</td>
                    </tr>
                  )}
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
            {canUploadReport && (
              <form className="qc-report-upload" onSubmit={handleReportUpload}>
                <input
                  type="text"
                  placeholder="Month (e.g. November 2026)"
                  value={reportMonth}
                  onChange={(e) => setReportMonth(e.target.value)}
                  required
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    setReportFileName(f ? f.name : '');
                  }}
                />
                <button
                  type="submit"
                  className="view-button"
                  disabled={!reportFileName}
                >
                  <i className="fa-solid fa-upload"></i> Upload Report
                </button>
              </form>
            )}
            <div className="reports-list">
              <div className="report-row report-heading">
                <span>Month</span>
                <span>Status</span>
                <span>View</span>
              </div>
              {monthlyReports.length > 0 ? (
                monthlyReports.map((report) => (
                  <div key={report.id} className="report-row">
                    <span>
                      {report.month}
                      {report.fileName && (
                        <small style={{ display: 'block', fontSize: '10px', color: '#6b7280' }}>
                          {report.fileName}
                        </small>
                      )}
                    </span>
                    <span className="status completed">{report.status}</span>
                    <button
                      className="view-button"
                      type="button"
                      title={report.fileName || report.month}
                      onClick={() => {
                        if (report.fileName) {
                          alert(`Report file: ${report.fileName}`);
                        }
                      }}
                    >
                      <i className="fa-solid fa-eye"></i> View
                    </button>
                  </div>
                ))
              ) : (
                <div className="report-row">
                  <span>No monthly reports yet.</span>
                  <span></span>
                  <span></span>
                </div>
              )}
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}
