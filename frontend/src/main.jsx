import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global/variables.css';
import './styles/global/reset.css';
import './styles/global/typography.css';
import './styles/global/utilities.css';
import './styles/components/navbar.css';
import './styles/components/buttons.css';
import './styles/components/cards.css';
import './styles/components/tables.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
