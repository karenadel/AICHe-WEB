import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { navLinksByRole, userNavLinksByRole } from '../../services/authService';
import '../../styles/components/new-navbar.css';

function getUserActiveIndex(pathname, userLinks) {
  return userLinks.findIndex((item) => {
    if (!item.to || item.to === '#' || item.to === '/auth') return false;
    return pathname === item.to;
  });
}

function getRouteActiveIndex(pathname, links, exact = false) {
  const matched = links.findIndex((item) => {
    if (!item.to || item.to === '#') return false;
    if (exact) return pathname === item.to;
    if (pathname.startsWith(item.to)) return true;
    if (item.to === '/admin/sessions' && pathname === '/sessions') return true;
    return false;
  });
  return matched >= 0 ? matched : 0;
}

export default function Navbar({ role, variant }) {
  const { navRole, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const effectiveRole = role || navRole;
  const isNewVariant = variant === 'new' || Boolean(role);

  const currentMainLinks = navLinksByRole[effectiveRole] || navLinksByRole.admin;
  const currentUserLinks = userNavLinksByRole[effectiveRole] || userNavLinksByRole.admin;

  const [brandSwapped, setBrandSwapped] = useState(false);
  const [activeUserIndex, setActiveUserIndex] = useState(() =>
    isNewVariant ? getUserActiveIndex(location.pathname, currentUserLinks) : -1,
  );
  const [activeIndex, setActiveIndex] = useState(() =>
    getRouteActiveIndex(location.pathname, currentMainLinks, isNewVariant),
  );
  const [pillStyle, setPillStyle] = useState({ left: 0, width: 70 });

  const linkRefs = useRef([]);

  useEffect(() => {
    if (isNewVariant) {
      const userIdx = getUserActiveIndex(location.pathname, currentUserLinks);
      setActiveUserIndex(userIdx);
      if (userIdx >= 0) {
        setActiveIndex(-1);
      } else {
        setActiveIndex(getRouteActiveIndex(location.pathname, currentMainLinks, true));
      }
    } else {
      setActiveUserIndex(-1);
      setActiveIndex(getRouteActiveIndex(location.pathname, currentMainLinks, false));
    }
  }, [location.pathname, currentMainLinks, currentUserLinks, isNewVariant]);

  const updatePill = (index) => {
    if (index < 0) return;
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
    setActiveUserIndex(-1);
    setActiveIndex(index);
    if (item.to && item.to !== '#') {
      navigate(item.to);
    }
  };

  const handleUserNavClick = (event, item, index) => {
    event.preventDefault();
    if (item.action === 'logout') {
      logout();
      window.location.replace('/guest');
      return;
    }
    if (isNewVariant) {
      setActiveIndex(-1);
      setActiveUserIndex(index);
    }
    if (item.to && item.to !== '#') {
      navigate(item.to);
    }
  };

  const hidePill = isNewVariant && activeUserIndex >= 0;

  return (
    <header className={isNewVariant ? 'new-navbar-scope' : undefined}>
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
              display: hidePill ? 'none' : 'block',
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
          {currentUserLinks.map((item, index) => (
            <li key={item.text}>
              <a
                href={item.to}
                className={activeUserIndex === index ? 'active' : undefined}
                onClick={(event) => handleUserNavClick(event, item, index)}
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
