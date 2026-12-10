export const KAABA_LATITUDE = 21.422487;
export const KAABA_LONGITUDE = 39.826206;
const EARTH_RADIUS_KM = 6371.0;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180.0;
}

function toDegrees(rad: number): number {
  return (rad * 180.0) / Math.PI;
}

/**
 * Computes great-circle initial bearing (degrees clockwise from True North, [0, 360))
 * from [latitude], [longitude] to the Kaaba in Makkah.
 */
export function calculateQiblaBearing(latitude: number, longitude: number): number {
  const lat1 = toRadians(latitude);
  const lat2 = toRadians(KAABA_LATITUDE);
  const deltaLon = toRadians(KAABA_LONGITUDE - longitude);

  const y = Math.sin(deltaLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);
  const bearingRad = Math.atan2(y, x);
  return ((toDegrees(bearingRad) % 360.0) + 360.0) % 360.0;
}

/**
 * Computes great-circle distance in kilometers from [latitude], [longitude] to the Kaaba.
 */
export function calculateDistanceKm(latitude: number, longitude: number): number {
  const lat1 = toRadians(latitude);
  const lat2 = toRadians(KAABA_LATITUDE);
  const dLat = toRadians(KAABA_LATITUDE - latitude);
  const dLon = toRadians(KAABA_LONGITUDE - longitude);

  const a =
    Math.sin(dLat / 2.0) * Math.sin(dLat / 2.0) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2.0) * Math.sin(dLon / 2.0);
  const c = 2.0 * Math.atan2(Math.sqrt(a), Math.sqrt(1.0 - a));
  return EARTH_RADIUS_KM * c;
}

export function normalizeAngle(angle: number): number {
  const mod = angle % 360;
  return mod < 0 ? mod + 360 : mod;
}

/**
 * Signed shortest angular difference in [-180, 180] from [from] to [to].
 */
export function shortestAngleDelta(from: number, to: number): number {
  const diff = (((to - from + 540) % 360 + 360) % 360) - 180;
  return diff < -180 ? diff + 360 : diff;
}

/**
 * Wrap-safe low-pass filter on compass azimuth angles.
 */
export function smoothAngle(current: number, target: number, alpha = 0.15): number {
  const clampedAlpha = Math.min(1, Math.max(0.01, alpha));
  const delta = shortestAngleDelta(current, target);
  return normalizeAngle(current + delta * clampedAlpha);
}

export function isAlignedWithQibla(
  headingDegrees: number,
  qiblaBearingDegrees: number,
  toleranceDegrees = 5,
): boolean {
  return Math.abs(shortestAngleDelta(headingDegrees, qiblaBearingDegrees)) <= toleranceDegrees;
}

const DIRECTIONS = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
] as const;

export function cardinalDirection(degrees: number): string {
  const normalized = ((degrees % 360.0) + 360.0) % 360.0;
  const index = Math.floor((normalized + 11.25) / 22.5) % DIRECTIONS.length;
  return DIRECTIONS[index];
}

const KNOWN_CITIES: Record<string, readonly [number, number]> = {
  mumbai: [19.076, 72.8777],
  delhi: [28.6139, 77.209],
  'new delhi': [28.6139, 77.209],
  hyderabad: [17.385, 78.4867],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  kolkata: [22.5726, 88.3639],
  chennai: [13.0827, 80.2707],
  pune: [18.5204, 73.8567],
  ahmedabad: [23.0225, 72.5714],
  lucknow: [26.8467, 80.9462],
  karachi: [24.8607, 67.0011],
  lahore: [31.5204, 74.3587],
  islamabad: [33.6844, 73.0479],
  dhaka: [23.8103, 90.4125],
  dubai: [25.2048, 55.2708],
  'abu dhabi': [24.4539, 54.3773],
  riyadh: [24.7136, 46.6753],
  jeddah: [21.4858, 39.1925],
  madinah: [24.5247, 39.5692],
  medina: [24.5247, 39.5692],
  cairo: [30.0444, 31.2357],
  istanbul: [41.0082, 28.9784],
  london: [51.5072, -0.1276],
  birmingham: [52.4862, -1.8904],
  paris: [48.8566, 2.3522],
  'new york': [40.7128, -74.006],
  chicago: [41.8781, -87.6298],
  'los angeles': [34.0522, -118.2437],
  toronto: [43.6532, -79.3832],
  'kuala lumpur': [3.139, 101.6869],
  jakarta: [-6.2088, 106.8456],
  singapore: [1.3521, 103.8198],
  sydney: [-33.8688, 151.2093],
  melbourne: [-37.8136, 144.9631],
};

export function resolveCityCoordinates(city: string): readonly [number, number] {
  const key = city.trim().toLowerCase();
  return KNOWN_CITIES[key] ?? [19.076, 72.8777];
}
