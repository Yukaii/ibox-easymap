import type { IBoxBoxLocation } from '../types';
import { boxLngLat, type LngLat } from './geo';

const positions = new WeakMap<IBoxBoxLocation, LngLat | null>();

/** The box's position, parsed once per box object (lists and sorting ask for it often). */
export function positionOf(box: IBoxBoxLocation): LngLat | null {
  let position = positions.get(box);
  if (position === undefined) {
    position = boxLngLat(box);
    positions.set(box, position);
  }
  return position;
}

/** Every name ends in ｉ郵箱 (English: i-Box); lists drop it ("臺北永春郵局ｉ郵箱" → "臺北永春郵局"). */
export function shortName(name: string): string {
  const short = name.replace(/\s*(?:[ｉi]郵箱|i-Box)$/u, '').trim();
  return short.length > 0 ? short : name;
}
