import { useEffect, useRef, useState } from 'react';
import type { LngLat } from '../utils/geo';

export type LocateStatus = 'idle' | 'locating' | 'located' | 'denied' | 'unavailable';

export interface GeolocationState {
  status: LocateStatus;
  position: LngLat | null;
  /** Accuracy radius in metres */
  accuracy: number | null;
}

const OPTIONS: PositionOptions = { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 };

/**
 * The visitor's position. Nothing is asked until `locate()` (a tap), except when the permission
 * is already granted: then it starts on its own, so returning visitors land on a sorted list.
 * Once located it keeps watching, so distances follow the visitor as they walk.
 */
export function useGeolocation() {
  const [state, setState] = useState<GeolocationState>({ status: 'idle', position: null, accuracy: null });
  const watchId = useRef<number | null>(null);
  const onFix = useRef<((position: LngLat) => void) | null>(null);
  /** The latest fix, for callbacks that outlive the render they were created in */
  const lastFix = useRef<LngLat | null>(null);

  const stopWatching = () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
  };

  const start = () => {
    if (!('geolocation' in navigator)) {
      setState((s) => ({ ...s, status: 'unavailable' }));
      return;
    }
    if (watchId.current !== null) return;
    setState((s) => ({ ...s, status: s.position ? 'located' : 'locating' }));
    watchId.current = navigator.geolocation.watchPosition(
      (fix) => {
        const position: LngLat = [fix.coords.longitude, fix.coords.latitude];
        lastFix.current = position;
        setState({ status: 'located', position, accuracy: fix.coords.accuracy });
        const callback = onFix.current;
        onFix.current = null;
        callback?.(position);
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          stopWatching();
          onFix.current = null;
          lastFix.current = null;
          setState({ status: 'denied', position: null, accuracy: null });
        } else if (!lastFix.current) {
          // No fix yet: give up and say so (a later tap tries again)
          stopWatching();
          onFix.current = null;
          setState((s) => ({ ...s, status: 'unavailable' }));
        }
        // With a fix already, a timeout while watching just keeps the last position
      },
      OPTIONS,
    );
  };

  /** Starts locating; `then` runs with the next fix (or right away when already located). */
  const locate = (then?: (position: LngLat) => void) => {
    if (lastFix.current && watchId.current !== null) {
      then?.(lastFix.current);
      return;
    }
    onFix.current = then ?? null;
    start();
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: checks the permission once on mount
  useEffect(() => {
    let cancelled = false;
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((permission) => {
        if (!cancelled && permission.state === 'granted') start();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      stopWatching();
    };
  }, []);

  return { ...state, locate };
}
