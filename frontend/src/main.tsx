import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import App from './App';
import { VisualOverhaulPrototype } from './prototype/VisualOverhaulPrototype';
import './styles.css';

const isPrototypeRoute =
  typeof window !== 'undefined' &&
  (new URLSearchParams(window.location.search).get('prototype') === 'bento-studio' ||
    window.location.hash === '#prototype');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isPrototypeRoute ? <VisualOverhaulPrototype /> : <App />}
  </StrictMode>,
);
