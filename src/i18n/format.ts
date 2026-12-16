import { roundDistance } from '../utils/geo';
import { LOCALE_HTML_LANG, type Locale } from './locales';

/** "80 公尺", "80 m", "1.2 km": a rounded distance with the locale's own unit names. */
export function formatDistance(meters: number, locale: Locale): string {
  const { value, unit } = roundDistance(meters);
  const digits = value.includes('.') ? 1 : 0;
  return new Intl.NumberFormat(LOCALE_HTML_LANG[locale], {
    style: 'unit',
    unit: unit === 'm' ? 'meter' : 'kilometer',
    unitDisplay: 'short',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(value));
}

/** "3 分鐘前", "3 minutes ago", "2 hours ago": how long ago, for whole minutes > 0. */
export function formatMinutesAgo(minutes: number, locale: Locale): string {
  const format = new Intl.RelativeTimeFormat(LOCALE_HTML_LANG[locale], { numeric: 'always' });
  return minutes < 60 ? format.format(-minutes, 'minute') : format.format(-Math.floor(minutes / 60), 'hour');
}
