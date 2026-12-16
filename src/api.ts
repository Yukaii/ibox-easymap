import type { IBoxBoxLocation, BoxSize } from './types';

// Use proxy in development, configurable URL for production
// Set VITE_API_BASE_URL in GitHub secrets/variables for production deployment
const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/ibox';

interface FilterMapResponse {
  ADMId: string;
  ADMName: string;
  AdmssInfo: BoxSize[];
  [key: string]: unknown;
}

/** Fetch the static box locations dumped from the data branch (`public/ibox-boxes.json`). */
export async function fetchBoxLocations(): Promise<IBoxBoxLocation[]> {
  const response = await fetch('/ibox-boxes.json');
  if (!response.ok) throw new Error(`Failed to load box locations: HTTP ${response.status}`);
  return response.json();
}

/**
 * Fetch availability info for boxes near a specific location
 * Uses the same API endpoint but queries by a specific area
 */
export async function fetchNearbyAvailability(
  latitude: number,
  longitude: number,
  boxes: IBoxBoxLocation[]
): Promise<Map<string, BoxSize[]>> {
  // Find the county for this location from our existing data
  // We'll use the nearest box's county to make the API call
  const nearestBox = findNearestBox(latitude, longitude, boxes);
  if (!nearestBox) {
    return new Map();
  }

  try {
    const response = await fetch(`${API_BASE}/filterMapData2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        countryName: nearestBox.country,
        cityName: nearestBox.city,
        address: '',
        ADMId: '',
        Req_Origin: '',
        Req_Referer: '',
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch availability');
    }

    const data: FilterMapResponse[] = await response.json();
    
    // Create a map of ADMId -> AdmssInfo
    const availabilityMap = new Map<string, BoxSize[]>();
    for (const box of data) {
      if (box.AdmssInfo) {
        availabilityMap.set(box.ADMId, box.AdmssInfo);
      }
    }

    return availabilityMap;
  } catch (error) {
    console.error('Error fetching availability:', error);
    return new Map();
  }
}

/**
 * Fetch availability for a single box by ADMId
 */
export async function fetchBoxAvailability(
  admId: string,
  countryName: string
): Promise<BoxSize[] | null> {
  try {
    const response = await fetch(`${API_BASE}/filterMapData2`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        countryName: countryName,
        cityName: '',
        address: '',
        ADMId: admId,
        Req_Origin: '',
        Req_Referer: '',
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch availability');
    }

    const data: FilterMapResponse[] = await response.json();
    const box = data.find(b => b.ADMId === admId);
    
    return box?.AdmssInfo || null;
  } catch (error) {
    console.error('Error fetching box availability:', error);
    return null;
  }
}

/**
 * Find the nearest box to a given location
 */
function findNearestBox(
  latitude: number,
  longitude: number,
  boxes: IBoxBoxLocation[]
): IBoxBoxLocation | null {
  if (boxes.length === 0) return null;

  let nearest = boxes[0];
  let minDistance = calculateDistance(
    latitude,
    longitude,
    parseFloat(boxes[0].Latitude),
    parseFloat(boxes[0].Longitude)
  );

  for (const box of boxes) {
    const distance = calculateDistance(
      latitude,
      longitude,
      parseFloat(box.Latitude),
      parseFloat(box.Longitude)
    );
    if (distance < minDistance) {
      minDistance = distance;
      nearest = box;
    }
  }

  return nearest;
}

/**
 * Calculate distance between two coordinates using Haversine formula
 */
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}

/**
 * Get boxes within a certain radius (in km)
 */
export function getBoxesInRadius(
  latitude: number,
  longitude: number,
  boxes: IBoxBoxLocation[],
  radiusKm: number = 5
): IBoxBoxLocation[] {
  return boxes.filter(box => {
    const distance = calculateDistance(
      latitude,
      longitude,
      parseFloat(box.Latitude),
      parseFloat(box.Longitude)
    );
    return distance <= radiusKm;
  });
}
