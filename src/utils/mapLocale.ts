import type { Messages } from '../i18n/messages/zh-TW';

/**
 * MapLibre's UI strings (control tooltips and aria-labels) from the app's messages, in the shape of
 * the map's `locale` option. Only the controls this app can show are covered; MapLibre keeps its
 * English defaults for the rest.
 */
export function mapLibreLocale(map: Messages['map']): Record<string, string> {
  const c = map.controls;
  return {
    'Map.Title': map.label,
    'NavigationControl.ZoomIn': c.zoomIn,
    'NavigationControl.ZoomOut': c.zoomOut,
    'NavigationControl.ResetBearing': c.resetBearing,
    'GeolocateControl.FindMyLocation': c.findMyLocation,
    'GeolocateControl.LocationNotAvailable': c.locationNotAvailable,
    'AttributionControl.ToggleAttribution': c.toggleAttribution,
    'AttributionControl.MapFeedback': c.mapFeedback,
  };
}
