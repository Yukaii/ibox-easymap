import { MapPinned, Search, SearchX, X } from 'lucide-react';
import type { Ref } from 'react';
import { useI18n } from '../i18n';
import { shortBoxText } from '../i18n/boxTranslations';
import { formatDistance } from '../i18n/format';
import { useBoxText } from '../i18n/useBoxText';
import type { IBoxBoxLocation } from '../types';
import { type Area, areaKey } from '../utils/search';

export type SearchOption =
  | { kind: 'area'; area: Area; count: number }
  | { kind: 'box'; box: IBoxBoxLocation; meters?: number }
  | { kind: 'all'; count: number };

export const LISTBOX_ID = 'search-suggestions';
export const optionId = (index: number) => `search-option-${index}`;

interface SearchBarProps {
  value: string;
  inputRef?: Ref<HTMLInputElement>;
  /** Suggestions are showing (the input has focus and text) */
  expanded: boolean;
  activeIndex: number;
  optionCount: number;
  onChange: (value: string) => void;
  onFocus: () => void;
  onActiveIndexChange: (index: number) => void;
  /** Enter: the highlighted suggestion, or all results when none is highlighted */
  onSubmit: () => void;
  onClear: () => void;
}

/** The search field, an ARIA combobox whose listbox (`SearchSuggestions`) is in the sheet body. */
export function SearchBar({
  value,
  inputRef,
  expanded,
  activeIndex,
  optionCount,
  onChange,
  onFocus,
  onActiveIndexChange,
  onSubmit,
  onClear,
}: SearchBarProps) {
  const { t } = useI18n();
  return (
    <search>
    <form
      className="relative px-3 pb-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <Search className="pointer-events-none absolute top-1/2 left-6 h-[18px] w-[18px] -translate-y-[calc(50%+4px)] text-fg-muted" aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        // Chrome flags form fields with neither id nor name (DevTools Issues)
        name="q"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        role="combobox"
        aria-label={t.search.label}
        aria-expanded={expanded}
        aria-controls={LISTBOX_ID}
        aria-autocomplete="list"
        aria-activedescendant={expanded && activeIndex >= 0 ? optionId(activeIndex) : undefined}
        placeholder={t.search.placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={onFocus}
        onKeyDown={(event) => {
          if (!expanded || optionCount === 0) return;
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            onActiveIndexChange((activeIndex + 1) % optionCount);
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            onActiveIndexChange(activeIndex <= 0 ? optionCount - 1 : activeIndex - 1);
          }
        }}
        // 16px text: iOS zooms the page into smaller inputs on focus
        className="h-12 w-full rounded-xl border border-transparent bg-surface pr-11 pl-10 text-base text-fg placeholder:text-fg-muted transition-colors outline-none focus:border-brand-strong focus:bg-canvas [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={onClear}
          aria-label={t.search.clear}
          className="absolute top-0 right-3 flex h-12 w-11 cursor-pointer items-center justify-center rounded-xl text-fg-muted hover:text-fg focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none"
        >
          <X className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      )}
    </form>
    </search>
  );
}

interface SearchSuggestionsProps {
  query: string;
  options: SearchOption[];
  activeIndex: number;
  onPick: (option: SearchOption) => void;
}

export function SearchSuggestions({ query, options, activeIndex, onPick }: SearchSuggestionsProps) {
  const { locale, t } = useI18n();
  const text = useBoxText();
  if (options.length === 0) {
    return (
      <div className="flex flex-col items-center px-6 py-10 text-center">
        <SearchX className="h-8 w-8 text-fg-muted" aria-hidden="true" />
        <p className="m-0 mt-3 text-[15px] font-medium text-fg">{t.search.noMatch(query.trim())}</p>
        <p className="m-0 mt-1 text-sm text-fg-muted">{t.search.noMatchHint}</p>
        <div id={LISTBOX_ID} role="listbox" aria-label={t.search.label} className="hidden" />
      </div>
    );
  }
  const firstBox = options.findIndex((o) => o.kind === 'box');
  const optionClass = (index: number) =>
    `flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left outline-none focus:bg-surface focus-visible:ring-2 focus-visible:ring-brand-strong ${index === activeIndex ? 'bg-surface' : 'hover:bg-surface'}`;

  return (
    <div id={LISTBOX_ID} role="listbox" aria-label={t.search.label} className="px-2 py-1">
      {options.map((option, index) => {
        const heading =
          index === 0 && option.kind === 'area' ? t.search.areas : index === firstBox ? t.search.boxes : null;
        const key = option.kind === 'area' ? areaKey(option.area) : option.kind === 'box' ? option.box.ADMId : 'all';
        return (
          <div key={key} role="presentation">
            {heading && <p className="m-0 px-3 pt-2 pb-1 text-xs font-medium text-fg-muted" role="presentation">{heading}</p>}
            <div
              id={optionId(index)}
              role="option"
              aria-selected={index === activeIndex}
              tabIndex={-1}
              // Back from a box opened here puts focus on its option (not the field: that would
              // raise a phone's keyboard), so an option takes keys itself too
              data-box-id={option.kind === 'box' ? option.box.ADMId : undefined}
              // Keep focus in the input: a mousedown would blur it before the click lands
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onPick(option)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onPick(option);
                } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  const next = (index + (event.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length;
                  document.getElementById(optionId(next))?.focus();
                }
              }}
              className={optionClass(index)}
            >
              {option.kind === 'area' && (
                <>
                  <MapPinned className="h-[18px] w-[18px] shrink-0 text-brand-strong dark:text-brand" aria-hidden="true" />
                  <span lang={text.area(option.area).lang} className="flex-1 text-[15px] text-fg">
                    {text.area(option.area).text}
                  </span>
                  <span className="text-sm text-fg-muted tabular-nums">{t.search.areaCount(option.count)}</span>
                </>
              )}
              {option.kind === 'box' && (
                <>
                  <Search className="h-[18px] w-[18px] shrink-0 text-fg-muted" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span lang={text.box(option.box, 'name').lang} className="block truncate text-[15px] text-fg">
                      {shortBoxText(text.box(option.box, 'name')).text}
                    </span>
                    <span lang={text.box(option.box, 'address').lang} className="block truncate text-xs text-fg-muted">
                      {text.box(option.box, 'address').text}
                    </span>
                  </span>
                  {option.meters !== undefined && <span className="text-sm text-fg-muted tabular-nums">{formatDistance(option.meters, locale)}</span>}
                </>
              )}
              {option.kind === 'all' && (
                <span className="flex-1 text-center text-sm font-medium text-brand-strong dark:text-brand">{t.search.showAll(option.count)}</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
