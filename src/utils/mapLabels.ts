import type { ExpressionSpecification, Map as MapLibreMap } from 'maplibre-gl';
import type { Locale } from '../i18n/locales';

/**
 * Label fields to try per locale, in order. The CARTO vector tiles (OpenStreetMap names) carry
 * localized `name:<lang>` tags for major places and many streets; `name` is the local (Chinese)
 * name. Japanese readers can read the kanji, so ja falls back to it directly; other non-Chinese
 * locales try English before Chinese. (Adapted from taipei-trash.)
 */
const NAME_FIELDS: Record<Locale, string[]> = {
  'zh-TW': ['name:zh-Hant', 'name'],
  en: ['name:en', 'name'],
  id: ['name:id', 'name:en', 'name'],
  vi: ['name:vi', 'name:en', 'name'],
  th: ['name:th', 'name:en', 'name'],
  fil: ['name:fil', 'name:tl', 'name:en', 'name'],
  ja: ['name:ja', 'name'],
  ko: ['name:ko', 'name:en', 'name'],
};

export function labelExpression(locale: Locale): ExpressionSpecification {
  return ['coalesce', ...NAME_FIELDS[locale].map((field) => ['get', field] as ExpressionSpecification)];
}

/** Whether a layer's label shows a place or street name (not e.g. a house number or our cluster counts). */
export function isNameLabel(textField: unknown): boolean {
  return /"\{?name/.test(JSON.stringify(textField ?? null));
}

/**
 * Points every name label in the current style at the locale's names. Idempotent (layers already
 * showing the expression are left alone), so it can run on every `styledata` event: setting a
 * layout property fires another one.
 */
export function localizeMapLabels(map: MapLibreMap, locale: Locale): void {
  const style = map.getStyle();
  if (!style?.layers) return;
  const expression = labelExpression(locale);
  const wanted = JSON.stringify(expression);
  for (const layer of style.layers) {
    if (layer.type !== 'symbol') continue;
    const current = layer.layout?.['text-field'];
    if (!isNameLabel(current) || JSON.stringify(current) === wanted) continue;
    map.setLayoutProperty(layer.id, 'text-field', expression);
  }
}
