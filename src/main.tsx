import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { I18nProvider } from './i18n';
import { analyticsPlatform, isStandalone } from './lib/platform';
import { track } from './utils/analytics';
import { cleanUtmAfterAnalytics } from './utils/utm';
import './index.css';

// Campaign tags stay for Google Analytics' first page view, then leave the address bar
cleanUtmAfterAnalytics(import.meta.env.VITE_GA_MEASUREMENT_ID);
if (isStandalone()) track('pwa_launch', { platform: analyticsPlatform() });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>
);
