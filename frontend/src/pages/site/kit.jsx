import { useState } from 'react';
import Navbar from '../../components/navbar/Navbar';
import Footer from '../../components/footer/Footer';
import { useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import './site.css';

export function Page({ title, eyebrow, description, children }) {
  const { navRole, currentUser } = useAuth();
  useDocumentTitle(title);
  return (
    <>
      <Navbar role={navRole} variant="new" />
      <main className="site-page">
        <header className="site-page__header">
          <div className="site-page__header-inner">
            {eyebrow && <p className="site-kicker">{eyebrow}</p>}
            <h1>{title}</h1>
            {description && <p className="site-page__lead">{description}</p>}
          </div>
        </header>
        <div className="site-page__body">{children}</div>
      </main>
      <Footer variant="site" homeTo={currentUser?.homeRoute || '/guest'} />
    </>
  );
}

// localStorage-backed state (replace with API calls later)
export function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial;
    } catch {
      return initial;
    }
  });
  const save = (next) => {
    setValue(next);
    localStorage.setItem(key, JSON.stringify(next));
  };
  return [value, save];
}
