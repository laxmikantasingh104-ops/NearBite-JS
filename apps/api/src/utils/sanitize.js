export function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function cleanText(value = '', maxLength = 2000) {
  return String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function parsePagination(query = {}, defaultLimit = 12, maxLimit = 50) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function isValidObjectIdString(value) {
  return typeof value === 'string' && /^[a-fA-F0-9]{24}$/.test(value);
}

/**
 * Haversine distance in meters between two [lng, lat] points.
 * Used as a pure server-side calculation when enriching results.
 */
export function calculateDistanceMeters(fromCoords, toCoords) {
  if (
    !Array.isArray(fromCoords) ||
    !Array.isArray(toCoords) ||
    fromCoords.length !== 2 ||
    toCoords.length !== 2
  ) {
    return null;
  }
  const [lng1, lat1] = fromCoords.map(Number);
  const [lng2, lat2] = toCoords.map(Number);
  if ([lng1, lat1, lng2, lat2].some((v) => !Number.isFinite(v))) return null;

  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}
