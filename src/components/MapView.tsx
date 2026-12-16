import type { Feature, FeatureCollection, Point, Polygon } from 'geojson';
import { type GeoJSONSource, type Map as MapLibreMap, setWorkerUrl } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { type Ref, useEffect, useImperativeHandle, useRef, useState } from 'react';
import MapLibre, {
  AttributionControl,
  Layer,
  type MapLayerMouseEvent,
  type MapRef,
  NavigationControl,
  type PaddingOptions,
  Source,
} from 'react-map-gl/maplibre';
import { useI18n } from '../i18n';
import { type Bounds, distanceMeters, type LngLat } from '../utils/geo';
import { localizeMapLabels } from '../utils/mapLabels';
import { mapLibreLocale } from '../utils/mapLocale';
import { circlePolygon, mapStyleUrl, TAIWAN_VIEW } from '../utils/mapView';
// With the map: this module is loaded lazily (App), so MapLibre's styles stay off the first paint too
import 'maplibre-gl/dist/maplibre-gl.css';

// maplibre-gl v6 no longer inlines its worker; it must be bundled and registered explicitly.
setWorkerUrl(maplibreWorkerUrl);

const BRAND = '#1bbabc';
const BRAND_STRONG = '#0b7f81';
const CLUSTER_MAX_ZOOM = 14;
/** Zoom for a single box: street level, where its neighbours are separate pins */
const BOX_ZOOM = 16;
/** Leaves closer than this are the same spot (several lockers at one post office) */
const SAME_SPOT_METERS = 5;

export interface MapViewHandle {
  /** Centres on a point in the part of the map `padding` leaves visible, zooming in at least to `minZoom` */
  focus(position: LngLat, options?: { padding?: PaddingOptions; minZoom?: number }): void;
  fit(bounds: Bounds, padding?: PaddingOptions): void;
}

export interface MapViewState {
  center: LngLat;
  bounds: Bounds;
  zoom: number;
}

interface MapViewProps {
  ref?: Ref<MapViewHandle>;
  dark: boolean;
  desktop: boolean;
  geojson: FeatureCollection<Point, { id: string; n: number }> | null;
  selected: { id: string; position: LngLat } | null;
  user: { position: LngLat; accuracy: number | null } | null;
  /** The part of the map covered by the sheet or panel, so the camera aims at what's visible */
  padding: PaddingOptions;
  initialView?: { center: LngLat; zoom: number };
  onSelectBox: (id: string) => void;
  /** A tap on boxes that share one spot (they never split apart, however far you zoom) */
  onSelectGroup: (ids: string[]) => void;
  onViewChange: (view: MapViewState) => void;
}

type ClusterFeature = Feature<Point, { cluster_id: number; point_count: number }>;

