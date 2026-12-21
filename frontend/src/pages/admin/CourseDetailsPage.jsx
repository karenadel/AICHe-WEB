import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import Footer from '../../components/footer/Footer';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { usePermissionGuard } from '../../hooks/usePermissionGuard';
import { getCourseDetailsById } from '../../services/coursesService';
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/course-details.css';

export default function CourseDetailsPage() {
  useDocumentTitle('Course Details — AICHE Cairo');
  const { can } = useAuth();
  const allowed = usePermissionGuard('view_courses');
  const [searchParams] = useSearchParams();

  if (!allowed) return null;

  const courseId = searchParams.get('id');
  const course = getCourseDetailsById(courseId);

  return (
    <div className="admin-layout-scope page-course-details">
      <Navbar />

      <main className="dashboard">
        <Link to="/admin/courses-workshops" className="back-link">
          ← Back to Courses
        </Link>

        {!course ? (
          <section className="dashboard__header">
            <span className="eyebrow">Course Details</span>
            <h1 id="courseTitle">Course not found</h1>
            <p id="courseDescription"></p>
          </section>
        ) : (
          <>
            <section className="dashboard__header">
              <span className="eyebrow">Course Details</span>
              <h1 id="courseTitle">{course.name}</h1>
              <p id="courseDescription">{course.description}</p>
            </section>

            <section className="course-info panel">
              <h2>Course Info</h2>
              <div className="course-info__grid">
                <div>
                  <span className="info-label">Instructor</span>
                  <p id="courseInstructor">{course.instructor}</p>
                </div>
                <div>
                  <span className="info-label">Level</span>
                  <p id="courseLevel">{course.level}</p>
                </div>
                <div>
                  <span className="info-label">Duration</span>
                  <p id="courseDuration">{course.duration}</p>
                </div>
                <div>
                  <span className="info-label">Students Enrolled</span>
                  <p id="courseStudents">{course.students}</p>
                </div>
              </div>
            </section>

            <section className="course-parts panel">
              <div className="course-parts__header">
                <h2>Course Parts</h2>
                {can('add_course') && (
                  <button type="button" className="action-btn" id="addPartBtn">
                    Add Part
                  </button>
                )}
              </div>
              <p className="course-parts__note">
                Parts are completed in sequence: Lecture → Task → Quiz → Final Exam.
              </p>
              <ol className="parts-list" id="partsList">
                {course.parts && course.parts.length > 0 ? (
                  course.parts.map((part, idx) => (
                    <li className="part-item" key={idx}>
                      <div className="part-item__label">
                        <span className="part-item__type">{part.type}</span>{' '}
                        <span className="part-item__title">{part.title}</span>
                      </div>
                      <span className="part-item__status">{part.status}</span>
                    </li>
                  ))
                ) : (
                  <li>No parts added yet.</li>
                )}
              </ol>
            </section>

            <section className="certificate-settings panel">
              <h2>Certificate Settings</h2>
              <p id="certificateStatus">
                {course.certificateEnabled
                  ? 'Certificate is enabled for this course — issued automatically on completion of the Final Exam.'
                  : 'Certificate is not yet configured for this course.'}
              </p>
            </section>
          </>
        )}
      </main>

      <Footer text="© 2026 AICHE Cairo Student Chapter" />
    </div>
  );
}
