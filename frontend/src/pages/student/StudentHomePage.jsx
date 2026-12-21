import Navbar from '../../components/navbar/Navbar';
import Footer from '../../components/footer/Footer';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { mockStudentOverview } from '../../services/studentHomeService';
import '../../styles/pages/student/student-home.css';

export default function StudentHomePage() {
  useDocumentTitle('Student Home — AIChE Cairo');
  const { studentName, stats, continueLearning, upcomingEvents, workshops } = mockStudentOverview;

  return (
    <div className="page-student-home">
      <Navbar />

      <main>
        <section className="welcome">
          <span>WELCOME BACK</span>
          <h1>Good morning, {studentName}</h1>
          <p>Change today. Innovate tomorrow. Achieve together</p>
        </section>

        <section className="learning-overview">
          <div className="learning-overview_info">
            <h2>Learning Overview</h2>
            <p>Track your progress and stay on top of your learning journey.</p>
          </div>
          <div className="cards">
            <div className="Enrolled-Courses">
              <div className="Enrolled-Courses_icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M11.5265 21.0816L10.3204 20.1168C9.61902 19.5557 8.74758 19.25 7.84941 19.25H7.38104C5.97655 19.25 4.60349 19.6657 3.43488 20.4448C2.50095 21.0674 1.25 20.3979 1.25 19.2755V6.15248C1.25 5.49408 1.57905 4.87925 2.12687 4.51403L2.42391 4.31601C3.95558 3.29489 5.75524 2.75 7.59608 2.75C9.29734 2.75 10.9088 3.50297 12 4.80205C13.0912 3.50297 14.7027 2.75 16.4039 2.75C18.2448 2.75 20.0444 3.29489 21.5761 4.31601L21.8731 4.51403C22.4209 4.87925 22.75 5.49408 22.75 6.15248V19.2755C22.75 20.3979 21.499 21.0674 20.5651 20.4448C19.3965 19.6657 18.0234 19.25 16.619 19.25H16.1506C15.2524 19.25 14.381 19.5557 13.6796 20.1168L12.4735 21.0816C12.458 21.0943 12.442 21.1063 12.4254 21.1177C12.4083 21.1295 12.3907 21.1406 12.3725 21.151C12.1605 21.2723 11.8997 21.2839 11.6751 21.176C11.6597 21.1686 11.6446 21.1607 11.6298 21.1523C11.8414 21.2724 12.1012 21.2835 12.3249 21.176M3.25596 5.56408C4.54123 4.70723 6.05137 4.25 7.59608 4.25C8.88766 4.25 10.1092 4.83711 10.9161 5.84567L11.25 6.26309V18.9395C10.2839 18.1695 9.08503 17.75 7.84941 17.75H7.38104C5.73902 17.75 4.13248 18.2193 2.75 19.1008V6.15248C2.75 5.99561 2.8284 5.84912 2.95892 5.76211L3.25596 5.56408ZM12.75 18.9395C13.7161 18.1695 14.915 17.75 16.1506 17.75H16.619C18.261 17.75 19.8675 18.2193 21.25 19.1008V6.15248C21.25 5.99561 21.1716 5.84912 21.0411 5.76211L20.744 5.56408C19.4588 4.70723 17.9486 4.25 16.4039 4.25C15.1123 4.25 13.8908 4.83711 13.0839 5.84567L12.75 6.26309V18.9395Z"
                    fill="#108D84"
                  />
                </svg>
              </div>
              <div className="Courses_text">
                <h3>Enrolled Courses</h3>
                <p> {stats.enrolledCourses}</p>
              </div>
            </div>

            <div className="Completed-Courses">
              <div className="Completed-Courses_icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M16.0303 10.0303C16.3232 9.73744 16.3232 9.26256 16.0303 8.96967C15.7374 8.67678 15.2626 8.67678 14.9697 8.96967L10.5 13.4393L9.03033 11.9697C8.73744 11.6768 8.26256 11.6768 7.96967 11.9697C7.67678 12.2626 7.67678 12.7374 7.96967 13.0303L9.96967 15.0303C10.2626 15.3232 10.7374 15.3232 11.0303 15.0303L16.0303 10.0303Z"
                    fill="#B4C4A8"
                  />
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 1.25C6.06294 1.25 1.25 6.06294 1.25 12C1.25 17.9371 6.06294 22.75 12 22.75C17.9371 22.75 22.75 17.9371 22.75 12C22.75 6.06294 17.9371 1.25 12 1.25ZM2.75 12C2.75 6.89137 6.89137 2.75 12 2.75C17.1086 2.75 21.25 6.89137 21.25 12C21.25 17.1086 17.1086 21.25 12 21.25C6.89137 21.25 2.75 17.1086 2.75 12Z"
                    fill="#B4C4A8"
                  />
                </svg>
              </div>
              <div className="Completed_Courses_text">
                <h3>Completed Courses</h3>
                <p> {stats.completedCourses}</p>
              </div>
            </div>

            <div className="In-progress">
              <div className="In-progress_icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <g clipPath="url(#clip0_17007_17133)">
                    <path
                      d="M12.75 6C12.75 5.58579 12.4142 5.25 12 5.25C11.5858 5.25 11.25 5.58579 11.25 6V12C11.25 12.2586 11.3832 12.4989 11.6025 12.636L15.6025 15.136C15.9538 15.3555 16.4165 15.2488 16.636 14.8975C16.8555 14.5462 16.7488 14.0835 16.3975 13.864L12.75 11.5843V6Z"
                      fill="#E8722C"
                    />
                    <path
                      fillRule="evenodd"
                      clipRule="evenodd"
                      d="M12 0.25C5.51065 0.25 0.25 5.51065 0.25 12C0.25 18.4893 5.51065 23.75 12 23.75C18.4893 23.75 23.75 18.4893 23.75 12C23.75 5.51065 18.4893 0.25 12 0.25ZM1.75 12C1.75 6.33908 6.33908 1.75 12 1.75C17.6609 1.75 22.25 6.33908 22.25 12C22.25 17.6609 17.6609 22.25 12 22.25C6.33908 22.25 1.75 17.6609 1.75 12Z"
                      fill="#E8722C"
                    />
                  </g>
                  <defs>
                    <clipPath id="clip0_17007_17133">
                      <rect width="24" height="24" fill="#E8722C" />
                    </clipPath>
                  </defs>
                </svg>
              </div>
              <div className="In_progress_text">
                <h3>In Progress</h3>
                <p>{stats.inProgress}</p>
              </div>
            </div>

            <div className="Certificate">
              <div className="Certificate_icon">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M 19.3333 19.3333 C 18.2373 19.3333 17.2746 18.7973 16.6666 17.9813 V 23.3333 C 16.6666 23.6026 16.8293 23.8466 17.0786 23.9493 C 17.328 24.0546 17.6133 23.9959 17.8053 23.8053 L 19.3333 22.2773 L 20.8613 23.8053 C 20.9893 23.9333 21.1599 23.9999 21.3333 23.9999 C 21.4186 23.9999 21.5066 23.9839 21.5879 23.9493 C 21.8373 23.8466 21.9999 23.6026 21.9999 23.3333 V 17.9813 C 21.3919 18.7973 20.4293 19.3333 19.3333 19.3333 Z"
                    fill="#E8722C"
                  />
                  <path
                    d="M 13.6666 21.6666 H 5.6667 C 4.1933 21.6666 3 20.4733 3 19 V 5 C 3 3.5267 4.1933 2.3333 5.6667 2.3333 H 17 C 18.4733 2.3333 19.6666 3.5267 19.6666 5 V 8.6666"
                    stroke="#E8722C"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                  <path
                    d="M 7 7.6666 H 15.6666"
                    stroke="#E8722C"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                  <path
                    d="M 7 12 H 11"
                    stroke="#E8722C"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                  <path
                    d="M 7 16.3333 H 11"
                    stroke="#E8722C"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                  <path
                    d="M 19.3333 19.3333 C 21.1746 19.3333 22.6666 17.8409 22.6666 16 C 22.6666 14.159 21.1746 12.6666 19.3333 12.6666 C 17.492 12.6666 16 14.159 16 16 C 16 17.8409 17.492 19.3333 19.3333 19.3333 Z"
                    stroke="#E8722C"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </svg>
              </div>
              <div className="Certificate_text">
                <h3>Certificates</h3>
                <p>{stats.certificates}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="Container">
          <section className="continue-learning">
            <div className="learning-header">
              <div className="learning_info">
                <h2>Continue Learning</h2>
                <p>Pick up where you left off and keep making progress.</p>
              </div>
              <a href="#" className="view-all" onClick={(e) => e.preventDefault()}>
                View all
              </a>
            </div>
            <div className="course-card">
              <img src={continueLearning.image} alt="" />
              <div className="continue-learning_card">
                <h3>{continueLearning.title}</h3>
                <p>{continueLearning.progressText}</p>
                <button type="button">Continue Learning</button>
              </div>
            </div>
          </section>

          <section className="Events">
            <div className="event-header">
              <div className="event_info">
                <h2>Upcoming Events</h2>
                <p>Don&apos;t miss out on upcoming events and site visits.</p>
              </div>
              <a href="#" className="view-all" onClick={(e) => e.preventDefault()}>
                View all
              </a>
            </div>
            <div className="event-card">
              {upcomingEvents.map((ev) => (
                <div key={ev.id} className={ev.cardClass}>
                  <img src={ev.image} alt={ev.alt} />
                  <div className={ev.textClass}>
                    <h3>{ev.title}</h3>
                    <p> {ev.date} </p>
                    <p> {ev.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="workshops">
            <div className="workshop-header">
              <div className="workshop_info">
                <h2>My Workshops</h2>
                <p>Workshops you are registered in.</p>
              </div>
              <a href="#" className="view-all" onClick={(e) => e.preventDefault()}>
                View all
              </a>
            </div>
            <div className="workshop-card">
              {workshops.map((ws) => (
                <div key={ws.id} className={ws.cardClass}>
                  <h3>{ws.title}</h3>
                  <p>{ws.date}</p>
                </div>
              ))}
            </div>
          </section>
        </section>

        <section className="certificates">
          <div className="certificate_info">
            <div className="certificate_icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M 19.3333 19.3333 C 18.2373 19.3333 17.2746 18.7973 16.6666 17.9813 V 23.3333 C 16.6666 23.6026 16.8293 23.8466 17.0786 23.9493 C 17.328 24.0546 17.6133 23.9959 17.8053 23.8053 L 19.3333 22.2773 L 20.8613 23.8053 C 20.9893 23.9333 21.1599 23.9999 21.3333 23.9999 C 21.4186 23.9999 21.5066 23.9839 21.5879 23.9493 C 21.8373 23.8466 21.9999 23.6026 21.9999 23.3333 V 17.9813 C 21.3919 18.7973 20.4293 19.3333 19.3333 19.3333 Z"
                  fill="#E8722C"
                />
                <path
                  d="M 13.6666 21.6666 H 5.6667 C 4.1933 21.6666 3 20.4733 3 19 V 5 C 3 3.5267 4.1933 2.3333 5.6667 2.3333 H 17 C 18.4733 2.3333 19.6666 3.5267 19.6666 5 V 8.6666"
                  stroke="#E8722C"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <path
                  d="M 7 7.6666 H 15.6666"
                  stroke="#E8722C"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <path
                  d="M 7 12 H 11"
                  stroke="#E8722C"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <path
                  d="M 7 16.3333 H 11"
                  stroke="#E8722C"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                <path
                  d="M 19.3333 19.3333 C 21.1746 19.3333 22.6666 17.8409 22.6666 16 C 22.6666 14.159 21.1746 12.6666 19.3333 12.6666 C 17.492 12.6666 16 14.159 16 16 C 16 17.8409 17.492 19.3333 19.3333 19.3333 Z"
                  stroke="#E8722C"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </svg>
            </div>
            <div className="certificate_text">
              <h2>My Certificates</h2>
              <p>View and download your earned certificates.</p>
            </div>
          </div>

          <a href="#" className="view-all" onClick={(e) => e.preventDefault()}>
            View all
          </a>
        </section>
      </main>

      <Footer text=" footer" />
    </div>
  );
}
