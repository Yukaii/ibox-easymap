import { Download, LoaderCircle, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useI18n } from '../../i18n';
import { Logo } from '../../Logo';
import { track } from '../../utils/analytics';
import {
  analyticsPlatform,
  getPlatformInfo,
  hasUserDismissedInstallPrompt,
  markInstallPromptDismissed,
  markPWAInstalled,
} from '../../lib/platform';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

/** Shows the browser's install prompt; resolves with the outcome, or null if it couldn't */
function runInstallPrompt(promptEvent: BeforeInstallPromptEvent) {
  return promptEvent
    .prompt()
    .then(() => promptEvent.userChoice)
    .then((choice) => choice.outcome)
    .catch((error: unknown) => {
      console.error('Install prompt failed:', error);
      return null;
    });
}

/**
 * "Add to home screen" on Android Chrome, Edge and Samsung Internet (the browsers with
 * beforeinstallprompt). A compact row under the top bar, shown two seconds after the visitor's
 * first interaction, never on first paint. Dismissing it hides it for a week (lib/platform.ts).
 */
export function InstallPrompt({ hidden }: { hidden: boolean }) {
  const { t } = useI18n();
  const [platform] = useState(() => getPlatformInfo());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    if (platform.isStandalone || hasUserDismissedInstallPrompt()) return;
    if (!platform.isAndroid || !platform.canInstall) return;

    let hasInteracted = false;
    let promptReady = false;
    let showTimer: number | null = null;
    const schedule = () => {
      if (!hasInteracted || !promptReady || showTimer !== null) return;
      showTimer = window.setTimeout(() => setShowPrompt(true), 2000);
    };
    const onInteraction = () => {
      hasInteracted = true;
      schedule();
    };
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault(); // our row instead of the mini-infobar
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      promptReady = true;
      schedule();
    };
    const onInstalled = () => {
      markPWAInstalled();
      setShowPrompt(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('pointerdown', onInteraction, { once: true, passive: true });
    window.addEventListener('keydown', onInteraction, { once: true, passive: true });
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      if (showTimer !== null) window.clearTimeout(showTimer);
      window.removeEventListener('pointerdown', onInteraction);
      window.removeEventListener('keydown', onInteraction);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [platform]);

  const install = () => {
    if (!deferredPrompt) return;
    setIsInstalling(true);
    runInstallPrompt(deferredPrompt).then((outcome) => {
      setIsInstalling(false);
      if (!outcome) return;
      track('pwa_install', { platform: analyticsPlatform(), outcome });
      if (outcome === 'accepted') markPWAInstalled();
      // The prompt can only be used once
      setDeferredPrompt(null);
      setShowPrompt(false);
    });
  };

  const dismiss = () => {
    setShowPrompt(false);
    markInstallPromptDismissed();
  };

  if (!showPrompt || !deferredPrompt || hidden) return null;

  return (
    <section
      aria-label={t.pwa.installTitle}
      className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-line bg-canvas/95 py-2 pr-1.5 pl-2.5 shadow-lg backdrop-blur-md motion-safe:animate-[toast-in_200ms_ease-out]"
    >
      <Logo size={32} />
      <div className="min-w-0 flex-1">
        <p className="m-0 text-sm leading-tight font-semibold text-fg">{t.pwa.installTitle}</p>
        <p className="m-0 mt-0.5 text-xs leading-tight text-fg-muted">{t.pwa.installSubtitle}</p>
      </div>
      <button
        type="button"
        onClick={install}
        disabled={isInstalling}
        className="flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-fg px-3.5 text-sm font-semibold text-canvas hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
      >
        {isInstalling ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
        {isInstalling ? t.pwa.installing : t.pwa.install}
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label={t.pwa.installClose}
        className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-fg-muted hover:bg-surface hover:text-fg"
      >
        <X className="size-4" aria-hidden />
      </button>
    </section>
  );
}
