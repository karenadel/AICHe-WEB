import Navbar from '../../components/navbar/Navbar';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { getStudentProfileData } from '../../services/studentProfileService';
import '../../styles/pages/student/student-profile.css';

export default function StudentProfilePage() {
  useDocumentTitle('Student Profile | AIChE Cairo University Chapter');
  const { currentUser } = useAuth();
  const { personal, enrolledCourses, completedCourses, events, certificates } =
    getStudentProfileData(currentUser);

  return (
    <div className="page-student-profile">
      <Navbar role="student" variant="new" />

      <main className="student-profile">
        <section className="panel personal-panel">
          <header className="panel-header">
            <i className="fa-solid fa-user"></i>
            <h2>Personal Details</h2>
          </header>
          <div className="personal-body">
            <div className="student-photo-wrap">
              <img className="student-photo" src={personal.photo} alt="Student profile photo" />
            </div>
            <div className="personal-info">
              <div className="info-row">
                <i className="fa-solid fa-user"></i>
                <span>Name</span>
                <strong>{personal.name}</strong>
              </div>
              <div className="info-row">
                <i className="fa-solid fa-user"></i>
                <span>Username</span>
                <strong>{personal.username}</strong>
              </div>
              <div className="info-row">
                <i className="fa-solid fa-envelope"></i>
                <span>Email</span>
                <strong>{personal.email}</strong>
              </div>
            </div>
          </div>
        </section>

        <div className="two-column">
          <section className="panel">
            <header className="panel-header">
              <i className="fa-solid fa-book-open"></i>
              <h2>Enrolled Courses</h2>
              <i className="fa-solid fa-chevron-right arrow"></i>
            </header>
            <div className="course-list">
              {enrolledCourses.map((course) => (
                <div key={course.id} className="course-row">
                  <div className={`course-icon ${course.iconWrapClass}`}>
                    <i className={course.iconClass}></i>
                  </div>
                  <div className="item-name">
                    <strong>{course.title}</strong>
                    <small>{course.code}</small>
                  </div>
                  <button type="button" className="view-course">
                    View Course <i className="fa-solid fa-angle-right"></i>
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <header className="panel-header">
              <i className="fa-solid fa-graduation-cap"></i>
              <h2>Completed Courses</h2>
              <i className="fa-solid fa-chevron-right arrow"></i>
            </header>
            <div className="completed-list">
              {completedCourses.map((course) => (
                <div key={course.id} className="completed-row">
                  <span className="check">
                    <i className="fa-solid fa-check"></i>
                  </span>
                  <div className="item-name">
                    <strong>{course.title}</strong>
                    <small>{course.code}</small>
                  </div>
                  <span className="completed-date">
                    <i className="fa-regular fa-calendar"></i> {course.completedOn}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <header className="panel-header">
              <i className="fa-regular fa-calendar-days"></i>
              <h2>Events</h2>
              <i className="fa-solid fa-chevron-right arrow"></i>
            </header>
            <div className="event-list">
              {events.map((ev) => (
                <div key={ev.id} className="event-row">
                  <div className="date-box">
                    <span>{ev.month}</span>
                    <strong>{ev.day}</strong>
                  </div>
                  <div className="item-name">
                    <strong>{ev.title}</strong>
                    <small>{ev.type}</small>
                  </div>
                  <span className="attended">{ev.status}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <header className="panel-header">
              <i className="fa-solid fa-award"></i>
              <h2>Certificates</h2>
              <i className="fa-solid fa-chevron-right arrow"></i>
            </header>
            <div className="certificate-grid">
              {certificates.map((cert) => (
                <article key={cert.id} className="certificate">
                  <div className="certificate-icon">
                    <i className="fa-regular fa-file-lines"></i>
                  </div>
                  <div className="certificate-info">
                    <strong>{cert.title}</strong>
                    <small>{cert.issuer}</small>
                    <small>{cert.date}</small>
                  </div>
                  <button type="button" className="download" aria-label={cert.ariaLabel}>
                    <i className="fa-solid fa-download"></i>
                  </button>
                </article>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
