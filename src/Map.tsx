import { useRef, useState, useMemo, useCallback, useEffect } from 'react';
import MapLibre, { Source, Layer, Popup, NavigationControl, GeolocateControl } from 'react-map-gl/maplibre';
import type { MapRef } from 'react-map-gl';
import type { CircleLayer } from 'maplibre-gl';
import type { IBoxBoxLocation, BoxSize } from './types';
import { Navigation, Package, Loader2, ExternalLink, X } from 'lucide-react';
import 'maplibre-gl/dist/maplibre-gl.css';

const SIZE_ORDER_MAP: Record<string, number> = {
  '900x500x470': 0,
  '500x500x470': 1,
  '340x310x470': 2,
  '340x270x470': 3,
  '340x240x470': 4,
  '340x170x470': 5,
  '340x120x470': 6,
  '140x170x470': 7,
};

const SIZE_LABELS: Record<string, string> = {
  '900x500x470': '超大箱',
  '500x500x470': '加大箱',
  '340x310x470': '特大箱',
  '340x270x470': '大箱',
  '340x240x470': '寬中箱',
  '340x170x470': '中箱',
  '340x120x470': '薄箱',
  '140x170x470': '小箱',
};

const sizeKey = (size: BoxSize) => `${size.Width}x${size.High}x${size.Deep}`;

const formatDimensionCm = (value: number) => {
  const cmValue = value / 10;
  return Number.isInteger(cmValue) ? cmValue.toString() : cmValue.toFixed(1);
};

const formatSizeCm = (size: BoxSize) => 
  `${formatDimensionCm(size.Width)}×${formatDimensionCm(size.High)}×${formatDimensionCm(size.Deep)}`;

function sortAvailabilityBySize(sizes: BoxSize[]) {
  return [...sizes].sort((a, b) => {
    const keyA = sizeKey(a);
    const keyB = sizeKey(b);
    const orderA = SIZE_ORDER_MAP[keyA];
    const orderB = SIZE_ORDER_MAP[keyB];

    if (orderA !== undefined && orderB !== undefined) {
      return orderA - orderB;
    }
    if (orderA !== undefined) return -1;
    if (orderB !== undefined) return 1;

    const volumeA = a.Width * a.High * a.Deep;
    const volumeB = b.Width * b.High * b.Deep;
    return volumeB - volumeA;
  });
}

const getSizeLabel = (size: BoxSize) => SIZE_LABELS[sizeKey(size)];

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

  // Convert boxes to GeoJSON
  const geojson = useMemo(() => ({
    type: 'FeatureCollection' as const,
    features: boxes.map((box) => ({
      type: 'Feature' as const,
      geometry: {
        type: 'Point' as const,
        coordinates: [parseFloat(box.Longitude), parseFloat(box.Latitude)],
      },
      properties: {
        id: box.ADMId,
        name: box.ADMName,
        location: box.ADMLocation,
        address: box.AllAddress,
        generation: box.GenerationText,
        country: box.country,
      },
    })),
  }), [boxes]);

  // Cluster layer styles - using i郵箱 teal colors
  const clusterLayer: CircleLayer = useMemo(() => ({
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
  const unclusteredPointLayer: CircleLayer = useMemo(() => ({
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

  const handleMapClick = useCallback(async (event: any) => {
    const features = event.features;
    if (!features || features.length === 0) {
      setPopupInfo(null);
      setAvailability(null);
      return;
    }

    const feature = features[0];

    // Handle cluster click
    if (feature.layer.id === 'clusters') {
      const clusterId = feature.properties.cluster_id;
      const source: any = mapRef.current?.getMap().getSource('ibox-boxes');

      source.getClusterExpansionZoom(clusterId, (err: any, zoom: number) => {
        if (err) return;
        mapRef.current?.flyTo({
          center: feature.geometry.coordinates,
          zoom: zoom,
          duration: 500,
        });
      });
    }

    // Handle point click
    if (feature.layer.id === 'unclustered-point') {
      const box = boxes.find((b) => b.ADMId === feature.properties.id);
      if (box) {
        setPopupInfo(box);
        setAvailability(null);
        setLoadingAvailability(true);
        
        // Fetch real-time availability
        try {
          const result = await onFetchAvailability(box.ADMId, box.country);
          setAvailability(result ? sortAvailabilityBySize(result) : null);
        } catch (error) {
          console.error('Failed to fetch availability:', error);
        } finally {
          setLoadingAvailability(false);
        }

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
  const totalFree = availability?.reduce((sum, info) => sum + info.FreeCount, 0) ?? 0;
  const totalBoxes = availability?.reduce((sum, info) => sum + info.TotalCount, 0) ?? 0;

  const fitToFilteredBoxes = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    const coords = boxes
      .map((box) => [parseFloat(box.Longitude), parseFloat(box.Latitude)] as const)
      .filter(([lng, lat]) =>
        Number.isFinite(lng) &&
        Number.isFinite(lat) &&
        Math.abs(lat) <= 90 &&
        Math.abs(lng) <= 180
      );

    if (coords.length === 0) {
      map.flyTo({ center: [121.0, 23.5], zoom: 7, duration: 500 });
      return;
    }

    if (coords.length === 1) {
      map.flyTo({ center: coords[0], zoom: 14, duration: 500 });
      return;
    }

    const lngs = coords.map(([lng]) => lng);
    const lats = coords.map(([, lat]) => lat);
    const bounds: [[number, number], [number, number]] = [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ];

    map.fitBounds(bounds, {
      padding: { top: 80, bottom: 200, left: 80, right: 80 },
      duration: 700,
      maxZoom: 14,
    });
  }, [boxes]);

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
          data={geojson as any}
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
                    <Loader2 className="h-3 w-3 animate-spin text-neutral-400" />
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
                    <Loader2 className="h-5 w-5 animate-spin text-teal-600" />
                    <span className="ml-2 text-xs text-neutral-500">查詢中...</span>
                  </div>
                ) : availability ? (
                  <div className="space-y-1.5">
                    {availability.map((sizeInfo, idx) => {
                      const available = sizeInfo.FreeCount;
                      const total = sizeInfo.TotalCount;
                      const percentage = total > 0 ? (available / total) * 100 : 0;
                      const sizeLabel = getSizeLabel(sizeInfo);
                      
                      return (
                        <div key={idx} className="flex items-center justify-between text-xs">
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
