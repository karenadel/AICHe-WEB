import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { navLinksByRole, userNavLinksByRole } from '../../services/authService';

function getRouteActiveIndex(pathname, links) {
  const matched = links.findIndex((item) => {
    if (item.to === '#') return false;
    if (pathname.startsWith(item.to)) return true;
    if (item.to === '/admin/sessions' && pathname === '/sessions') return true;
    return false;
  });
  return matched >= 0 ? matched : 0;
}

export default function Navbar() {
  const { navRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const currentMainLinks = navLinksByRole[navRole] || navLinksByRole.admin;
  const currentUserLinks = userNavLinksByRole[navRole] || userNavLinksByRole.admin;

  const [brandSwapped, setBrandSwapped] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    getRouteActiveIndex(location.pathname, currentMainLinks),
  );
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 70 });

  const linkRefs = useRef([]);

  useEffect(() => {
    setActiveIndex(getRouteActiveIndex(location.pathname, currentMainLinks));
  }, [location.pathname, currentMainLinks]);

  const updatePill = (index) => {
    const linkEl = linkRefs.current[index];
    if (linkEl && linkEl.parentElement) {
      setPillStyle({
        left: linkEl.parentElement.offsetLeft,
        width: linkEl.parentElement.offsetWidth,
      });
    }
  };

  useLayoutEffect(() => {
    updatePill(activeIndex);
  }, [activeIndex, currentMainLinks]);

  useEffect(() => {
    const handleResize = () => updatePill(activeIndex);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activeIndex]);

  const handleBrandClick = (event) => {
    event.preventDefault();
    setBrandSwapped((prev) => !prev);
  };

  const handleMainNavClick = (event, item, index) => {
    event.preventDefault();
    setActiveIndex(index);
    if (item.to && item.to !== '#') {
      navigate(item.to);
    }
  };

  const handleUserNavClick = (event, item) => {
    event.preventDefault();
    if (item.to && item.to !== '#') {
      navigate(item.to);
    }
  };

  return (
    <header>
      <nav className="navbar">
        <a
          href="#"
          className={`brand${brandSwapped ? ' swap' : ''}`}
          onClick={handleBrandClick}
        >
          <img src="/assets/images/logo.png" alt="AIChE Cairo Logo" />
          <span className="brand-divider"></span>
          <span className="brand-name">AIChE Cairo</span>
        </a>

        <ul className="main-nav">
          <span
            className="nav-pill"
            style={{
              left: `${pillStyle.left}px`,
              width: `${pillStyle.width}px`,
            }}
          ></span>
          {currentMainLinks.map((item, index) => (
            <li key={item.text}>
              <a
                href={item.to}
                ref={(el) => {
                  linkRefs.current[index] = el;
                }}
                className={activeIndex === index ? 'active' : undefined}
                onClick={(event) => handleMainNavClick(event, item, index)}
              >
                {item.text}
              </a>
            </li>
          ))}
        </ul>

        <ul className="user-nav">
          {currentUserLinks.map((item) => (
            <li key={item.text}>
              <a
                href={item.to}
                onClick={(event) => handleUserNavClick(event, item)}
              >
                {item.text}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
