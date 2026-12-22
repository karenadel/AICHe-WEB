import { Link } from 'react-router-dom';
import Navbar from '../../components/navbar/Navbar';
import Footer from '../../components/footer/Footer';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import {
  guestAboutPillars,
  guestFeaturedItems,
  guestQuickLinks,
  guestUpcomingEvents,
  guestWhyItems,
} from '../../services/guestHomeService';
import '../../styles/pages/guest/guest-home.css';

export default function GuestHomePage() {
  useDocumentTitle('AIChE | Guest Home');

  return (
    <div className="page-guest-home">
      <Navbar role="guest" variant="new" />

      <main>
        <section className="hero" id="home">
          <div className="hero-head">
            <div className="hero__content">
              <p className="section-kicker">WELCOME TO OUR COMMUNITY</p>
              <h1>
                Welcome to <span>AIChE</span>
              </h1>
              <p className="hero__subtitle">Change • Innovate • Achieve</p>
              <p className="hero__description">
                A platform for learning, activities and opportunities designed to help students
                develop their skills, explore new experiences and connect with others.
              </p>
              <div className="hero__buttons">
                <a href="#featured" className="btn-workshop">
                  Explore Courses
                </a>
                <a href="#events" className="btn-event">
                  Explore Events
                </a>
              </div>
            </div>
            <div className="hero__image">
              <img
                src="/assets/images/AIChE Engineering Study Workspace.png"
                alt="AIChE student community"
              />
              <div className="hero-image-label">
                <span>LEARN</span>
                <span>CONNECT</span>
                <span>GROW</span>
              </div>
            </div>
          </div>
        </section>

        <section className="about-section section-wrap" id="about">
          <div className="about-image">
            <img
              src="/assets/images/Brighter Futures Study Workspace.png"
              alt="Discover the AIChE community"
              loading="lazy"
            />
          </div>
          <div className="about-content">
            <p className="section-kicker">WHO WE ARE</p>
            <h2>About AIChE</h2>
            <p className="about-description">
              AIChE brings students together through technical learning, practical experiences and
              a community that encourages growth. We help students turn their knowledge into skills
              and prepare for their future careers.
            </p>
            <div className="about-pillars">
              {guestAboutPillars.map((pillar) => (
                <article key={pillar.id} className="pillar">
                  <h3>{pillar.title}</h3>
                  <p>{pillar.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="offer-section" id="offer">
          <div className="section-wrap">
            <div className="section-heading section-heading--center">
              <p className="section-kicker">EXPLORE YOUR OPPORTUNITIES</p>
              <h2>What We Offer</h2>
              <p>Discover new ways to learn, practice and connect.</p>
            </div>
            <section className="quick-links">
              {guestQuickLinks.map((item) => (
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
          </div>
        </section>

        <section className="featured-section section-wrap" id="featured">
          <div className="section-heading section-heading--row">
            <div>
              <p className="section-kicker">LEARN SOMETHING NEW</p>
              <h2>Featured Courses &amp; Workshops</h2>
              <p>Build skills that make a difference.</p>
            </div>
            <a className="text-link" href="#" onClick={(e) => e.preventDefault()}>
              View All
            </a>
          </div>
          <div className="feature-grid">
            {guestFeaturedItems.map((item) => (
              <article key={item.id} className="feature-card">
                <div className="feature-card__image">
                  <img src={item.image} alt={item.alt} loading="lazy" />
                  <span className={`tag ${item.tagClass}`}>{item.tag}</span>
                </div>
                <div className="feature-card__body">
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <div className="feature-meta">
                    {item.meta.map((m) => (
                      <span key={m}>{m}</span>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="events-section" id="events">
          <div className="section-wrap">
            <div className="section-heading section-heading--row">
              <div>
                <p className="section-kicker">SAVE THE DATE</p>
                <h2>Upcoming Events &amp; Site Visits</h2>
                <p>Stay connected with our upcoming activities.</p>
              </div>
              <a className="text-link" href="#" onClick={(e) => e.preventDefault()}>
                View All
              </a>
            </div>
            <div className="events-grid">
              {guestUpcomingEvents.map((ev) => (
                <article key={ev.id} className="event-card">
                  <div className="event-date">
                    <span>{ev.month}</span>
                    <strong>{ev.day}</strong>
                  </div>
                  <div className="event-card__content">
                    <h3>{ev.title}</h3>
                    <p>{ev.location}</p>
                    <p>{ev.time}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="why-section section-wrap">
          <div className="section-heading section-heading--center">
            <p className="section-kicker">YOUR NEXT STEP STARTS HERE</p>
            <h2>Why AIChE?</h2>
            <p>Make the most of your university experience.</p>
          </div>
          <div className="why-grid">
            {guestWhyItems.map((item) => (
              <article key={item.id} className={`why-item ${item.modifier}`}>
                <span className="offer-icon">{item.icon}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
          <div className="signup-banner">
            <div>
              <p className="section-kicker">YOUR JOURNEY STARTS HERE</p>
              <h2>Ready to Make a Difference?</h2>
              <p>Discover opportunities and become part of the AIChE community.</p>
              <Link className="btn-primary" to="/auth?mode=signup">
                Join Our Community{' '}
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer variant="site" homeTo="/guest" />
    </div>
  );
}
