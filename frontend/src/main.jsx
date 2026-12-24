import { Component, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global/variables.css';
import './styles/global/reset.css';
import './styles/global/typography.css';
import './styles/global/utilities.css';
import './styles/components/navbar.css';
import './styles/components/buttons.css';
import './styles/components/cards.css';
import './styles/components/tables.css';
import './styles/components/api-state.css';
import App from './App.jsx';
import { ChapterDataError } from './services/chapterValidation';

class ApplicationBoundary extends Component {
  state = { failed: false, error: null };
  static getDerivedStateFromError(error) { return { failed: true, error }; }
  render() {
    if (this.state.failed) return <main role="alert" style={{ padding: 32 }}>
      <h1>Unable to open this page</h1>
      <p>{this.state.error instanceof ChapterDataError ? this.state.error.message : 'Reload the page or return home.'}</p>
      <button onClick={() => window.location.reload()}>Reload</button>{' '}
      <a href="/guest">Return home</a>
    </main>;
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ApplicationBoundary><App /></ApplicationBoundary>
  </StrictMode>,
);
