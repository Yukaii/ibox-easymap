import { RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useI18n } from '../../i18n';

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/** Asks for a new service worker hourly, when the tab comes back and when the network does */
function watchForUpdates(swUrl: string, registration: ServiceWorkerRegistration) {
  const check = () => {
    if (registration.installing || !navigator.onLine) return;
    // Probe the script first: registration.update() rejects noisily on flaky networks and captive portals
    fetch(swUrl, { cache: 'no-store', headers: { 'cache-control': 'no-cache' } })
      .then((res) => (res.status === 200 ? registration.update() : undefined))
      .catch(() => {
        // Transient; the next trigger retries
      });
  };
  window.setInterval(check, UPDATE_CHECK_INTERVAL_MS);
  window.addEventListener('online', check);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) check();
  });
}

interface ReloadPromptProps {
  /** Out of the way (the sheet covers the map): keep the state, show nothing */
  hidden: boolean;
  /** "Ready to work offline" is news, not a question: the owner shows it as a toast */
  onOfflineReady: (message: string) => void;
}

/**
 * Registers the service worker. A waiting update shows as one compact row under the top bar, and
 * "ready offline" as a toast, both only after the first interaction (so they never interrupt the
 * first load). Dismissed, the update is
 * applied the next time the app goes to the background, where the reload is invisible.
 */
export function ReloadPrompt({ hidden, onOfflineReady }: ReloadPromptProps) {
  const { t } = useI18n();
  const [hasInteracted, setHasInteracted] = useState(false);
  // Stays true after the prompt is dismissed: the waiting worker still needs applying
  const [updateWaiting, setUpdateWaiting] = useState(false);
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onNeedRefresh() {
      setUpdateWaiting(true);
    },
    onRegisteredSW(swUrl, registration) {
      if (registration) watchForUpdates(swUrl, registration);
    },
    onRegisterError(error) {
      console.error('Service worker registration failed:', error);
    },
  });

  // Like the update row, "ready offline" waits for the first interaction: on a first visit the
  // precache finishes a few seconds in, and a toast then would be the page's largest paint (LCP)
  useEffect(() => {
    if (!offlineReady || !hasInteracted) return;
    onOfflineReady(t.pwa.offlineReady);
    setOfflineReady(false);
  }, [offlineReady, hasInteracted, onOfflineReady, setOfflineReady, t]);

  useEffect(() => {
    if ((!needRefresh && !offlineReady) || hasInteracted) return;
    const markInteracted = () => setHasInteracted(true);
    window.addEventListener('pointerdown', markInteracted, { once: true, passive: true });
    window.addEventListener('keydown', markInteracted, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', markInteracted);
      window.removeEventListener('keydown', markInteracted);
    };
  }, [needRefresh, offlineReady, hasInteracted]);

  useEffect(() => {
    if (!updateWaiting) return;
    const applyWhenHidden = () => {
      if (document.hidden) updateServiceWorker(true);
    };
    document.addEventListener('visibilitychange', applyWhenHidden);
    return () => document.removeEventListener('visibilitychange', applyWhenHidden);
  }, [updateWaiting, updateServiceWorker]);

  if (!needRefresh || !hasInteracted || hidden) return null;

  return (
    <div
      role="status"
      className="pointer-events-auto flex max-w-full items-center gap-1 rounded-full border border-line bg-canvas/95 py-1 pr-1 pl-4 shadow-lg backdrop-blur-md motion-safe:animate-[toast-in_200ms_ease-out]"
    >
      <span className="min-w-0 py-1 text-sm leading-tight font-medium text-fg">{t.pwa.updateAvailable}</span>
      <button
        type="button"
        onClick={() => updateServiceWorker(true)}
        className="ml-1 flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-fg px-3.5 text-sm font-semibold text-canvas hover:opacity-90"
      >
        <RefreshCw className="size-4" aria-hidden />
        {t.pwa.reload}
      </button>
      <button
        type="button"
        onClick={() => setNeedRefresh(false)}
        aria-label={t.pwa.close}
        className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-fg-muted hover:bg-surface hover:text-fg"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
