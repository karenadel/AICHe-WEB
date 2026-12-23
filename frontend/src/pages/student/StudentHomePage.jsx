import Navbar from '../../components/navbar/Navbar';
import Footer from '../../components/footer/Footer';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { getStudentHomeData } from '../../services/studentHomeService';
import '../../styles/pages/student/student-home.css';

export default function StudentHomePage() {
  useDocumentTitle('AIChE Student Home');
  const { currentUser } = useAuth();
  const {
    studentName,
    quickLinks,
    enrolledCourses,
    upcomingEvents,
    upcomingWorkshops,
    certificates,
  } = getStudentHomeData(currentUser);

  return (
    <div className="page-student-home">
      <Navbar role="student" variant="new" />

      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">WELCOME BACK</p>
            <h1>
              Good morning,
              <br />
              <strong>{studentName}</strong>
            </h1>
            <p>
              Stay connected, learn, and be part of
              <br /> AIChE Cairo University Chapter.
            </p>
            <a className="cta" href="#events">
              Explore Upcoming Events <i className="fa-solid fa-arrow-right"></i>
            </a>
          </div>
          <div className="hero-photo"></div>
          <div className="ribbon"></div>
        </section>

        <section className="quick-links">
          {quickLinks.map((item) => (
            <a key={item.id} className={`quick ${item.colorClass}`} href={item.href}>
              <span>
                <i className={item.iconClass}></i>
              </span>
              <div>
                <b>{item.title}</b>
                <small>
                  {item.line1}
                  <br />
                  {item.line2}
                </small>
              </div>
              <i className="fa-solid fa-chevron-right arrow"></i>
            </a>
          ))}
        </section>

        <section className="dashboard">
          <section className="panel" id="courses">
            <div className="panel-title">
              <h2>
                <i className="fa-solid fa-book-open"></i> Enrolled Courses
              </h2>
              <a href="#" onClick={(e) => e.preventDefault()}>
                View All <i className="fa-solid fa-arrow-right"></i>
              </a>
            </div>
            <div className="courses">
              {enrolledCourses.map((course) => (
                <article key={course.id} className="course">
                  <span className={`course-icon ${course.iconWrapClass}`}>
                    <i className={course.iconClass}></i>
                  </span>
                  <div className="course-name">
                    <b>{course.title}</b>
                    <small>{course.code}</small>
                  </div>
                  <div className="track">
                    <i
                      className={`progress ${course.progressClass}`.trim()}
                      style={{ width: `${course.percent}%` }}
                    ></i>
                  </div>
                  <b className="percent">{course.percent}%</b>
                  <span className={`status ${course.statusClass}`}>{course.statusText}</span>
                </article>
              ))}
            </div>
          </section>

          <section className="panel" id="events">
            <div className="panel-title">
              <h2>
                <i className="fa-regular fa-calendar-days"></i> Upcoming Events
              </h2>
              <a href="#" onClick={(e) => e.preventDefault()}>
                View All <i className="fa-solid fa-arrow-right"></i>
              </a>
            </div>
            <div className="events">
              {upcomingEvents.map((ev) => (
                <article key={ev.id} className="event">
                  <img src={ev.image} alt={ev.alt} />
                  <div className="event-info">
                    <b>{ev.title}</b>
                    <small>
                      <i className="fa-solid fa-location-dot"></i> {ev.location}
                    </small>
                    <small>
                      <i className="fa-regular fa-clock"></i> {ev.time}
                    </small>
                  </div>
                  <time>
                    <small>{ev.month}</small>
                    <b>{ev.day}</b>
                  </time>
                  <i className="fa-solid fa-chevron-right event-arrow"></i>
                </article>
              ))}
            </div>
          </section>

          <section className="panel" id="workshops">
            <div className="panel-title">
              <h2>
                <i className="fa-solid fa-people-group"></i> Upcoming Workshops
              </h2>
              <a href="#" onClick={(e) => e.preventDefault()}>
                View All <i className="fa-solid fa-arrow-right"></i>
              </a>
            </div>
            <div className="events workshop-list">
              {upcomingWorkshops.map((ws) => (
                <article key={ws.id} className="event">
                  <img src={ws.image} alt={ws.alt} />
                  <div className="event-info">
                    <b>{ws.title}</b>
                    <small>
                      <i className="fa-solid fa-location-dot"></i> {ws.location}
                    </small>
                    <small>
                      <i className="fa-regular fa-clock"></i> {ws.time}
                    </small>
                  </div>
                  <time>
                    <small>{ws.month}</small>
                    <b>{ws.day}</b>
                  </time>
                  <i className="fa-solid fa-chevron-right event-arrow"></i>
                </article>
              ))}
            </div>
          </section>
        </section>

        <section className="panel certificates">
          <div className="panel-title">
            <h2>
              <i className="fa-solid fa-award"></i> My Certificates
            </h2>
            <a href="#" onClick={(e) => e.preventDefault()}>
              View All <i className="fa-solid fa-arrow-right"></i>
            </a>
          </div>
          <div className="certificate-list">
            {certificates.map((cert) => (
              <article key={cert.id} className="certificate">
                <span>
                  <i className="fa-regular fa-file-lines"></i>
                </span>
                <div>
                  <b>{cert.title}</b>
                  <small>{cert.issuer}</small>
                  <small>{cert.date}</small>
                </div>
                <button type="button" aria-label="Download certificate">
                  <i className="fa-solid fa-download"></i>
                </button>
              </article>
            ))}
          </div>
        </section>
      </main>

      <Footer variant="site" homeTo="/student" />
    </div>
  );
}
