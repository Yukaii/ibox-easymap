import { useEffect, useState } from 'react';

/** The current time, re-read every `intervalMs`, for "3 分鐘前" labels and staleness checks. */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
