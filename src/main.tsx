import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/caveat/600.css';
import '@fontsource/caveat/700.css';
import '@fontsource/patrick-hand/400.css';
import './index.css';
import App from './App.tsx';
import { initPwaUpdates } from './utils/pwaUpdates';

if (typeof window !== 'undefined' && !('switch' in HTMLInputElement.prototype)) {
  void import('input-switch-polyfill');
}

initPwaUpdates();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
