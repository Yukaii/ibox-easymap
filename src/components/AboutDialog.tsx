import { X } from 'lucide-react';
import { type Ref, useEffect, useRef, useState } from 'react';
import { fetchDataUpdated } from '../api';
import { Logo } from '../Logo';
import { useI18n } from '../i18n';
import { formatDataDate } from '../utils/dataDate';

/**
 * A native modal <dialog>: focus trap, Escape and inert background come from the browser. A tap
 * on the backdrop (the dialog element itself, outside its padding box) closes it too.
 */
export function AboutDialog({ ref }: { ref?: Ref<HTMLDialogElement> }) {
  const { t } = useI18n();
  const innerRef = useRef<HTMLDialogElement>(null);
  const [updated, setUpdated] = useState<string | null>(null);

  // When the location data was crawled (ibox-summary.json); the line simply doesn't show without it
  useEffect(() => {
    let cancelled = false;
    fetchDataUpdated().then((iso) => !cancelled && setUpdated(formatDataDate(iso)));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const dialog = innerRef.current;
    if (!dialog) return;
    const onClick = (event: MouseEvent) => {
      if (event.target === dialog) dialog.close();
    };
    dialog.addEventListener('click', onClick);
    return () => dialog.removeEventListener('click', onClick);
  }, []);

  return (
    <dialog
      ref={(node) => {
        innerRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      aria-labelledby="about-title"
      className="about-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-canvas p-0 text-fg shadow-2xl"
    >
      <div className="relative p-6">
        <form method="dialog">
          <button
            type="submit"
            aria-label={t.about.close}
            className="absolute top-3 right-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-surface hover:text-fg focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </form>
        <div className="flex items-center gap-3 pr-10">
          <Logo size={40} className="shrink-0" />
          <h2 id="about-title" className="m-0 text-lg font-bold">
            {t.about.title}
          </h2>
        </div>
        <p className="m-0 mt-4 text-[15px] leading-relaxed">{t.about.body}</p>
        <p className="m-0 mt-2 text-sm text-fg-muted">
          {t.about.note}
          {updated && <span className="mt-1 block tabular-nums">{t.dataUpdated(updated)}</span>}
        </p>
        {t.about.translation && <p className="m-0 mt-2 text-sm text-fg-muted">{t.about.translation}</p>}
        <p className="m-0 mt-2 text-sm text-fg-muted">{t.about.unofficial}</p>
      </div>
    </dialog>
  );
}
