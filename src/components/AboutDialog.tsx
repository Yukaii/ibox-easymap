import { X } from 'lucide-react';
import { type Ref, useEffect, useRef } from 'react';
import { Logo } from '../Logo';
import { strings } from '../strings';

/**
 * A native modal <dialog>: focus trap, Escape and inert background come from the browser. A tap
 * on the backdrop (the dialog element itself, outside its padding box) closes it too.
 */
export function AboutDialog({ ref }: { ref?: Ref<HTMLDialogElement> }) {
  const innerRef = useRef<HTMLDialogElement>(null);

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
            aria-label={strings.about.close}
            className="absolute top-3 right-3 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-fg-muted transition-colors hover:bg-surface hover:text-fg focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </form>
        <div className="flex items-center gap-3 pr-10">
          <Logo size={40} className="shrink-0" />
          <h2 id="about-title" className="m-0 text-lg font-bold">
            {strings.about.title}
          </h2>
        </div>
        <p className="m-0 mt-4 text-[15px] leading-relaxed">{strings.about.body}</p>
        <p className="m-0 mt-2 text-sm text-fg-muted">{strings.about.note}</p>
        <p className="m-0 mt-2 text-sm text-fg-muted">{strings.about.unofficial}</p>
      </div>
    </dialog>
  );
}
