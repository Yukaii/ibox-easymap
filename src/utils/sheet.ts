/** How far ahead (ms) a release velocity is projected when choosing where the sheet settles. */
const PROJECTION_MS = 200;
/** A release faster than this (px/ms) always moves at least one snap in its direction. */
const FLICK_VELOCITY = 0.4;

/**
 * Where a released sheet settles. `heights` are the snap heights in ascending order, `height` the
 * sheet's visible height at release, `velocity` its growth rate in px/ms (positive = dragged up),
 * `from` the index it was dragged from. Returns a snap index.
 */
export function settleSnap(heights: readonly number[], height: number, velocity: number, from: number): number {
  const projected = height + velocity * PROJECTION_MS;
  let best = 0;
  for (let i = 1; i < heights.length; i++) {
    if (Math.abs(heights[i] - projected) < Math.abs(heights[best] - projected)) best = i;
  }
  if (best === from && Math.abs(velocity) > FLICK_VELOCITY) {
    best = Math.min(heights.length - 1, Math.max(0, from + Math.sign(velocity)));
  }
  return best;
}

/** Dragging past the first or last snap moves at a third of the finger's pace. */
export function rubberBand(height: number, min: number, max: number): number {
  if (height < min) return min - (min - height) / 3;
  if (height > max) return max + (height - max) / 3;
  return height;
}

/** Velocity (px/ms) over the most recent samples, ignoring anything older than `windowMs`. */
export function releaseVelocity(samples: readonly { t: number; y: number }[], windowMs = 100): number {
  if (samples.length < 2) return 0;
  const last = samples[samples.length - 1];
  let first = samples[samples.length - 2];
  for (let i = samples.length - 2; i >= 0; i--) {
    if (last.t - samples[i].t > windowMs) break;
    first = samples[i];
  }
  const dt = last.t - first.t;
  return dt > 0 ? (last.y - first.y) / dt : 0;
}
