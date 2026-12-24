import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import Footer from '../../components/footer/Footer';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { usePermissionGuard } from '../../hooks/usePermissionGuard';
import {
  addCoursePart,
  completeCoursePart,
  deleteCoursePart,
  getCourseById,
} from '../../services/coursesService';
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/course-details.css';

export default function CourseDetailsPage() {
  useDocumentTitle('Course Details — AICHE Cairo');
  const { can } = useAuth();
  const allowed = usePermissionGuard('view_courses');
  const [searchParams] = useSearchParams();
  const courseId = searchParams.get('id');

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [partForm, setPartForm] = useState({
    title: '',
    type: 'lecture',
    order_index: 0,
    content_url: '',
  });
  const [partPending, setPartPending] = useState(false);
  const [partBusyId, setPartBusyId] = useState(null);
  const [partStatus, setPartStatus] = useState(null);

  const canManageParts = can('add_course') || can('add_course_part') || can('edit_course');

  useEffect(() => {
    let cancelled = false;
    if (!courseId) {
      setLoading(false);
      setCourse(null);
      return undefined;
    }
    setLoading(true);
    setError('');
    getCourseById(courseId)
      .then((data) => {
        if (!cancelled) setCourse(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setCourse(null);
          setError(err?.message || 'Could not load the course.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  const handleAddPart = async (event) => {
    event.preventDefault();
    if (partPending || !course) return;
    setPartStatus(null);
    if (!partForm.title.trim()) {
      setPartStatus({ type: 'error', message: 'Part title is required.' });
      return;
    }
    const order = Number(partForm.order_index);
    if (!Number.isInteger(order) || order < 0) {
      setPartStatus({ type: 'error', message: 'Order index must be a non-negative integer.' });
      return;
    }
    setPartPending(true);
    try {
      const created = await addCoursePart(course.id, {
        title: partForm.title.trim(),
        type: partForm.type,
        order_index: order,
        content_url: partForm.content_url.trim() || undefined,
      });
      setCourse((prev) => ({
        ...prev,
        parts: [...(prev.parts || []), created].sort(
          (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0),
        ),
      }));
      setPartForm({ title: '', type: 'lecture', order_index: order + 1, content_url: '' });
      setPartStatus({ type: 'success', message: `Part "${created.title}" added.` });
    } catch (err) {
      setPartStatus({ type: 'error', message: err?.message || 'Could not add the course part.' });
    } finally {
      setPartPending(false);
    }
  };

  const handleDeletePart = async (part) => {
    if (partBusyId !== null) return;
    if (!window.confirm(`Delete part "${part.title}"?`)) return;
    setPartStatus(null);
    setPartBusyId(part.id);
    try {
      await deleteCoursePart(course.id, part.id);
      setCourse((prev) => ({
        ...prev,
        parts: (prev.parts || []).filter((item) => item.id !== part.id),
      }));
      setPartStatus({ type: 'success', message: `Part "${part.title}" deleted.` });
    } catch (err) {
      setPartStatus({ type: 'error', message: err?.message || 'Could not delete the course part.' });
    } finally {
      setPartBusyId(null);
    }
  };

  const handleCompletePart = async (part) => {
    if (partBusyId !== null) return;
    setPartStatus(null);
    setPartBusyId(part.id);
    try {
      await completeCoursePart(course.id, part.id);
      setPartStatus({
        type: 'success',
        message: `Part "${part.title}" completed. Parts unlock sequentially and points/certificates are handled by the backend.`,
      });
    } catch (err) {
      setPartStatus({
        type: 'error',
        message: err?.message || 'Could not complete the course part. Complete earlier parts first.',
      });
    } finally {
      setPartBusyId(null);
    }
  };

  if (!allowed) return null;

  return (
    <div className="admin-layout-scope page-course-details">
      <Navbar />

      <main className="dashboard">
        <Link to="/admin/courses-workshops" className="back-link">
          ← Back to Courses
        </Link>

        {loading ? (
          <p className="api-status api-status--loading" role="status">
            Loading course details…
          </p>
        ) : error ? (
          <p className="api-status api-status--error" role="alert">
            {error}
          </p>
        ) : !course ? (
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
                  <p id="courseInstructor">{course.instructor || '—'}</p>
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
                <span className="api-badge api-badge--backend">Backend</span>
              </div>
              <p className="course-parts__notes course-parts__note">
                Parts are completed in sequence: Lecture → Task → Quiz → Final Exam.
              </p>
              <ol className="parts-list" id="partsList">
                {course.parts && course.parts.length > 0 ? (
                  course.parts.map((part) => (
                    <li className="part-item" key={part.id}>
                      <div className="part-item__label">
                        <span className="part-item__type">{part.type}</span>{' '}
                        <span className="part-item__title">{part.title}</span>
                      </div>
                      <span className="part-item__status">
                        Order {(part.orderIndex ?? 0) + 1}
                        {part.contentUrl ? (
                          <>
                            {' · '}
                            <a href={part.contentUrl} target="_blank" rel="noopener noreferrer">
                              Material ↗
                            </a>
                          </>
                        ) : (
                          ''
                        )}
                      </span>
                      <span className="part-item__actions" style={{ marginLeft: 10 }}>
                        <button
                          type="button"
                          className="action-btn"
                          disabled={partBusyId !== null}
                          onClick={() => handleCompletePart(part)}
                        >
                          Complete
                        </button>
                        {canManageParts && (
                          <button
                            type="button"
                            className="action-btn"
                            disabled={partBusyId !== null}
                            onClick={() => handleDeletePart(part)}
                            style={{ marginLeft: 6 }}
                          >
                            Delete
                          </button>
                        )}
                      </span>
                    </li>
                  ))
                ) : (
                  <li>No parts added yet.</li>
                )}
              </ol>

              {partStatus && (
                <p className={`api-status api-status--${partStatus.type}`} role="status">
                  {partStatus.message}
                </p>
              )}

              {canManageParts && (
                <form className="part-add-form" onSubmit={handleAddPart} style={{ marginTop: 16 }}>
                  <h3>Add course part</h3>
                  <div className="course-info__grid">
                    <label>
                      Title
                      <input
                        type="text"
                        required
                        value={partForm.title}
                        onChange={(e) => setPartForm((prev) => ({ ...prev, title: e.target.value }))}
                        placeholder="Part title"
                      />
                    </label>
                    <label>
                      Type
                      <select
                        value={partForm.type}
                        onChange={(e) => setPartForm((prev) => ({ ...prev, type: e.target.value }))}
                      >
                        <option value="lecture">Lecture</option>
                        <option value="task">Task</option>
                        <option value="quiz">Quiz</option>
                        <option value="final_exam">Final Exam</option>
                      </select>
                    </label>
                    <label>
                      Order index
                      <input
                        type="number"
                        min="0"
                        step="1"
                        required
                        value={partForm.order_index}
                        onChange={(e) =>
                          setPartForm((prev) => ({ ...prev, order_index: e.target.value }))
                        }
                      />
                    </label>
                    <label>
                      Content URL (optional)
                      <input
                        type="url"
                        value={partForm.content_url}
                        onChange={(e) =>
                          setPartForm((prev) => ({ ...prev, content_url: e.target.value }))
                        }
                        placeholder="https://..."
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="action-btn"
                    disabled={partPending}
                    style={{ marginTop: 10 }}
                  >
                    {partPending ? 'Adding…' : 'Add part'}
                  </button>
                </form>
              )}
            </section>

            <section className="certificate-settings panel">
              <h2>Certificate Settings</h2>
              <p id="certificateStatus">
                Certificate configuration is not included in the backend course contract.
              </p>
            </section>
          </>
        )}
      </main>

      <Footer text="© 2026 AICHE Cairo Student Chapter" />
    </div>
  );
}
