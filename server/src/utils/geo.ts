export interface GeoPoint {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
}

/**
 * Haversine distance in kilometers between two [lng, lat] points.
 */
export function haversineDistanceKm(
  coordsA: [number, number],
  coordsB: [number, number]
): number {
  const [lng1, lat1] = coordsA;
  const [lng2, lat2] = coordsB;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

/**
 * Rounds coordinates slightly (~250m precision) for public map views to protect exact home addresses.
 */
export function approximateCoordinates(
  coordinates: [number, number]
): [number, number] {
  const [lng, lat] = coordinates;
  return [Number(lng.toFixed(3)), Number(lat.toFixed(3))];
}
