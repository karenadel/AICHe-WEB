import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Page, useStored } from './kit';
import { useAuth } from '../../context/AuthContext';
import { listCourses } from '../../services/coursesService';
import { listWorkshops } from '../../services/workshopsService';
import { createEventRequest, listEventsRequest, registerForEventRequest } from '../../services/eventsApi';

function getDateParts(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return null;
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return null;
  return { month: months[monthIndex], day: match[3] };
}

export function CatalogPage() {
  const [tab, setTab] = useState('All');
  const [open, setOpen] = useState(null);
  const [courses, setCourses] = useState([]);
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [enrolled, setEnrolled] = useStored('aiche.enrollments.v1', {});
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setLoadError('');
      try {
        const [nextCourses, nextWorkshops] = await Promise.all([listCourses(), listWorkshops()]);
        if (cancelled) return;
        setCourses(nextCourses);
        setWorkshops(nextWorkshops);
      } catch (error) {
        if (!cancelled) setLoadError(error?.message || 'Could not load the catalog.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const items = [
    ...(tab !== 'Workshops' ? courses.map((c) => ({ ...c, type: 'Course' })) : []),
    ...(tab !== 'Courses' ? workshops.map((w) => ({ ...w, type: 'Workshop' })) : []),
  ];
  const mine = enrolled[currentUser?.id] || [];
  const enroll = (id) => {
    if (!currentUser) return navigate('/auth', { state: { from: pathname } });
    return setEnrolled({ ...enrolled, [currentUser.id]: [...mine, id] });
  };
  return (
    <Page
      title="Workshops & Courses"
      eyebrow="LEARN WITH AIChE"
      description="Explore available courses and workshops, view details and enroll."
    >
      <div className="site-tabs" role="tablist" aria-label="Filter courses and workshops">
        {['All', 'Courses', 'Workshops'].map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={t === tab}
            className={t === tab ? 'on' : ''}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <p className="api-status api-status--info">
        Enrollment is saved in this browser only; the backend does not document an enrollment endpoint.
      </p>
      {loading && <p className="api-status api-status--loading" role="status">Loading catalog…</p>}
      {loadError && <p className="api-status api-status--error" role="alert">{loadError}</p>}
      {!loading && !loadError && items.length === 0 ? (
        <p className="site-empty">No courses or workshops are available yet.</p>
      ) : (
        <div className="site-grid site-grid--cards">
          {items.map((item) => {
            const id = `${item.type}-${item.id}`;
            const isCourse = item.type === 'Course';
            return (
              <article className="site-card" key={id}>
                <div className="site-card__media">
                  <img src={item.image} alt={item.name} loading="lazy" />
                  <span className={`site-badge ${isCourse ? 'site-badge--course' : 'site-badge--workshop'}`}>
                    {item.type}
                  </span>
                </div>
                <div className="site-card__body">
                  <h2>{item.name}</h2>
                  <p className="site-card__text">{item.description}</p>
                  {open === id && (
                    <div className="site-card__details">
                      <p>
                        <i className="fa-solid fa-user-tie"></i>
                        Instructor: {item.instructor || '—'}
                      </p>
                      <p>
                        <i className={isCourse ? 'fa-solid fa-signal' : 'fa-regular fa-calendar-days'}></i>
                        {isCourse
                          ? `${item.level}, ${item.duration}`
                          : `Sessions: ${Array.isArray(item.sessions) ? item.sessions.length : item.sessions}`}
                      </p>
                    </div>
                  )}
                  <div className="site-card__actions">
                    <button
                      type="button"
                      className="site-btn site-btn--secondary"
                      onClick={() => setOpen(open === id ? null : id)}
                    >
                      <i className={open === id ? 'fa-solid fa-chevron-up' : 'fa-solid fa-circle-info'}></i>
                      {open === id ? 'Hide details' : 'View details'}
                    </button>
                    <button
                      type="button"
                      className="site-btn site-btn--primary"
                      disabled={mine.includes(id)}
                      onClick={() => enroll(id)}
                    >
                      <i className={mine.includes(id) ? 'fa-solid fa-circle-check' : 'fa-solid fa-arrow-right'}></i>
                      {mine.includes(id) ? 'Enrolled' : 'Enroll'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Page>
  );
}

function mapEventFromApi(event) {
  return {
    id: event.id,
    type: event.type || 'Event',
    name: event.title || '',
    description: event.description || '',
    date: String(event.date || '').slice(0, 10),
    rawDate: event.date,
    deadline: event.registration_deadline ? String(event.registration_deadline).slice(0, 16) : '',
    place: event.location || '',
    status: event.status || null,
    createdByName: event.created_by_name || '',
  };
}

export function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [regs, setRegs] = useStored('aiche.eventRegs.v1', {});
  const [form, setForm] = useState({
    type: 'Event',
    name: '',
    description: '',
    date: '',
    deadline: '',
    place: '',
  });
  const { currentUser, can } = useAuth();
  const navigate = useNavigate();
  const mine = Array.isArray(regs[currentUser?.id]) ? regs[currentUser.id] : [];
  const today = new Date().toISOString().slice(0, 10);

  const loadEvents = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await listEventsRequest();
      setEvents(Array.isArray(data) ? data.map(mapEventFromApi) : []);
    } catch (error) {
      setLoadError(error?.message || 'Could not load events.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const register = async (id) => {
    if (!currentUser) return navigate('/auth', { state: { from: '/events' } });
    setActionError('');
    try {
      await registerForEventRequest(id);
      setRegs({ ...regs, [currentUser.id]: [...mine, id] });
    } catch (error) {
      setActionError(error?.message || 'Could not register for this event.');
    }
    return undefined;
  };

  const add = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setActionError('');
    setSubmitting(true);
    try {
      const date = new Date(`${form.date}T00:00:00`);
      const deadline = new Date(form.deadline);
      const created = await createEventRequest({
        type: form.type,
        title: form.name.trim(),
        description: form.description.trim(),
        date: date.toISOString(),
        location: form.place.trim(),
        registration_deadline: deadline.toISOString(),
      });
      setEvents((prev) => [...prev, mapEventFromApi(created)]);
      setForm({ ...form, name: '', description: '', date: '', deadline: '', place: '' });
    } catch (error) {
      setActionError(error?.message || 'Could not create the event.');
    } finally {
      setSubmitting(false);
    }
  };

  const field = (key, label, type = 'text') => (
    <label className="site-field">
      <span>{label}</span>
      <input
        required
        type={type}
        placeholder={label}
        aria-label={label}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </label>
  );

  return (
    <Page
      title="Events & Site Visits"
      eyebrow="GET INVOLVED"
      description="Stay up to date with upcoming chapter events and site visits."
    >
      {(can('add_event') || can('add_site_visit')) && (
        <form className="site-form-card" onSubmit={add}>
          <div className="site-form-card__head">
            <span className="site-form-card__icon">
              <i className="fa-solid fa-calendar-plus"></i>
            </span>
            <div>
              <h2>Add an entry</h2>
              <p>Create a new event or site visit.</p>
            </div>
          </div>
          <div className="site-inline-form__fields">
            <label className="site-field">
              <span>Type</span>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option>Event</option>
                <option>Site Visit</option>
              </select>
            </label>
            {field('name', 'Name')}
            {field('description', 'Description')}
            {field('date', 'Date', 'date')}
            {field('deadline', 'Registration Deadline', 'datetime-local')}
            {field('place', 'Place')}
            <button className="site-btn site-btn--primary" type="submit" disabled={submitting}>
              <i className="fa-solid fa-plus"></i> {submitting ? 'Adding…' : 'Add'}
            </button>
          </div>
        </form>
      )}
      {loading && <p className="api-status api-status--loading" role="status">Loading events…</p>}
      {loadError && <p className="api-status api-status--error" role="alert">{loadError}</p>}
      {actionError && <p className="api-status api-status--error" role="alert">{actionError}</p>}
      {!loading && !loadError && events.length === 0 && (
        <p className="site-empty">No events or site visits are available yet.</p>
      )}
      <div className="site-grid site-grid--events">
        {events.map((ev) => {
          const rawStatus = ev.status
            ? String(ev.status).toLowerCase()
            : ev.date < today
              ? 'finished'
              : 'upcoming';
          const status = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);
          const done = mine.includes(ev.id);
          const dateParts = getDateParts(ev.date);
          const isVisit = /visit/i.test(ev.type);
          const typeTone = isVisit ? 'visit' : 'event';
          const statusTone =
            rawStatus === 'upcoming' ? 'upcoming' : rawStatus === 'finished' ? 'finished' : 'closed';
          return (
            <article className="site-card site-event-card" key={ev.id}>
              <div className="site-event-card__top">
                <div className="site-event-date" aria-hidden="true">
                  {dateParts ? (
                    <>
                      <span>{dateParts.month}</span>
                      <strong>{dateParts.day}</strong>
                    </>
                  ) : (
                    <i className="fa-regular fa-calendar-days"></i>
                  )}
                </div>
                <div className="site-event-badges">
                  <span className={`site-badge site-badge--${typeTone}`}>{ev.type}</span>
                  <span className={`site-badge site-badge--${statusTone}`}>{status}</span>
                </div>
              </div>
              <div className="site-card__body">
                <h2>{ev.name}</h2>
                {ev.description && <p className="site-card__text">{ev.description}</p>}
                <ul className="site-event-meta">
                  <li>
                    <i className="fa-regular fa-calendar-days"></i>
                    <span>{ev.date}</span>
                  </li>
                  <li>
                    <i className="fa-solid fa-location-dot"></i>
                    <span>{ev.place}</span>
                  </li>
                </ul>
                <div className="site-card__actions">
                  <button
                    type="button"
                    className="site-btn site-btn--primary"
                    disabled={done || rawStatus !== 'upcoming'}
                    onClick={() => register(ev.id)}
                  >
                    <i className={done ? 'fa-solid fa-circle-check' : 'fa-solid fa-arrow-right'}></i>
                    {done ? 'Registered' : rawStatus === 'upcoming' ? 'Register' : status}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </Page>
  );
}

export function AboutPage() {
  const parts = {
    Vision: 'Add the chapter vision here.',
    Mission: 'Add the chapter mission here.',
    'What we do': 'Courses, workshops, events and site visits.',
    Activities: 'Learning, practice and networking.',
    Achievements: 'Add achievements here.',
  };
  const focusAreas = [
    { label: 'Courses', icon: 'fa-solid fa-graduation-cap', tone: 'orange' },
    { label: 'Workshops', icon: 'fa-solid fa-people-group', tone: 'yellow' },
    { label: 'Events', icon: 'fa-regular fa-calendar-days', tone: 'teal' },
    { label: 'Site visits', icon: 'fa-solid fa-location-dot', tone: 'purple' },
  ];
  return (
    <Page
      title="About AIChE"
      eyebrow="WHO WE ARE"
      description="Learn about the chapter, our vision and mission, and what we do."
    >
      <div className="site-grid site-grid--two">
        <section className="about-vm__card">
          <span className="site-icon-badge site-icon-badge--orange">
            <i className="fa-solid fa-eye"></i>
          </span>
          <h2>Vision</h2>
          <p>{parts.Vision}</p>
        </section>
        <section className="about-vm__card">
          <span className="site-icon-badge site-icon-badge--navy">
            <i className="fa-solid fa-bullseye"></i>
          </span>
          <h2>Mission</h2>
          <p>{parts.Mission}</p>
        </section>
      </div>

      <section className="about-what">
        <div className="about-what__media">
          <img
            src="/assets/images/AIChE Engineering Study Workspace.png"
            alt="AIChE students working together in a study workspace"
            loading="lazy"
          />
        </div>
        <div className="about-what__content">
          <p className="site-kicker">WHAT WE DO</p>
          <h2>What we do</h2>
          <p>{parts['What we do']}</p>
          <div className="about-focus-grid">
            {focusAreas.map((item) => (
              <div key={item.label} className={`about-focus about-focus--${item.tone}`}>
                <span className="about-focus__icon">
                  <i className={item.icon}></i>
                </span>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="site-grid site-grid--two">
        <section className="about-feature">
          <div className="about-feature__media">
            <img
              src="/assets/images/Sunlit Sustainable Study Workspace.png"
              alt="A sunlit study workspace"
              loading="lazy"
            />
          </div>
          <div className="about-feature__body">
            <span className="site-icon-badge site-icon-badge--teal">
              <i className="fa-solid fa-flask"></i>
            </span>
            <h2>Activities</h2>
            <p>{parts.Activities}</p>
          </div>
        </section>
        <section className="about-feature">
          <div className="about-feature__media">
            <img
              src="/assets/images/Brighter Futures Study Workspace.png"
              alt="A bright study workspace"
              loading="lazy"
            />
          </div>
          <div className="about-feature__body">
            <span className="site-icon-badge site-icon-badge--yellow">
              <i className="fa-solid fa-award"></i>
            </span>
            <h2>Achievements</h2>
            <p>{parts.Achievements}</p>
          </div>
        </section>
      </div>
    </Page>
  );
}

export function TeamPage() {
  const roles = ['President', 'Vice President', 'Secretary', 'Technical', 'Web Development', 'Marketing', 'OC', 'PR', 'QC'];
  const team = roles.map((role) => ({
    role,
    committee: ['President', 'Vice President', 'Secretary'].includes(role) ? 'Leadership' : role,
  }));
  return (
    <Page
      title="Team"
      eyebrow="OUR PEOPLE"
      description="Meet the students leading and supporting the chapter's committees."
    >
      <div className="site-grid site-grid--team">
        {team.map(({ role, committee }) => (
          <article className="site-card site-team-card" key={role}>
            <div className="site-team-photo" aria-hidden="true">
              <i className="fa-solid fa-user"></i>
            </div>
            <div className="site-card__body">
              <span className="site-badge site-badge--committee">{committee}</span>
              <h2>{role}</h2>
              <p className="site-team-name">Name to be added</p>
              <p className="site-card__text">Short bio to be added.</p>
            </div>
          </article>
        ))}
      </div>
    </Page>
  );
}

export function ContactPage() {
  const [sent, setSent] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    const d = new FormData(e.target);
    window.location.href = `mailto:info@aiche.org?subject=${encodeURIComponent(d.get('subject'))}&body=${encodeURIComponent(`${d.get('message')}\n\n${d.get('name')} <${d.get('email')}>`)}`;
    setSent(true);
  };
  return (
    <Page
      title="Contact Us"
      eyebrow="GET IN TOUCH"
      description="Have a question or suggestion? Send the chapter a message."
    >
      <div className="site-contact-layout">
        <form className="site-form-card site-contact-form" onSubmit={submit}>
          <div className="site-form-card__head">
            <span className="site-form-card__icon">
              <i className="fa-regular fa-paper-plane"></i>
            </span>
            <div>
              <h2>Send a message</h2>
              <p>Fill in the form and your email app will open with the message ready to send.</p>
            </div>
          </div>
          <div className="site-form-grid">
            <label className="site-field">
              <span>Name</span>
              <input name="name" placeholder="Your name" required />
            </label>
            <label className="site-field">
              <span>Email</span>
              <input name="email" type="email" placeholder="you@example.com" required />
            </label>
            <label className="site-field site-field--full">
              <span>Subject</span>
              <input name="subject" placeholder="How can we help?" required />
            </label>
            <label className="site-field site-field--full">
              <span>Message</span>
              <textarea name="message" placeholder="Write your message..." rows="5" required></textarea>
            </label>
          </div>
          <button className="site-btn site-btn--primary" type="submit">
            <i className="fa-regular fa-paper-plane"></i> Send message
          </button>
          {sent && (
            <p className="site-notice site-notice--success" role="status">
              <i className="fa-solid fa-circle-check"></i>
              Your email app should open with the message ready to send.
            </p>
          )}
        </form>

        <aside className="site-contact-card">
          <p className="site-kicker">CONTACT DETAILS</p>
          <h2>Get in touch</h2>
          <p>Reach the chapter through email or follow our social channels.</p>
          <ul className="site-contact-list">
            <li>
              <span className="site-contact-icon">
                <i className="fa-regular fa-envelope"></i>
              </span>
              <div>
                <small>Email</small>
                <a href="mailto:info@aiche.org">info@aiche.org</a>
              </div>
            </li>
            <li>
              <span className="site-contact-icon">
                <i className="fa-solid fa-location-dot"></i>
              </span>
              <div>
                <small>Location</small>
                <span>Cairo, Egypt</span>
              </div>
            </li>
          </ul>
          <div className="site-contact-social">
            <small>Follow AIChE Cairo</small>
            <div className="site-social-links">
              <a
                href="https://www.linkedin.com/company/aiche-cairo-university-chapter/"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
              >
                <i className="fa-brands fa-linkedin-in"></i>
              </a>
              <a
                href="https://www.instagram.com/aiche.cusc?mdxt=MTNzdnIyb3NuaW90cw=="
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
              >
                <i className="fa-brands fa-instagram"></i>
              </a>
              <a
                href="https://www.facebook.com/share/1CD1o3weqt/"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
              >
                <i className="fa-brands fa-facebook-f"></i>
              </a>
            </div>
          </div>
        </aside>
      </div>
    </Page>
  );
}
