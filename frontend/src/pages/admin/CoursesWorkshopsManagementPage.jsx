import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import Footer from '../../components/footer/Footer';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useModalEscape } from '../../hooks/useModalEscape';
import { usePermissionGuard } from '../../hooks/usePermissionGuard';
import {
  DEFAULT_COURSE_IMAGE,
  createCourse,
  deleteCourse,
  listCourses,
  updateCourse,
} from '../../services/coursesService';
import {
  DEFAULT_WORKSHOP_IMAGE,
  createWorkshop,
  deleteWorkshop,
  listWorkshops,
  updateWorkshop,
} from '../../services/workshopsService';
import '../../styles/components/admin-layout.css';
import '../../styles/pages/admin/courses-workshops-management.css';

export default function CoursesWorkshopsManagementPage() {
  useDocumentTitle('Courses & Workshops Management — AICHE Cairo');
  const { can } = useAuth();
  const canViewCourses = usePermissionGuard('view_courses');
  const canViewWorkshops = can('view_workshops');

  // Backend-managed courses & workshops
  const [courses, setCourses] = useState([]);
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionStatus, setActionStatus] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError('');
      try {
        const [nextCourses, nextWorkshops] = await Promise.all([
          listCourses(),
          listWorkshops(),
        ]);
        if (cancelled) return;
        setCourses(nextCourses);
        setWorkshops(nextWorkshops);
      } catch (error) {
        if (!cancelled) setLoadError(error?.message || 'Could not load courses and workshops.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // Courses state
  const [courseSearch, setCourseSearch] = useState('');
  const [openCourseMenuId, setOpenCourseMenuId] = useState(null);
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [courseForm, setCourseForm] = useState({
    name: '',
    description: '',
    instructor: '',
    level: 'Beginner',
    duration: '',
    image: '',
  });
  const courseNameRef = useRef(null);

  // Workshops state
  const [workshopSearch, setWorkshopSearch] = useState('');
  const [openWorkshopMenuId, setOpenWorkshopMenuId] = useState(null);
  const [workshopModalOpen, setWorkshopModalOpen] = useState(false);
  const [editingWorkshopId, setEditingWorkshopId] = useState(null);
  const [workshopForm, setWorkshopForm] = useState({
    name: '',
    description: '',
    instructor: '',
    image: '',
  });
  const workshopNameRef = useRef(null);

  // Close dropdown menus when clicking outside
  useEffect(() => {
    const handleDocumentClick = (event) => {
      if (!event.target.closest('.course-card__menu')) {
        setOpenCourseMenuId(null);
        setOpenWorkshopMenuId(null);
      }
    };
    document.addEventListener('click', handleDocumentClick);
    return () => document.removeEventListener('click', handleDocumentClick);
  }, []);

  // Body scroll lock when either modal is open
  useEffect(() => {
    if (courseModalOpen || workshopModalOpen) {
      document.body.classList.add('modal-open');
    } else {
      document.body.classList.remove('modal-open');
    }
    return () => document.body.classList.remove('modal-open');
  }, [courseModalOpen, workshopModalOpen]);

  const closeCourseModal = () => {
    setCourseModalOpen(false);
    setEditingCourseId(null);
    setCourseForm({
      name: '',
      description: '',
      instructor: '',
      level: 'Beginner',
      duration: '',
      image: '',
    });
  };

  const closeWorkshopModal = () => {
    setWorkshopModalOpen(false);
    setEditingWorkshopId(null);
    setWorkshopForm({
      name: '',
      description: '',
      instructor: '',
      image: '',
    });
  };

  useModalEscape(courseModalOpen, closeCourseModal);
  useModalEscape(workshopModalOpen, closeWorkshopModal);

  if (!canViewCourses) return null;

  // Filtered lists
  const normalizedCourseQuery = courseSearch.trim().toLowerCase();
  const filteredCourses = courses.filter((course) =>
    [course.name, course.description, course.instructor, course.level].some((value) =>
      String(value || '').toLowerCase().includes(normalizedCourseQuery),
    ),
  );

  const normalizedWorkshopQuery = workshopSearch.trim().toLowerCase();
  const filteredWorkshops = workshops.filter((workshop) =>
    [workshop.name, workshop.description, workshop.instructor].some((value) =>
      String(value || '').toLowerCase().includes(normalizedWorkshopQuery),
    ),
  );

  // Course actions
  const openCourseModal = (course = null) => {
    if (!can(course ? 'edit_course' : 'add_course')) {
      alert(`You don't have permission to ${course ? 'edit' : 'add'} courses.`);
      return;
    }
    setOpenCourseMenuId(null);
    setEditingCourseId(course ? course.id : null);
    setCourseForm({
      name: course?.name || '',
      description: course?.description || '',
      instructor: course?.instructor || '',
      level: course?.level || 'Beginner',
      duration: course?.duration || '',
      image: course?.image || '',
    });
    setCourseModalOpen(true);
    setTimeout(() => courseNameRef.current?.focus(), 0);
  };

  const handleCourseSubmit = async (event) => {
    event.preventDefault();
    const name = courseForm.name.trim();
    const description = courseForm.description.trim();
    const instructor = courseForm.instructor.trim();
    if (!name || !description || !instructor) {
      alert('Please complete the course title, description, and instructor.');
      return;
    }

    try {
      if (editingCourseId !== null) {
        if (!can('edit_course')) {
          alert("You don't have permission to edit courses.");
          return;
        }
        const saved = await updateCourse(editingCourseId, courseForm);
        setCourses((prev) =>
          prev.map((item) => (String(item.id) === String(saved.id) ? saved : item)),
        );
        setActionStatus({ type: 'success', message: `Course "${saved.name}" updated.` });
      } else {
        if (!can('add_course')) {
          alert("You don't have permission to add courses.");
          return;
        }
        const created = await createCourse(courseForm);
        setCourses((prev) => [...prev, created]);
        setActionStatus({ type: 'success', message: `Course "${created.name}" created.` });
      }
      closeCourseModal();
    } catch (error) {
      setActionStatus({ type: 'error', message: error?.message || 'Could not save the course.' });
    }
  };

  const handleDeleteCourse = async (id) => {
    if (!can('delete_course')) {
      alert("You don't have permission to delete courses.");
      return;
    }
    const course = courses.find((item) => String(item.id) === String(id));
    if (!course) {
      alert('Course not found.');
      return;
    }
    if (!window.confirm(`Delete "${course.name}"? This cannot be undone.`)) return;
    try {
      await deleteCourse(id);
      setCourses((prev) => prev.filter((item) => String(item.id) !== String(id)));
      setOpenCourseMenuId(null);
      setActionStatus({ type: 'success', message: `Course "${course.name}" deleted.` });
    } catch (error) {
      setActionStatus({ type: 'error', message: error?.message || 'Could not delete the course.' });
    }
  };

  // Workshop actions
  const openWorkshopModal = (workshop = null) => {
    if (!can(workshop ? 'edit_workshop' : 'add_workshop')) {
      alert(`You don't have permission to ${workshop ? 'edit' : 'add'} workshops.`);
      return;
    }
    setOpenWorkshopMenuId(null);
    setEditingWorkshopId(workshop ? workshop.id : null);
    setWorkshopForm({
      name: workshop?.name || '',
      description: workshop?.description || '',
      instructor: workshop?.instructor || '',
      image: workshop?.image || '',
    });
    setWorkshopModalOpen(true);
    setTimeout(() => workshopNameRef.current?.focus(), 0);
  };

  const handleWorkshopSubmit = async (event) => {
    event.preventDefault();
    const name = workshopForm.name.trim();
    const description = workshopForm.description.trim();
    const instructor = workshopForm.instructor.trim();
    if (!name || !description || !instructor) {
      alert('Please complete the workshop title, description, and instructor.');
      return;
    }

    try {
      if (editingWorkshopId !== null) {
        if (!can('edit_workshop')) {
          alert("You don't have permission to edit workshops.");
          return;
        }
        const saved = await updateWorkshop(editingWorkshopId, workshopForm);
        setWorkshops((prev) =>
          prev.map((item) => (String(item.id) === String(saved.id) ? saved : item)),
        );
        setActionStatus({ type: 'success', message: `Workshop "${saved.name}" updated.` });
      } else {
        if (!can('add_workshop')) {
          alert("You don't have permission to add workshops.");
          return;
        }
        const created = await createWorkshop(workshopForm);
        setWorkshops((prev) => [...prev, created]);
        setActionStatus({ type: 'success', message: `Workshop "${created.name}" created.` });
      }
      closeWorkshopModal();
    } catch (error) {
      setActionStatus({ type: 'error', message: error?.message || 'Could not save the workshop.' });
    }
  };

  const handleDeleteWorkshop = async (id) => {
    if (!can('delete_workshop')) {
      alert("You don't have permission to delete workshops.");
      return;
    }
    const workshop = workshops.find((item) => String(item.id) === String(id));
    if (!workshop) {
      alert('Workshop not found.');
      return;
    }
    if (!window.confirm(`Delete "${workshop.name}"? This cannot be undone.`)) return;
    try {
      await deleteWorkshop(id);
      setWorkshops((prev) => prev.filter((item) => String(item.id) !== String(id)));
      setOpenWorkshopMenuId(null);
      setActionStatus({ type: 'success', message: `Workshop "${workshop.name}" deleted.` });
    } catch (error) {
      setActionStatus({ type: 'error', message: error?.message || 'Could not delete the workshop.' });
    }
  };

  return (
    <div className="admin-layout-scope page-courses-workshops">
      <Navbar />

      <main className="dashboard">
        <section className="dashboard__header">
          <span className="eyebrow">Manage Content</span>
          <h1>Courses &amp; Workshops</h1>
          <p>Create and manage courses and workshops for your committee.</p>
        </section>

        {loading && (
          <p className="api-status api-status--loading" role="status" aria-live="polite">
            Loading courses and workshops from the backend…
          </p>
        )}
        {loadError && (
          <p className="api-status api-status--error" role="alert">
            {loadError}
          </p>
        )}
        {actionStatus && (
          <p className={`api-status api-status--${actionStatus.type}`} role="status">
            {actionStatus.message}
          </p>
        )}

        <section className="management-section courses-section">
          <div className="page-header">
            <div>
              <span className="section-eyebrow">Course Management</span>
              <h2>Courses</h2>
              <p>Create and manage courses and their enrolled students.</p>
            </div>

            {can('add_course') && (
              <button
                type="button"
                className="action-btn"
                id="addCourseBtn"
                onClick={() => openCourseModal()}
              >
                + Add Course
              </button>
            )}
          </div>

          <div className="page-toolbar">
            <label className="search-field">
              <span className="search-field__icon" aria-hidden="true">
                ⌕
              </span>
              <input
                type="search"
                id="courseSearch"
                placeholder="Search courses..."
                aria-label="Search courses"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
              />
            </label>
          </div>

          <section className="courses-grid" id="coursesGrid">
            {loading ? (
              <p className="grid-empty">Loading courses…</p>
            ) : filteredCourses.length > 0 ? (
              filteredCourses.map((course) => {
                const isMenuOpen = String(openCourseMenuId) === String(course.id);
                return (
                  <article className="course-card" key={course.id}>
                    <img
                      className="course-card__image"
                      src={course.image || DEFAULT_COURSE_IMAGE}
                      alt={course.name}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_COURSE_IMAGE;
                      }}
                    />
                    <div className="course-card__body">
                      <div className="course-card__meta">
                        <span className="level-pill">{course.level || 'All levels'}</span>
                        <span>{course.duration || 'Self-paced'}</span>
                      </div>
                      <h3 className="course-card__name">{course.name}</h3>
                      <p className="course-card__description">
                        {course.description || 'No description provided.'}
                      </p>
                      <p className="course-card__students">
                        {Number(course.students) || 0} students
                        {course.instructor ? ` · ${course.instructor}` : ''}
                      </p>
                      <div className="course-card__footer">
                        <Link
                          className="course-card__view"
                          to={`/admin/course-details?id=${encodeURIComponent(course.id)}`}
                        >
                          View Details
                        </Link>
                        <div className="course-card__menu">
                          <button
                            type="button"
                            className="course-card__menu-btn"
                            aria-label={`Actions for ${course.name}`}
                            aria-expanded={isMenuOpen}
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenWorkshopMenuId(null);
                              setOpenCourseMenuId(isMenuOpen ? null : course.id);
                            }}
                          >
                            ⋮
                          </button>
                          <div
                            className={`course-card__menu-dropdown${isMenuOpen ? ' is-open' : ''}`}
                            id={`course-menu-${course.id}`}
                          >
                            {can('edit_course') && (
                              <button
                                type="button"
                                onClick={() => openCourseModal(course)}
                              >
                                Edit
                              </button>
                            )}
                            {can('delete_course') && (
                              <button
                                type="button"
                                className="danger"
                                onClick={() => handleDeleteCourse(course.id)}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <p className="grid-empty">
                {courses.length
                  ? 'No courses match your search.'
                  : 'No courses yet. Add your first course.'}
              </p>
            )}
          </section>
        </section>

        {canViewWorkshops && (
          <>
            <div className="management-divider">
              <span>Workshops</span>
            </div>

            <section className="management-section workshops-section">
              <div className="page-header">
                <div>
                  <span className="section-eyebrow">Workshop Management</span>
                  <h2>Workshops</h2>
                  <p>Manage workshops and their sessions.</p>
                </div>

                {can('add_workshop') && (
                  <button
                    type="button"
                    className="action-btn"
                    id="addWorkshopBtn"
                    onClick={() => openWorkshopModal()}
                  >
                    + Add Workshop
                  </button>
                )}
              </div>

              <div className="page-toolbar">
                <label className="search-field">
                  <span className="search-field__icon" aria-hidden="true">
                    ⌕
                  </span>
                  <input
                    type="search"
                    id="workshopSearch"
                    placeholder="Search workshops..."
                    aria-label="Search workshops"
                    value={workshopSearch}
                    onChange={(e) => setWorkshopSearch(e.target.value)}
                  />
                </label>
                <span className="workshop-count" id="workshopCount">
                  {filteredWorkshops.length} Workshop
                  {filteredWorkshops.length === 1 ? '' : 's'}
                </span>
              </div>

              <section
                className="courses-grid workshops-grid"
                id="workshopsGrid"
                aria-live="polite"
              >
                {loading ? (
                  <p className="grid-empty">Loading workshops…</p>
                ) : filteredWorkshops.map((workshop) => {
                  const isMenuOpen = String(openWorkshopMenuId) === String(workshop.id);
                  const sessionNum = Number(workshop.sessionsCount ?? workshop.sessions ?? 0) || 0;
                  return (
                    <article className="course-card workshop-card" key={workshop.id}>
                      <img
                        className="course-card__image"
                        src={workshop.image || DEFAULT_WORKSHOP_IMAGE}
                        alt={workshop.name}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.src = DEFAULT_WORKSHOP_IMAGE;
                        }}
                      />
                      <div className="course-card__body">
                        <div className="course-card__meta">
                          <span className="level-pill">Workshop</span>
                          <span>
                            {sessionNum} session{sessionNum === 1 ? '' : 's'}
                          </span>
                        </div>
                        <h3 className="course-card__name">{workshop.name}</h3>
                        <p className="course-card__description">
                          {workshop.description || 'No description provided.'}
                        </p>
                        <p className="course-card__students">
                          {workshop.instructor || 'Speaker to be announced'}
                        </p>
                        <div className="course-card__footer">
                          <Link
                            className="course-card__view"
                            to={`/admin/workshop-details?id=${encodeURIComponent(workshop.id)}`}
                          >
                            View Details
                          </Link>
                          <div className="course-card__menu">
                            <button
                              type="button"
                              className="course-card__menu-btn"
                              aria-label={`Actions for ${workshop.name}`}
                              aria-expanded={isMenuOpen}
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenCourseMenuId(null);
                                setOpenWorkshopMenuId(isMenuOpen ? null : workshop.id);
                              }}
                            >
                              ⋮
                            </button>
                            <div
                              className={`course-card__menu-dropdown${isMenuOpen ? ' is-open' : ''}`}
                              id={`workshop-menu-${workshop.id}`}
                            >
                              {can('edit_workshop') && (
                                <button
                                  type="button"
                                  onClick={() => openWorkshopModal(workshop)}
                                >
                                  Edit
                                </button>
                              )}
                              {can('delete_workshop') && (
                                <button
                                  type="button"
                                  className="danger"
                                  onClick={() => handleDeleteWorkshop(workshop.id)}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </section>

              {!loading && filteredWorkshops.length === 0 && (
                <div className="empty-state" id="emptyState">
                  <h3>No workshops found</h3>
                  <p>Try a different search, or add a workshop.</p>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* ADD / EDIT COURSE MODAL */}
      <div
        className="modal"
        id="courseModal"
        hidden={!courseModalOpen}
        aria-hidden={!courseModalOpen}
      >
        <div className="modal__overlay" onClick={closeCourseModal}></div>
        <div
          className="modal__content"
          role="dialog"
          aria-modal="true"
          aria-labelledby="courseModalTitle"
        >
          <div className="modal__header">
            <div>
              <span className="section-eyebrow">Course</span>
              <h2 id="courseModalTitle">
                {editingCourseId !== null ? 'Edit Course' : 'Add Course'}
              </h2>
            </div>
            <button
              type="button"
              className="modal__close"
              id="closeCourseModalBtn"
              aria-label="Close"
              onClick={closeCourseModal}
            >
              ×
            </button>
          </div>
          <form id="courseForm" onSubmit={handleCourseSubmit}>
            <div className="form-group">
              <label htmlFor="courseName">Course Title</label>
              <input
                ref={courseNameRef}
                id="courseName"
                name="courseName"
                required
                placeholder="Enter course title"
                value={courseForm.name}
                onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label htmlFor="courseDescription">Short Description</label>
              <textarea
                id="courseDescription"
                name="courseDescription"
                rows="4"
                required
                placeholder="Describe what students will learn"
                value={courseForm.description}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, description: e.target.value })
                }
              />
            </div>
            <div className="form-group">
              <label htmlFor="courseInstructor">Instructor</label>
              <input
                id="courseInstructor"
                name="courseInstructor"
                required
                placeholder="Enter instructor name"
                value={courseForm.instructor}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, instructor: e.target.value })
                }
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="courseLevel">Level</label>
                <select
                  id="courseLevel"
                  name="courseLevel"
                  value={courseForm.level}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, level: e.target.value })
                  }
                >
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                  <option>All levels</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="courseDuration">Duration</label>
                <input
                  id="courseDuration"
                  name="courseDuration"
                  placeholder="e.g. 6 weeks"
                  value={courseForm.duration}
                  onChange={(e) =>
                    setCourseForm({ ...courseForm, duration: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="courseImage">Image URL (optional)</label>
              <input
                id="courseImage"
                name="courseImage"
                type="url"
                placeholder="https://..."
                value={courseForm.image}
                onChange={(e) =>
                  setCourseForm({ ...courseForm, image: e.target.value })
                }
              />
            </div>
            <div className="modal__actions">
              <button
                type="button"
                className="action-btn action-btn--secondary"
                id="cancelCourseBtn"
                onClick={closeCourseModal}
              >
                Cancel
              </button>
              <button type="submit" className="action-btn">
                Save Course
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* ADD / EDIT WORKSHOP MODAL */}
      <div
        className="modal"
        id="workshopModal"
        hidden={!workshopModalOpen}
        aria-hidden={!workshopModalOpen}
      >
        <div className="modal__overlay" onClick={closeWorkshopModal}></div>
        <div
          className="modal__content"
          role="dialog"
          aria-modal="true"
          aria-labelledby="workshopModalTitle"
        >
          <div className="modal__header">
            <div>
              <span className="section-eyebrow"> Workshop </span>
              <h2 id="workshopModalTitle">
                {editingWorkshopId !== null ? 'Edit Workshop' : 'Add Workshop'}
              </h2>
            </div>
            <button
              type="button"
              className="modal__close"
              id="closeWorkshopModalBtn"
              aria-label="Close"
              onClick={closeWorkshopModal}
            >
              ×
            </button>
          </div>

          <form id="workshopForm" noValidate onSubmit={handleWorkshopSubmit}>
            <div className="form-group">
              <label htmlFor="workshopName"> Workshop Title </label>
              <input
                ref={workshopNameRef}
                type="text"
                id="workshopName"
                name="workshopName"
                placeholder="Enter workshop title"
                required
                value={workshopForm.name}
                onChange={(e) =>
                  setWorkshopForm({ ...workshopForm, name: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="workshopDescription"> Description </label>
              <textarea
                id="workshopDescription"
                name="workshopDescription"
                rows="5"
                placeholder="Enter workshop description"
                required
                value={workshopForm.description}
                onChange={(e) =>
                  setWorkshopForm({ ...workshopForm, description: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="workshopImage">Image URL (optional)</label>
              <input
                type="url"
                id="workshopImage"
                name="workshopImage"
                placeholder="https://..."
                value={workshopForm.image}
                onChange={(e) =>
                  setWorkshopForm({ ...workshopForm, image: e.target.value })
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="workshopInstructor"> Instructor / Speaker </label>
              <input
                type="text"
                id="workshopInstructor"
                name="workshopInstructor"
                placeholder="Enter instructor or speaker"
                required
                value={workshopForm.instructor}
                onChange={(e) =>
                  setWorkshopForm({ ...workshopForm, instructor: e.target.value })
                }
              />
            </div>

            <div className="modal__actions">
              <button
                type="button"
                className="action-btn action-btn--secondary"
                id="cancelWorkshopBtn"
                onClick={closeWorkshopModal}
              >
                Cancel
              </button>
              <button type="submit" className="action-btn">
                Save Workshop
              </button>
            </div>
          </form>
        </div>
      </div>

      <Footer text="© 2026 AICHE Cairo Student Chapter" />
    </div>
  );
}
