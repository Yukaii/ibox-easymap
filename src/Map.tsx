import { useRef, useState, useMemo, useCallback, useEffect } from 'react';
import MapLibre, {
  Source,
  Layer,
  Popup,
  NavigationControl,
  GeolocateControl,
  type MapRef,
  type MapLayerMouseEvent,
  type CircleLayerSpecification,
} from 'react-map-gl/maplibre';
import { setWorkerUrl, type GeoJSONSource } from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import type { FeatureCollection, Point } from 'geojson';
import type { IBoxBoxLocation, BoxSize } from './types';
import { Navigation, Package, LoaderCircle, ExternalLink, X } from 'lucide-react';
import { formatSizeCm, getSizeLabel, sizeKey, sortBySize, totalAvailability } from './utils/boxSize';
import { boundsOf, boxLngLat, type LngLat } from './utils/geo';

// maplibre-gl v6 no longer inlines its worker; it must be bundled and registered explicitly.
setWorkerUrl(maplibreWorkerUrl);

interface MapComponentProps {
  boxes: IBoxBoxLocation[];
  darkMode: boolean;
  onFetchAvailability: (admId: string, countryName: string) => Promise<BoxSize[] | null>;
  fitSignal: number;
}

export default function MapComponent({ boxes, darkMode, onFetchAvailability, fitSignal }: MapComponentProps) {
  const mapRef = useRef<MapRef>(null);
  const [popupInfo, setPopupInfo] = useState<IBoxBoxLocation | null>(null);
  const [availability, setAvailability] = useState<BoxSize[] | null>(null);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const [cursor, setCursor] = useState<string>('auto');
  const [mapReady, setMapReady] = useState(false);

  // Convert boxes to GeoJSON, skipping any with unusable coordinates
  const geojson = useMemo<FeatureCollection<Point>>(() => ({
    type: 'FeatureCollection',
    features: boxes.flatMap((box) => {
      const coordinates = boxLngLat(box);
      if (!coordinates) return [];
      return [{
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates },
        properties: {
          id: box.ADMId,
          name: box.ADMName,
          location: box.ADMLocation,
          address: box.AllAddress,
          generation: box.GenerationText,
          country: box.country,
        },
      }];
    }),
  }), [boxes]);

  // Cluster layer styles - using i郵箱 teal colors
  const clusterLayer: CircleLayerSpecification = useMemo(() => ({
    id: 'clusters',
    type: 'circle',
    source: 'ibox-boxes',
    filter: ['has', 'point_count'],
    paint: {
      // i郵箱 teal: #1bbabc (light) -> #0e9a9c (medium) -> #008080 (dark)
      'circle-color': ['step', ['get', 'point_count'], '#1bbabc', 10, '#0e9a9c', 30, '#008080'],
      'circle-radius': ['step', ['get', 'point_count'], 18, 10, 24, 30, 32],
      'circle-stroke-width': 2,
      'circle-stroke-color': darkMode ? '#262626' : '#ffffff',
    },
  }), [darkMode]);

  // Unclustered point layer - using i郵箱 teal
  const unclusteredPointLayer: CircleLayerSpecification = useMemo(() => ({
    id: 'unclustered-point',
    type: 'circle',
    source: 'ibox-boxes',
    filter: ['!', ['has', 'point_count']],
    paint: {
      'circle-color': '#1bbabc',
      'circle-radius': 8,
      'circle-stroke-width': 2,
      'circle-stroke-color': darkMode ? '#262626' : '#ffffff',
      'circle-opacity': 0.9,
    },
  }), [darkMode]);

  const handleMapClick = useCallback(async (event: MapLayerMouseEvent) => {
    const feature = event.features?.[0];
    if (!feature) {
      setPopupInfo(null);
      setAvailability(null);
      return;
    }

    // Handle cluster click: zoom to where the cluster splits apart
    if (feature.layer.id === 'clusters' && feature.geometry.type === 'Point') {
      const center = feature.geometry.coordinates as LngLat;
      const source = mapRef.current?.getSource('ibox-boxes') as GeoJSONSource | undefined;
      source?.getClusterExpansionZoom(feature.properties.cluster_id).then(
        (zoom) => mapRef.current?.flyTo({ center, zoom, duration: 500 }),
        (error: unknown) => console.error('Failed to expand cluster:', error),
      );
      return;
    }

    // Handle point click
    if (feature.layer.id === 'unclustered-point') {
      const box = boxes.find((b) => b.ADMId === feature.properties.id);
      if (box) {
        setPopupInfo(box);
        setAvailability(null);
        setLoadingAvailability(true);
        
        // Fetch real-time availability
        const result = await onFetchAvailability(box.ADMId, box.country).catch((error: unknown) => {
          console.error('Failed to fetch availability:', error);
          return null;
        });
        setAvailability(result ? sortBySize(result) : null);
        setLoadingAvailability(false);
      }
    }
  }, [boxes, onFetchAvailability]);

  const getMapStyle = () => {
    return darkMode
      ? 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
      : 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
  };

  const onMouseEnter = () => setCursor('pointer');
  const onMouseLeave = () => setCursor('auto');

  // Calculate total availability
  const { free: totalFree, total: totalBoxes } = totalAvailability(availability ?? []);

  const fitToFilteredBoxes = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    const coords = boxes.map(boxLngLat).filter((coord): coord is LngLat => coord !== null);
    const bounds = boundsOf(coords);

    if (!bounds) {
      map.flyTo({ center: [121.0, 23.5], zoom: 7, duration: 500 });
      return;
    }

    if (coords.length === 1) {
      map.flyTo({ center: coords[0], zoom: 14, duration: 500 });
      return;
    }

    map.fitBounds(bounds, {
      padding: { top: 80, bottom: 200, left: 80, right: 80 },
      duration: 700,
      maxZoom: 14,
    });
  }, [boxes]);

  // fitSignal is how the parent asks for a re-fit, so it's a dependency even though the body doesn't read it
  // biome-ignore lint/correctness/useExhaustiveDependencies: fitSignal is a trigger
  useEffect(() => {
    if (!mapReady) return;
    fitToFilteredBoxes();
  }, [mapReady, fitSignal, fitToFilteredBoxes]);

  return (
    <div className="absolute inset-0">
      <MapLibre
        ref={mapRef}
        initialViewState={{
          longitude: 121.0,
          latitude: 23.5,
          zoom: 7,
        }}
        style={{ width: '100%', height: '100%' }}
        mapStyle={getMapStyle()}
        interactiveLayerIds={['clusters', 'unclustered-point']}
        onClick={handleMapClick}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        cursor={cursor}
        onLoad={() => {
          setMapReady(true);
          fitToFilteredBoxes();
        }}
      >
        <Source
          id="ibox-boxes"
          type="geojson"
          data={geojson}
          cluster={true}
          clusterMaxZoom={14}
          clusterRadius={50}
        >
          <Layer {...clusterLayer} />
          <Layer
            id="cluster-count"
            type="symbol"
            source="ibox-boxes"
            filter={['has', 'point_count']}
            layout={{
              'text-field': ['get', 'point_count_abbreviated'],
              'text-size': 12,
              'text-allow-overlap': true,
            }}
            paint={{
              'text-color': '#ffffff',
            }}
          />
          <Layer {...unclusteredPointLayer} />
        </Source>

        {popupInfo && (
          <Popup
            longitude={parseFloat(popupInfo.Longitude)}
            latitude={parseFloat(popupInfo.Latitude)}
            anchor="bottom"
            onClose={() => {
              setPopupInfo(null);
              setAvailability(null);
            }}
            closeButton={false}
            closeOnClick={false}
            maxWidth="320px"
          >
            <div className="p-3 min-w-[280px]">
              {/* Header */}
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-neutral-700">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-white leading-tight">
                    {popupInfo.ADMName}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {popupInfo.GenerationText}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Package className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                  <button
                    type="button"
                    onClick={() => {
                      setPopupInfo(null);
                      setAvailability(null);
                    }}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-600 dark:hover:bg-neutral-800"
                    aria-label="關閉"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              {/* Location Info */}
              <div className="py-3 space-y-2 border-b border-neutral-200 dark:border-neutral-700">
                <p className="text-xs text-neutral-700 dark:text-neutral-300">
                  <span className="font-medium">地點:</span> {popupInfo.ADMLocation}
                </p>
                <p className="text-xs text-neutral-700 dark:text-neutral-300">
                  <span className="font-medium">地址:</span> {popupInfo.AllAddress}
                </p>
              </div>
              
              {/* Availability Section */}
              <div className="py-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-neutral-900 dark:text-white">
                    箱格可用數量
                  </p>
                  {loadingAvailability ? (
                    <LoaderCircle className="h-3 w-3 animate-spin text-neutral-400" />
                  ) : availability ? (
                    <span className={`text-xs font-medium ${
                      totalFree > 10 ? 'text-green-600 dark:text-green-400' :
                      totalFree > 0 ? 'text-yellow-600 dark:text-yellow-400' :
                      'text-red-600 dark:text-red-400'
                    }`}>
                      {totalFree}/{totalBoxes} 可用
                    </span>
                  ) : null}
                </div>
                
                {loadingAvailability ? (
                  <div className="flex items-center justify-center py-4">
                    <LoaderCircle className="h-5 w-5 animate-spin text-teal-600" />
                    <span className="ml-2 text-xs text-neutral-500">查詢中...</span>
                  </div>
                ) : availability ? (
                  <div className="space-y-1.5">
                    {availability.map((sizeInfo) => {
                      const available = sizeInfo.FreeCount;
                      const total = sizeInfo.TotalCount;
                      const percentage = total > 0 ? (available / total) * 100 : 0;
                      const sizeLabel = getSizeLabel(sizeInfo);
                      
                      return (
                        <div key={sizeKey(sizeInfo)} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 text-neutral-600 dark:text-neutral-400">
                            {sizeLabel && (
                              <span className="inline-flex items-center rounded-md bg-neutral-100 px-1.5 py-0.5 text-[11px] font-semibold text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                                {sizeLabel}
                              </span>
                            )}
                            <span>
                              {formatSizeCm(sizeInfo)} cm
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 bg-neutral-200 dark:bg-neutral-700 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all ${
                                  percentage > 50 ? 'bg-green-500' : 
                                  percentage > 20 ? 'bg-yellow-500' : 
                                  'bg-red-500'
                                }`}
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <span className={`font-medium min-w-[40px] text-right ${
                              percentage > 50 ? 'text-green-600 dark:text-green-400' :
                              percentage > 20 ? 'text-yellow-600 dark:text-yellow-400' :
                              'text-red-600 dark:text-red-400'
                            }`}>
                              {available}/{total}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-neutral-500 text-center py-2">
                    無法取得即時資料
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-700">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${popupInfo.Latitude},${popupInfo.Longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium rounded-lg transition-colors"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  導航
                </a>
                <a
                  href={`https://ezpost.post.gov.tw/ibox/index.html`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 py-2 px-3 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-xs font-medium rounded-lg transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  官網
                </a>
              </div>
            </div>
          </Popup>
        )}

        <NavigationControl position="top-right" />
        <GeolocateControl 
          position="top-right"
          trackUserLocation={true}
        />
      </MapLibre>
    </div>
  );
}
