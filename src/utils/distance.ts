import { Coordinates, Spot, SupportedLang } from '../types';

/**
 * Calculates great-circle distance between two points on the Earth (Haversine formula).
 * Returns distance in kilometers (km).
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's mean radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Nicely formats a distance value (e.g., "450m" if < 1km, or "2.4km").
 */
export function formatDistance(distanceKm: number | undefined): string {
  if (distanceKm === undefined || isNaN(distanceKm)) return '';
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters}m`;
  }
  return `${distanceKm.toFixed(1)}km`;
}

/**
 * Default simulated coordinate in Nichinan (JR Nichinan Station & city center)
 * useful if geolocation is denied or during development/testing.
 */
export const DEFAULT_NICHINAN_COORDS: Coordinates = {
  lat: 31.6022,
  lng: 131.3783,
};

/**
 * Returns the nearest spot and distance from a given coordinate.
 */
export function getNearestSpot(
  lat: number,
  lng: number,
  spots: Spot[]
): { spot: Spot; distanceKm: number } | null {
  if (!spots.length) return null;
  let bestSpot = spots[0];
  let bestDist = calculateDistanceKm(lat, lng, spots[0].lat, spots[0].lng);
  for (let i = 1; i < spots.length; i++) {
    const d = calculateDistanceKm(lat, lng, spots[i].lat, spots[i].lng);
    if (d < bestDist) {
      bestDist = d;
      bestSpot = spots[i];
    }
  }
  return { spot: bestSpot, distanceKm: bestDist };
}

/**
 * Reverse geocodes coordinates into a human-readable local place name using OpenStreetMap Nominatim.
 * Returns null gracefully on network errors or timeouts.
 */
export async function reverseGeocodeLocation(
  lat: number,
  lng: number,
  lang: SupportedLang
): Promise<string | null> {
  const acceptLang =
    lang === 'ja' ? 'ja' : lang === 'zh' ? 'zh-TW,zh' : lang === 'ko' ? 'ko' : 'en';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&zoom=16&addressdetails=1&accept-language=${encodeURIComponent(
      acceptLang
    )}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address;
    if (!addr) {
      return typeof data?.display_name === 'string'
        ? data.display_name.split(',').slice(0, 3).join(' ')
        : null;
    }

    const parts = [
      addr.province || addr.state,
      addr.city || addr.town || addr.village || addr.county,
      addr.suburb || addr.quarter || addr.neighbourhood || addr.road,
    ].filter(Boolean);

    if (parts.length > 0) {
      return lang === 'ja' || lang === 'zh' ? parts.join('') : parts.join(', ');
    }
    return typeof data?.display_name === 'string'
      ? data.display_name.split(',').slice(0, 3).join(' ')
      : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Extracts latitude/longitude from Google Maps URLs (e.g. /@31.6336,131.3538 or ?q=31.63,131.35)
 * or plain "lat, lng" strings.
 */
export function parseCoordinatesFromInput(input: string): Coordinates | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const atMatch = trimmed.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    const lat = parseFloat(atMatch[1]);
    const lng = parseFloat(atMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  const queryMatch = trimmed.match(/[?&](?:q|ll|destination)=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (queryMatch) {
    const lat = parseFloat(queryMatch[1]);
    const lng = parseFloat(queryMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  const plainMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*[,、\s]\s*(-?\d+(?:\.\d+)?)$/);
  if (plainMatch) {
    const lat = parseFloat(plainMatch[1]);
    const lng = parseFloat(plainMatch[2]);
    if (isValidLatLng(lat, lng)) return { lat, lng };
  }

  return null;
}

function isValidLatLng(lat: number, lng: number): boolean {
  return !isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

