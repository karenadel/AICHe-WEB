import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  submitMemberReportDraft,
  getMemberProfileData,
} from '../../services/memberProfileService';
import { createMonthlyReportRequest, listMemberReportsRequest } from '../../services/pointsApi';
import '../../styles/pages/member/member-profile.css';

export default function MemberProfilePage() {
  useDocumentTitle('AIChE Member Profile');
  const { memberId } = useParams();
  const { currentUser, isQC, hasFullAccess } = useAuth();
  const [, setRefreshTick] = useState(0);

  const [reportMonth, setReportMonth] = useState('November 2026');
  const [reportFileName, setReportFileName] = useState('');
  const [reportMembershipId, setReportMembershipId] = useState('');
  const [reportError, setReportError] = useState('');
  const [backendReports, setBackendReports] = useState({ loading: false, error: '', items: [] });
  const [backendFileUrl, setBackendFileUrl] = useState('');
  const [backendMonth, setBackendMonth] = useState('November 2026');
  const [backendUploadPending, setBackendUploadPending] = useState(false);
  const [backendUploadError, setBackendUploadError] = useState('');
  const fileInputRef = useRef(null);

  const canUploadReport = isQC() || hasFullAccess();
  const isMemberViewingSelf = currentUser?.role === 'member' && !memberId;
  const backendSelfId = currentUser?.backendId && (!memberId || String(memberId) === String(currentUser.id))
    ? currentUser.backendId
    : null;

  useEffect(() => {
    let cancelled = false;
    if (!backendSelfId) {
      setBackendReports({ loading: false, error: '', items: [] });
      return undefined;
    }
    setBackendReports({ loading: true, error: '', items: [] });
    listMemberReportsRequest(backendSelfId)
      .then((items) => {
        if (!cancelled) {
          setBackendReports({ loading: false, error: '', items: Array.isArray(items) ? items : [] });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setBackendReports({
            loading: false,
            error: error?.message || 'Could not load backend monthly reports.',
            items: [],
          });
        }
      });
    return () => { cancelled = true; };
  }, [backendSelfId]);

  const {
    member,
    personal,
    memberships,
    chapterProgress,
    membershipProgress,
    unassignedActivities,
    points,
    progressItems,
    pointHistory,
    monthlyReports,
  } = getMemberProfileData(memberId, currentUser);

  const handleReportUpload = (event) => {
    event.preventDefault();
    if (!canUploadReport || !reportFileName.trim() || !reportMonth.trim()) return;
    const result = submitMemberReportDraft(member.id, {
      month: reportMonth, fileName: reportFileName, membershipId: reportMembershipId,
    }, currentUser?.email);
    if (!result.ok) {
      setReportError(result.error.message || 'The report could not be saved. Retry.');
      return;
    }
    setReportError('');
    setReportFileName(result.draft.fileName);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setRefreshTick((t) => t + 1);
  };

  const handleBackendReportUpload = async (event) => {
    event.preventDefault();
    if (backendUploadPending || !backendSelfId) return;
    setBackendUploadError('');
    const fileUrl = backendFileUrl.trim();
    const month = backendMonth.trim();
    if (!fileUrl || !month) {
      setBackendUploadError('File URL and month are required.');
      return;
    }
    setBackendUploadPending(true);
    try {
      const created = await createMonthlyReportRequest(backendSelfId, {
        file_url: fileUrl,
        month,
      });
      setBackendReports((prev) => ({
        loading: false,
        error: '',
        items: [created, ...(prev.items || [])],
      }));
      setBackendFileUrl('');
    } catch (error) {
      setBackendUploadError(
        error?.status === 403
          ? 'Your account is not allowed to upload monthly reports.'
          : error?.message || 'Could not upload the backend monthly report.',
      );
    } finally {
      setBackendUploadPending(false);
    }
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
              {memberships.length ? memberships.map(({ membership: m }) => <div className="committee-item" key={m.id}>
                <span>{m.status} · {m.position}</span>
                <strong>{m.committee}</strong>
                <small>{m.joinedAt || 'Start unknown'} — {m.endedAt || (m.status === 'Active' ? 'Present' : 'End unknown')}</small>
              </div>) : <p>No memberships recorded.</p>}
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
                <span>Chapter-wide points</span>
              </div>
              <p>{points.note}</p>
              {memberships.map(({ membership: m, total }) => <p key={m.id}>{m.committee} · {m.status} · {m.joinedAt || 'Unknown start'} — {total} points</p>)}
              {unassignedActivities.length > 0 && <p>{unassignedActivities.length} historical activities have no confirmed committee destination.</p>}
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
              {chapterProgress.map((item) => (
                <div key={item.id} className="progress-item">
                  <div className={`ring ${item.colorClass}`} style={{ '--progress': item.progress }}>
                    <span>{item.progress}%</span>
                  </div>
                  <strong>{item.label}</strong>
                  <small>{item.fraction}</small>
                </div>
              ))}
            </div>
            {membershipProgress.map(({ membership: m, metrics }) => <div key={m.id}>
              <h3>{m.committee} · {m.joinedAt || 'Unknown start'}</h3>
              {metrics.map((item) => <p key={item.label}>{item.label} · {item.fraction}</p>)}
            </div>)}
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
                <label>Report membership
                  <select value={reportMembershipId} onChange={(e) => setReportMembershipId(e.target.value)}>
                    <option value="">Chapter-wide</option>
                    {memberships.map(({ membership: m }) => <option key={m.id} value={m.id}>
                      {m.committee} · {m.joinedAt || 'Unknown start'} · {m.status}
                    </option>)}
                  </select>
                </label>
                {reportError && <p role="alert">{reportError}</p>}
                <button
                  type="submit"
                  className="view-button"
                  disabled={!reportFileName}
                >
                  <i className="fa-solid fa-upload"></i> Upload Report
                </button>
              </form>
            )}
            {backendSelfId && (
              <div className="backend-reports" style={{ marginBottom: '16px' }}>
                <h3>
                  Backend monthly reports{' '}
                  <span className="api-badge api-badge--backend">Backend</span>
                </h3>
                {canUploadReport && (
                  <form onSubmit={handleBackendReportUpload} style={{ marginBottom: 12 }}>
                    <p className="api-status api-status--info">
                      Upload a report URL through POST /api/reports/members/{backendSelfId}/monthly-report.
                      The backend has no file-upload endpoint, so provide an existing file URL.
                    </p>
                    <input
                      type="url"
                      required
                      placeholder="https://.../report.pdf"
                      aria-label="Backend report file URL"
                      value={backendFileUrl}
                      onChange={(e) => setBackendFileUrl(e.target.value)}
                      style={{ marginRight: 8, minWidth: 240 }}
                    />
                    <input
                      type="text"
                      required
                      placeholder="Month (e.g. November 2026)"
                      aria-label="Backend report month"
                      value={backendMonth}
                      onChange={(e) => setBackendMonth(e.target.value)}
                      style={{ marginRight: 8 }}
                    />
                    <button
                      type="submit"
                      className="view-button"
                      disabled={backendUploadPending}
                    >
                      <i className="fa-solid fa-upload"></i>{' '}
                      {backendUploadPending ? 'Uploading…' : 'Upload URL'}
                    </button>
                    {backendUploadError && (
                      <p role="alert" className="api-status api-status--error">
                        {backendUploadError}
                      </p>
                    )}
                  </form>
                )}
                {backendReports.loading && (
                  <p className="api-status api-status--loading" role="status">
                    Loading backend reports…
                  </p>
                )}
                {backendReports.error && (
                  <p className="api-status api-status--error" role="alert">
                    {backendReports.error}
                  </p>
                )}
                {!backendReports.loading && !backendReports.error && backendReports.items.length === 0 && (
                  <p className="site-empty">No backend monthly reports yet.</p>
                )}
                {backendReports.items.map((report) => (
                  <div key={report.id} className="report-row">
                    <span>
                      {report.month}
                      <small style={{ display: 'block' }}>
                        Uploaded {String(report.uploaded_at || '').slice(0, 10)}
                      </small>
                    </span>
                    <span className="status completed">Backend</span>
                    <a
                      className="view-button"
                      href={report.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <i className="fa-solid fa-eye"></i> View
                    </a>
                  </div>
                ))}
              </div>
            )}

            <h3>
              Local report drafts{' '}
              <span className="api-badge api-badge--local">Local</span>
            </h3>
            <p className="api-status api-status--info">
              File uploads stay local because the backend has no upload endpoint to produce the
              required file_url.
            </p>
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
                      <small style={{ display: 'block' }}>{report.membershipId
                        ? (() => { const m = memberships.find((p) => p.membership.id === report.membershipId)?.membership;
                          return m ? `${m.committee} · ${m.joinedAt || 'Unknown start'}` : 'Membership unknown'; })()
                        : 'Chapter-wide / legacy report'}</small>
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
