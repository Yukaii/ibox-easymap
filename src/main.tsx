import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { I18nProvider } from './i18n';
import { ReloadPrompt } from './components/pwa/ReloadPrompt';
import { InstallPrompt } from './components/pwa/InstallPrompt';
import './index.css';
import 'maplibre-gl/dist/maplibre-gl.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
      <ReloadPrompt />
      <InstallPrompt />
    </I18nProvider>
  </StrictMode>
);
