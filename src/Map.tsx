import { useRef, useState, useMemo, useCallback } from 'react';
import MapLibre, { Source, Layer, Popup, NavigationControl, Marker } from 'react-map-gl/maplibre';
import type { MapRef } from 'react-map-gl';
import type { CircleLayer } from 'maplibre-gl';
import type { IPostBox } from './types';
import { Navigation, Package } from 'lucide-react';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapComponentProps {
  boxes: IPostBox[];
  darkMode: boolean;
}

export default function MapComponent({ boxes, darkMode }: MapComponentProps) {
  const mapRef = useRef<MapRef>(null);
  const [popupInfo, setPopupInfo] = useState<IPostBox | null>(null);
  const [cursor, setCursor] = useState<string>('auto');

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
        totalBoxes: box.AdmssInfo.reduce((sum, info) => sum + info.TotalCount, 0),
        freeBoxes: box.AdmssInfo.reduce((sum, info) => sum + info.FreeCount, 0),
      },
    })),
  }), [boxes]);

  // Cluster layer styles
  const clusterLayer: CircleLayer = useMemo(() => ({
    id: 'clusters',
    type: 'circle',
    source: 'ipost-boxes',
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': ['step', ['get', 'point_count'], '#3b82f6', 10, '#2563eb', 30, '#1e40af'],
      'circle-radius': ['step', ['get', 'point_count'], 20, 10, 30, 30, 40],
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
    },
  }), []);

  // Unclustered point layer - color by availability
  const unclusteredPointLayer: CircleLayer = useMemo(() => ({
    id: 'unclustered-point',
    type: 'circle',
    source: 'ipost-boxes',
    filter: ['!', ['has', 'point_count']],
    paint: {
      'circle-color': [
        'case',
        ['>', ['get', 'freeBoxes'], 10],
        '#22c55e',  // Green: many boxes available
        ['>', ['get', 'freeBoxes'], 5],
        '#eab308',  // Yellow: some boxes available
        ['>', ['get', 'freeBoxes'], 0],
        '#f97316',  // Orange: few boxes available
        '#ef4444'   // Red: no boxes available
      ],
      'circle-radius': 10,
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
      'circle-opacity': 0.9,
    },
  }), []);

  const handleMapClick = (event: any) => {
    const features = event.features;
    if (!features || features.length === 0) {
      setPopupInfo(null);
      return;
    }

    const feature = features[0];

    // Handle cluster click
    if (feature.layer.id === 'clusters') {
      const clusterId = feature.properties.cluster_id;
      const source: any = mapRef.current?.getMap().getSource('ipost-boxes');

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
      }
    }
  };

  const getMapStyle = () => {
    return darkMode
      ? 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
      : 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';
  };

  const onMouseEnter = () => setCursor('pointer');
  const onMouseLeave = () => setCursor('auto');

  return (
    <div className="absolute h-full w-full">
      <MapLibre
        ref={mapRef}
        initialViewState={{
          longitude: 121.5654,
          latitude: 24.0,
          zoom: 7,
        }}
        style={{ width: '100%', height: '100%' }}
        mapStyle={getMapStyle()}
        interactiveLayerIds={['clusters', 'unclustered-point']}
        onClick={handleMapClick}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        cursor={cursor}
      >
        <Source
          id="ipost-boxes"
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
            source="ipost-boxes"
            filter={['has', 'point_count']}
            layout={{
              'text-field': ['get', 'point_count_abbreviated'],
              'text-size': 14,
              'text-allow-overlap': true,
            }}
            paint={{
              'text-color': '#ffffff',
              'text-halo-color': '#000000',
              'text-halo-width': 1,
            }}
          />
          <Layer {...unclusteredPointLayer} />
        </Source>

        {popupInfo && (
          <Popup
            longitude={parseFloat(popupInfo.Longitude)}
            latitude={parseFloat(popupInfo.Latitude)}
            anchor="bottom"
            onClose={() => setPopupInfo(null)}
            closeButton={true}
            closeOnClick={false}
          >
            <div style={{ minWidth: '240px', padding: '12px', paddingTop: '10px' }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '8px',
                marginBottom: '10px',
                borderBottom: `1px solid ${darkMode ? '#404040' : '#e5e5e5'}`,
                paddingBottom: '8px',
              }}>
                <h3 style={{
                  margin: '0',
                  fontSize: '15px',
                  fontWeight: '600',
                  color: darkMode ? '#ffffff' : '#000000',
                  flex: 1,
                  lineHeight: '1.4',
                }}>
                  {popupInfo.ADMName}
                </h3>
                <Package className="h-5 w-5 text-blue-600" />
              </div>
              <p style={{ margin: '6px 0', fontSize: '13px', color: darkMode ? '#d4d4d4' : '#262626' }}>
                <strong>地點:</strong> {popupInfo.ADMLocation}
              </p>
              <p style={{ margin: '6px 0', fontSize: '13px', color: darkMode ? '#d4d4d4' : '#262626' }}>
                <strong>地址:</strong> {popupInfo.AllAddress}
              </p>
              <p style={{ margin: '6px 0', fontSize: '13px', color: darkMode ? '#d4d4d4' : '#262626' }}>
                <strong>類型:</strong> {popupInfo.GenerationText}
              </p>
              
              {/* Box size availability */}
              <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: `1px solid ${darkMode ? '#404040' : '#e5e5e5'}` }}>
                <p style={{ fontSize: '12px', fontWeight: '600', marginBottom: '6px', color: darkMode ? '#ffffff' : '#000000' }}>
                  箱格可用數量:
                </p>
                {popupInfo.AdmssInfo.map((sizeInfo, idx) => {
                  const available = sizeInfo.FreeCount;
                  const total = sizeInfo.TotalCount;
                  const percentage = (available / total) * 100;
                  const statusColor = percentage > 50 ? '#22c55e' : percentage > 20 ? '#eab308' : '#ef4444';
                  
                  return (
                    <div key={idx} style={{ fontSize: '11px', marginBottom: '4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: darkMode ? '#d4d4d4' : '#525252' }}>
                        {sizeInfo.Width}×{sizeInfo.High}×{sizeInfo.Deep} mm
                      </span>
                      <span style={{ fontWeight: '600', color: statusColor }}>
                        {available}/{total}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Navigation button */}
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${popupInfo.Latitude},${popupInfo.Longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  marginTop: '12px',
                  padding: '8px',
                  backgroundColor: darkMode ? '#1a1a1a' : '#f5f5f5',
                  color: darkMode ? '#ffffff' : '#000000',
                  border: `1px solid ${darkMode ? '#404040' : '#d4d4d4'}`,
                  borderRadius: '6px',
                  fontSize: '13px',
                  fontWeight: '500',
                  textDecoration: 'none',
                  transition: 'all 0.2s',
                }}
              >
                <Navigation size={14} />
                <span>導航</span>
              </a>
            </div>
          </Popup>
        )}

        <NavigationControl position="top-right" />
      </MapLibre>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 z-10 rounded-lg border border-neutral-300 bg-white/95 backdrop-blur-sm px-4 py-3 shadow-lg dark:border-neutral-700 dark:bg-black/90">
        <h4 className="text-sm font-semibold mb-2 text-black dark:text-white">可用箱格</h4>
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-green-500"></div>
            <span className="text-neutral-700 dark:text-neutral-300">充足 (10+)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-yellow-500"></div>
            <span className="text-neutral-700 dark:text-neutral-300">普通 (6-10)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-orange-500"></div>
            <span className="text-neutral-700 dark:text-neutral-300">較少 (1-5)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full bg-red-500"></div>
            <span className="text-neutral-700 dark:text-neutral-300">已滿 (0)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
