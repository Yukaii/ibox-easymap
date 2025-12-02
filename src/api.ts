import type { IPostBoxLocation, BoxSize } from './types';

// Use proxy in development, direct URL needs a serverless function in production
const API_BASE = import.meta.env.DEV 
  ? '/api/ipost' 
  : '/api/ipost'; // In production, this should point to your proxy (e.g., Cloudflare Worker)

interface FilterMapResponse {
  ADMId: string;
  ADMName: string;
  AdmssInfo: BoxSize[];
  [key: string]: any;
}

/**
 * Fetch availability info for boxes near a specific location
 * Uses the same API endpoint but queries by a specific area
 */
export async function fetchNearbyAvailability(
  latitude: number,
  longitude: number,
  boxes: IPostBoxLocation[]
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
  boxes: IPostBoxLocation[]
): IPostBoxLocation | null {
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
  boxes: IPostBoxLocation[],
  radiusKm: number = 5
): IPostBoxLocation[] {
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
