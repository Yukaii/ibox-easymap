import { useEffect, useState } from 'react';
import { useI18n } from '../../i18n';
import { Download, X, Smartphone } from 'lucide-react';
import {
  getPlatformInfo,
  hasUserDismissedInstallPrompt,
  markInstallPromptDismissed,
  markPWAInstalled,
} from '../../lib/platform';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** Shows the browser's install prompt and records the outcome. */
async function runInstallPrompt(promptEvent: BeforeInstallPromptEvent) {
  await promptEvent.prompt();
  const { outcome } = await promptEvent.userChoice;
  if (outcome === 'accepted') {
    console.log('User accepted the install prompt');
    markPWAInstalled();
  } else {
    console.log('User dismissed the install prompt');
  }
}

export function InstallPrompt() {
  const { t } = useI18n();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);
  const [platform] = useState(() => getPlatformInfo());

  useEffect(() => {
    // Don't show if already installed or user dismissed recently
    if (platform.isStandalone || hasUserDismissedInstallPrompt()) {
      return;
    }

    // Only show for Android Chrome/Edge/Samsung Browser
    if (!platform.isAndroid || !platform.canInstall) {
      return;
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      // Prevent the default mini-infobar from appearing
      e.preventDefault();

      // Store the event for later use
      const promptEvent = e as BeforeInstallPromptEvent;
      setDeferredPrompt(promptEvent);

      // Show custom install prompt after a short delay (2 seconds)
      setTimeout(() => {
        setShowPrompt(true);
      }, 2000);
    };

    const handleAppInstalled = () => {
      // Hide the install prompt
      setShowPrompt(false);
      setDeferredPrompt(null);

      // Mark as installed
      markPWAInstalled();

      console.log('PWA was installed successfully');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [platform]);

  const handleInstall = async () => {
    if (!deferredPrompt) {
      return;
    }

    setIsInstalling(true);

    runInstallPrompt(deferredPrompt)
      .then(() => {
        // The prompt can only be used once
        setDeferredPrompt(null);
        setShowPrompt(false);
      })
      .catch((error: unknown) => {
        console.error('Error during installation:', error);
      })
      .finally(() => setIsInstalling(false));
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    markInstallPromptDismissed();
  };

  // Don't render if conditions aren't met
  if (!showPrompt || !deferredPrompt) {
    return null;
  }

  return (
    <div className="fixed left-3 right-3 z-[1000] mx-auto max-w-md" style={{ top: 'calc(var(--safe-top) + 4rem)', paddingLeft: 'var(--safe-left)', paddingRight: 'var(--safe-right)' }}>
      <div className="relative rounded-2xl border border-line bg-canvas p-4 shadow-xl">
        <button
          type="button"
          onClick={handleDismiss}
          className="absolute right-2 top-2 rounded-md p-1 text-neutral-400 transition-colors hover:text-black dark:text-neutral-500 dark:hover:text-white"
          aria-label={t.pwa.installClose}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-3 flex items-start gap-3">
          <div className="rounded-lg bg-brand-strong p-2.5 text-white shadow-sm">
            <Smartphone className="h-5 w-5" />
          </div>
          <div className="flex-1 pr-6">
            <h3 className="text-sm font-semibold text-black dark:text-white">
              {t.pwa.installTitle}
            </h3>
            <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
              {t.pwa.installSubtitle}
            </p>
          </div>
        </div>

        <div className="mb-3 space-y-1.5 rounded-md border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
          <div className="flex items-center gap-2">
            <span className="text-brand-strong dark:text-brand">✓</span>
            <span>{t.pwa.featureLaunch}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-brand-strong dark:text-brand">✓</span>
            <span>{t.pwa.featureOffline}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-brand-strong dark:text-brand">✓</span>
            <span>{t.pwa.featureFullscreen}</span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleInstall}
            disabled={isInstalling}
            className="flex flex-1 items-center justify-center gap-2 rounded-md border border-black bg-black px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white dark:bg-white dark:text-black dark:hover:bg-neutral-200"
          >
            {isInstalling ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent dark:border-black dark:border-t-transparent" />
                <span>{t.pwa.installing}</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>{t.pwa.install}</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:border-black hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:border-white dark:hover:bg-neutral-800"
          >
            {t.pwa.later}
          </button>
        </div>

        <p className="mt-3 text-center text-[10px] text-neutral-500 dark:text-neutral-500">
          {t.pwa.installNote}
        </p>
      </div>
    </div>
  );
}
