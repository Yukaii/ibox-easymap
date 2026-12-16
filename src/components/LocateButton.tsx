import { LoaderCircle, LocateFixed } from 'lucide-react';
import type { LocateStatus } from '../hooks/useGeolocation';
import { useI18n } from '../i18n';

export function LocateButton({ status, onClick }: { status: LocateStatus; onClick: () => void }) {
  const { t } = useI18n();
  const locating = status === 'locating';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={locating ? t.locate.locating : t.locate.button}
      aria-busy={locating}
      className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-canvas shadow-lg transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none ${
        status === 'located' ? 'text-blue-600 dark:text-blue-400' : 'text-fg'
      }`}
    >
      {locating ? (
        <LoaderCircle className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      ) : (
        <LocateFixed className="h-5 w-5" aria-hidden="true" />
      )}
    </button>
  );
}
