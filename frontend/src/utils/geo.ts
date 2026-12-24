/** Drivers farther than this are treated as outside the job's service area. */
const MAX_SERVICE_RADIUS_KM = 150;

/** Straight-line (haversine) distance in kilometres. */
function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Estimate road distance (1.3x straight line) and drive time (45 km/h plus 5 minutes
 * preparation, 5 minutes minimum). etaMinutes is null outside the service radius.
 */
export function estimateDrive(fromLat: number, fromLng: number, toLat: number, toLng: number) {
  const distanceKm = Math.round(calculateDistanceKm(fromLat, fromLng, toLat, toLng) * 1.3 * 10) / 10;
  const isOutOfRegion = distanceKm > MAX_SERVICE_RADIUS_KM;
  const etaMinutes = isOutOfRegion ? null : Math.max(5, Math.round((distanceKm / 45) * 60) + 5);
  return { distanceKm, etaMinutes, isOutOfRegion };
}
