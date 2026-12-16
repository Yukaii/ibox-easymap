import type { BoxText } from '../i18n/boxTranslations';
import { keepTogether } from '../utils/text';

interface BoxTextLinesProps {
  value: BoxText;
  className?: string;
  /** Classes for the Chinese original shown under a translation */
  originalClassName?: string;
}

/**
 * Box data as shown: the translation (or the Chinese, or kanji for ja), and when translated the
 * Chinese original underneath, smaller, so it can be matched against signs or shown to locals.
 */
export function BoxTextLines({ value, className = 'block', originalClassName = 'block text-xs text-fg-muted' }: BoxTextLinesProps) {
  return (
    <>
      <span lang={value.lang} className={className}>
        {keepTogether(value.text).map((run, i) =>
          run.nowrap ? (
            // biome-ignore lint/suspicious/noArrayIndexKey: runs are positional and never reorder
            <span key={i} className="whitespace-nowrap">
              {run.text}
            </span>
          ) : (
            run.text
          ),
        )}
      </span>
      {value.original && (
        <span lang="zh-Hant-TW" className={originalClassName}>
          {value.original}
        </span>
      )}
    </>
  );
}
