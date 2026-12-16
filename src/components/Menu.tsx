import { ArrowUpRight, Info, Languages, Menu as MenuIcon, Monitor, Moon, Share2, ShieldCheck, Sun, SunMoon } from 'lucide-react';
import { useI18n } from '../i18n';
import { LOCALE_HTML_LANG, LOCALE_LABELS, SUPPORTED_LOCALES } from '../i18n/locales';
import { track } from '../utils/analytics';
import { privacyHref } from '../utils/links';
import { THEME_PREFERENCES, type ThemePreference } from '../utils/theme';

const THEME_ICONS = { system: Monitor, light: Sun, dark: Moon } as const;
const MENU_ID = 'app-menu';
/** The menu button, where focus goes back to when something opened from the menu closes */
export const MENU_BUTTON_ID = 'app-menu-button';

const item =
  'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-[15px] text-fg transition-colors hover:bg-surface focus-visible:bg-surface focus-visible:outline-none';

interface MenuProps {
  theme: ThemePreference;
  onThemeChange: (theme: ThemePreference) => void;
  onAbout: () => void;
  onShareSite: () => void;
}

/** The menu button and its native popover (light dismiss, Escape and top layer for free). */
export function Menu({ theme, onThemeChange, onAbout, onShareSite }: MenuProps) {
  const { locale, t, setLocale } = useI18n();
  const close = () => document.getElementById(MENU_ID)?.hidePopover();
  return (
    <>
      <button
        id={MENU_BUTTON_ID}
        type="button"
        popoverTarget={MENU_ID}
        aria-label={t.menu.open}
        className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-canvas/95 text-fg shadow-md backdrop-blur-md transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none"
      >
        <MenuIcon className="h-5 w-5" aria-hidden="true" />
      </button>
      <div
        id={MENU_ID}
        popover="auto"
        className="app-menu m-0 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-line bg-canvas p-1.5 text-fg shadow-xl"
      >
        <button
          type="button"
          className={item}
          onClick={() => {
            close();
            onAbout();
          }}
        >
          <Info className="h-[18px] w-[18px] text-fg-muted" aria-hidden="true" />
          {t.menu.about}
        </button>
        <button
          type="button"
          className={item}
          onClick={() => {
            close();
            onShareSite();
          }}
        >
          <Share2 className="h-[18px] w-[18px] text-fg-muted" aria-hidden="true" />
          {t.menu.shareSite}
        </button>

        <div className="my-1.5 h-px bg-line" />

        <fieldset className="m-0 border-0 px-2 pt-1 pb-2">
          <legend className="mb-1.5 flex items-center gap-1.5 px-1 text-xs font-medium text-fg-muted">
            <SunMoon className="h-3.5 w-3.5" aria-hidden="true" />
            {t.menu.appearance}
          </legend>
          <div className="flex gap-0.5 rounded-xl bg-surface p-1">
            {THEME_PREFERENCES.map((option) => {
              const Icon = THEME_ICONS[option];
              const active = option === theme;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => onThemeChange(option)}
                  aria-pressed={active}
                  className={`flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none ${
                    active ? 'bg-canvas text-fg shadow-sm' : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {t.menu.themes[option]}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="my-1.5 h-px bg-line" />

        <fieldset className="m-0 border-0 px-2 pt-1 pb-2">
          <legend className="mb-1.5 flex items-center gap-1.5 px-1 text-xs font-medium text-fg-muted">
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            {t.menu.language}
          </legend>
          <div className="grid grid-cols-2 gap-0.5 rounded-xl bg-surface p-1">
            {SUPPORTED_LOCALES.map((option) => {
              const active = option === locale;
              return (
                <button
                  key={option}
                  type="button"
                  lang={LOCALE_HTML_LANG[option]}
                  onClick={() => {
                    if (option !== locale) track('language', { locale: option });
                    setLocale(option);
                  }}
                  aria-pressed={active}
                  className={`flex h-9 cursor-pointer items-center justify-center rounded-lg px-2 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-brand-strong focus-visible:outline-none ${
                    active ? 'bg-canvas text-fg shadow-sm' : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {LOCALE_LABELS[option].short}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="my-1.5 h-px bg-line" />

        <a href={privacyHref(locale)} target="_blank" rel="noopener" className={item} onClick={close}>
          <ShieldCheck className="h-[18px] w-[18px] text-fg-muted" aria-hidden="true" />
          <span className="flex-1">{t.menu.privacy}</span>
          <ArrowUpRight className="h-4 w-4 text-fg-muted" aria-hidden="true" />
        </a>
        <a href="https://github.com/Yukaii/ibox-easymap/" target="_blank" rel="noreferrer" className={item} onClick={close}>
          <span className="flex-1">{t.menu.source}</span>
          <ArrowUpRight className="h-4 w-4 text-fg-muted" aria-hidden="true" />
        </a>
        <a href="https://garbage.yukai.dev/" target="_blank" rel="noreferrer" className={item} onClick={close}>
          <span className="flex-1">{t.menu.sibling}</span>
          <ArrowUpRight className="h-4 w-4 text-fg-muted" aria-hidden="true" />
        </a>
      </div>
    </>
  );
}