export function MapView({
  ref,
  dark,
  desktop,
  geojson,
  selected,
  user,
  padding,
  initialView,
  onSelectBox,
  onSelectGroup,
  onViewChange,
}: MapViewProps) {
  const { locale, t } = useI18n();
  const mapRef = useRef<MapRef>(null);
  const [loaded, setLoaded] = useState(false);
  /** The messages the map's controls were built from (the `locale` option at first, then each patch) */
  const builtWith = useRef(t);
  /** Bumped to rebuild the controls (they're keyed by it) after their strings change */
  const [controlsBuild, setControlsBuild] = useState(0);

  // Control tooltips and labels follow the language too. MapLibre takes them only as the `locale`
  // option and reads them when a control is added, with no setter: patch the table it reads, then
  // rebuild the controls so they read it again. The camera is untouched. Follows `t`, not `locale`:
  // a lazily loaded language switches `locale` first and its messages arrive later.
  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!loaded || !map || builtWith.current === t) return;
    builtWith.current = t;
    Object.assign(map._locale, mapLibreLocale(t.map));
    map.getCanvas().setAttribute('aria-label', t.map.label);
    setControlsBuild((n) => n + 1);
  }, [loaded, t]);

  // A compact attribution starts open, on load and whenever it's rebuilt: keep it to its (i) button.
  // It can also open once its source data arrives after the rebuild, so collapse again when idle.
  // biome-ignore lint/correctness/useExhaustiveDependencies: controlsBuild and desktop are the rebuilds to follow
  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!loaded || !map) return;
    collapseAttribution(map);
    const settle = () => {
      collapseAttribution(map);
      // Until now CSS kept the auto-opened text from painting (it was the page's largest paint)
      map.getContainer().dataset.attributionSettled = '';
    };
    map.once('idle', settle);
    return () => {
      map.off('idle', settle);
    };
  }, [loaded, controlsBuild, desktop]);

  // Base-map labels follow the language. Runs on every styledata (the dark/light switch replaces
  // the style and its labels); localizeMapLabels is idempotent, so its own changes end the loop.
  useEffect(() => {
    const map = mapRef.current?.getMap();
    if (!loaded || !map) return;
    const localize = () => localizeMapLabels(map, locale);
    localize();
    map.on('styledata', localize);
    return () => {
      map.off('styledata', localize);
    };
  }, [loaded, locale]);

  const [cursor, setCursor] = useState('auto');
  /** The latest camera move asked for before the map loaded (a restored box, a first fix); run on load */
  const pendingMove = useRef<((map: MapRef) => void) | null>(null);
  const moveCamera = (move: (map: MapRef) => void) => {
    const map = mapRef.current;
    if (map && loaded) move(map);
    else pendingMove.current = move;
  };

  useImperativeHandle(ref, () => ({
    focus(position, { padding: p = padding, minZoom = BOX_ZOOM } = {}) {
      moveCamera((map) =>
        map.easeTo({ center: position, zoom: Math.max(map.getZoom(), minZoom), padding: p, duration: reducedMotion() ? 0 : 600 }),
      );
    },
    fit([southWest, northEast], p = padding) {
      moveCamera((map) =>
        map.fitBounds([southWest, northEast], {
          padding: { top: (p.top ?? 0) + 40, bottom: (p.bottom ?? 0) + 40, left: (p.left ?? 0) + 40, right: (p.right ?? 0) + 40 },
          maxZoom: BOX_ZOOM,
          duration: reducedMotion() ? 0 : 700,
        }),
      );
    },
  }));

  const reportView = () => {
    const map = mapRef.current;
    if (!map) return;
    const b = map.getBounds();
    const c = map.getCenter();
    onViewChange({
      center: [c.lng, c.lat],
      bounds: [
        [b.getWest(), b.getSouth()],
        [b.getEast(), b.getNorth()],
      ],
      zoom: map.getZoom(),
    });
  };

  const onClick = (event: MapLayerMouseEvent) => {
    const feature = event.features?.[0];
    if (!feature) return;
    if (feature.layer.id === 'boxes') {
      // Every box under the finger: boxes at one spot are stacked, so the top one hides the rest
      const ids = [...new Set((event.features ?? []).filter((f) => f.layer.id === 'boxes').map((f) => String(f.properties.id)))];
      if (ids.length > 1) onSelectGroup(ids);
      else onSelectBox(ids[0]);
      return;
    }
    if (feature.layer.id !== 'clusters') return;
    const cluster = feature as unknown as ClusterFeature;
    const center = cluster.geometry.coordinates as LngLat;
    const source = mapRef.current?.getSource('ibox-boxes') as GeoJSONSource | undefined;
    if (!source) return;
    const zoom = mapRef.current?.getZoom() ?? 0;
    source
      .getClusterLeaves(cluster.properties.cluster_id, 50, 0)
      .then((leaves) => {
        const points = leaves.flatMap((leaf) => (leaf.geometry.type === 'Point' ? [leaf.geometry.coordinates as LngLat] : []));
        const sameSpot = points.every((point) => distanceMeters(point, points[0]) <= SAME_SPOT_METERS);
        if (sameSpot || zoom >= CLUSTER_MAX_ZOOM) {
          onSelectGroup(leaves.map((leaf) => String(leaf.properties?.id)));
          return;
        }
        return source.getClusterExpansionZoom(cluster.properties.cluster_id).then((expansion) => {
          mapRef.current?.easeTo({ center, zoom: expansion, padding, duration: reducedMotion() ? 0 : 500 });
        });
      })
      .catch((error: unknown) => console.error('Failed to expand cluster:', error));
  };

  const selectedData: FeatureCollection<Point> = {
    type: 'FeatureCollection',
    features: selected ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: selected.position }, properties: {} }] : [],
  };
  const userData: FeatureCollection<Point> = {
    type: 'FeatureCollection',
    features: user ? [{ type: 'Feature', geometry: { type: 'Point', coordinates: user.position }, properties: {} }] : [],
  };
  const accuracyData: FeatureCollection<Polygon> = {
    type: 'FeatureCollection',
    features: user?.accuracy ? [circlePolygon(user.position, Math.min(user.accuracy, 2000))] : [],
  };
  const stroke = dark ? '#000000' : '#ffffff';

  return (
    // A plain box: MapLibre's canvas is the map's labelled region (a second "Map" landmark would be a duplicate)
    <div className="absolute inset-0">
      <MapLibre
        ref={mapRef}
        initialViewState={
          initialView
            ? { longitude: initialView.center[0], latitude: initialView.center[1], zoom: initialView.zoom }
            : { longitude: TAIWAN_VIEW.center[0], latitude: TAIWAN_VIEW.center[1], zoom: TAIWAN_VIEW.zoom }
        }
        style={{ width: '100%', height: '100%' }}
        mapStyle={mapStyleUrl(dark)}
        interactiveLayerIds={['clusters', 'boxes']}
        onClick={onClick}
        onMouseEnter={() => setCursor('pointer')}
        onMouseLeave={() => setCursor('auto')}
        cursor={cursor}
        onLoad={() => {
          const map = mapRef.current;
          if (map && pendingMove.current) pendingMove.current(map);
          pendingMove.current = null;
          reportView();
          setLoaded(true);
        }}
        onMoveEnd={reportView}
        attributionControl={false}
        locale={mapLibreLocale(t.map)}
        dragRotate={false}
        touchPitch={false}
        pitchWithRotate={false}
      >
        <Source
          id="ibox-boxes"
          type="geojson"
          data={geojson ?? { type: 'FeatureCollection', features: [] }}
          cluster
          clusterMaxZoom={CLUSTER_MAX_ZOOM}
          clusterRadius={50}
        >
          <Layer
            id="clusters"
            type="circle"
            filter={['has', 'point_count']}
            paint={{
              'circle-color': ['step', ['get', 'point_count'], BRAND, 10, '#0e9a9c', 30, '#008080'],
              'circle-radius': ['step', ['get', 'point_count'], 18, 10, 24, 30, 32],
              'circle-stroke-width': 2,
              'circle-stroke-color': stroke,
            }}
          />
          <Layer
            id="cluster-count"
            type="symbol"
            filter={['has', 'point_count']}
            layout={{ 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 13, 'text-allow-overlap': true }}
            paint={{ 'text-color': '#ffffff' }}
          />
          <Layer
            id="boxes"
            type="circle"
            filter={['!', ['has', 'point_count']]}
            paint={{
              'circle-color': BRAND,
              // Bigger than the visible dot would need, so it's easier to hit with a finger
              'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, ['case', ['>', ['get', 'n'], 1], 9, 7], 16, ['case', ['>', ['get', 'n'], 1], 13, 10]],
              'circle-stroke-width': 2,
              'circle-stroke-color': stroke,
            }}
          />
          <Layer
            id="box-count"
            type="symbol"
            filter={['all', ['!', ['has', 'point_count']], ['>', ['get', 'n'], 1]]}
            layout={{ 'text-field': ['to-string', ['get', 'n']], 'text-size': 12, 'text-allow-overlap': true, 'text-ignore-placement': true }}
            paint={{ 'text-color': '#ffffff' }}
          />
        </Source>

        <Source id="user-accuracy" type="geojson" data={accuracyData}>
          <Layer id="user-accuracy" type="fill" paint={{ 'fill-color': '#3b82f6', 'fill-opacity': 0.12 }} />
        </Source>
        <Source id="user" type="geojson" data={userData}>
          <Layer
            id="user"
            type="circle"
            paint={{ 'circle-color': '#3b82f6', 'circle-radius': 7, 'circle-stroke-width': 3, 'circle-stroke-color': '#ffffff' }}
          />
        </Source>

        <Source id="selected" type="geojson" data={selectedData}>
          <Layer
            id="selected-halo"
            type="circle"
            paint={{ 'circle-color': BRAND, 'circle-opacity': 0.25, 'circle-radius': 22 }}
          />
          <Layer
            id="selected"
            type="circle"
            paint={{ 'circle-color': BRAND_STRONG, 'circle-radius': 11, 'circle-stroke-width': 3, 'circle-stroke-color': '#ffffff' }}
          />
        </Source>

        {desktop && <NavigationControl key={`nav-${controlsBuild}`} position="top-right" showCompass={false} />}
        <AttributionControl key={`attrib-${controlsBuild}-${desktop}`} position={desktop ? 'bottom-right' : 'top-right'} compact />
      </MapLibre>
    </div>
  );
}

function collapseAttribution(map: MapLibreMap) {
  map.getContainer().querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
}

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
