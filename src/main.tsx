import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ReloadPrompt } from './components/pwa/ReloadPrompt';
import { InstallPrompt } from './components/pwa/InstallPrompt';
import './index.css';
import 'maplibre-gl/dist/maplibre-gl.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <ReloadPrompt />
    <InstallPrompt />
  </StrictMode>
);
