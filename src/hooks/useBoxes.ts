import type { FeatureCollection, Point } from 'geojson';
import { useEffect, useState } from 'react';
import { fetchBoxLocations } from '../api';
import type { IBoxBoxLocation } from '../types';
import { positionOf } from '../utils/box';

export interface BoxData {
  boxes: IBoxBoxLocation[];
  byId: Map<string, IBoxBoxLocation>;
  /** Built once per load, so the map source never re-uploads on re-render. `n` is how many boxes share the spot. */
  geojson: FeatureCollection<Point, { id: string; n: number }>;
}

export type BoxesState = { status: 'loading' } | { status: 'error' } | ({ status: 'ready' } & BoxData);

export function toBoxData(boxes: IBoxBoxLocation[]): BoxData {
  // Several lockers at one post office share coordinates exactly and draw as one dot
  const perSpot = new Map<string, number>();
  for (const box of boxes) {
    const position = positionOf(box);
    if (position) perSpot.set(position.join(), (perSpot.get(position.join()) ?? 0) + 1);
  }
  return {
    boxes,
    byId: new Map(boxes.map((box) => [box.ADMId, box])),
    geojson: {
      type: 'FeatureCollection',
      features: boxes.flatMap((box) => {
        const coordinates = positionOf(box);
        if (!coordinates) return [];
        return [{ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates }, properties: { id: box.ADMId, n: perSpot.get(coordinates.join()) ?? 1 } }];
      }),
    },
  };
}

/** Loads `/ibox-boxes.json` (cached by the service worker for offline use). */
export function useBoxes() {
  const [state, setState] = useState<BoxesState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` is the retry trigger
  useEffect(() => {
    let cancelled = false;
    fetchBoxLocations().then(
      (boxes) => {
        if (!cancelled) setState({ status: 'ready', ...toBoxData(boxes) });
      },
      (error: unknown) => {
        console.error('Failed to load boxes:', error);
        if (!cancelled) setState({ status: 'error' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = () => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  };

  return { state, retry };
}
