export * from './constants.js';
export * from './locations.js';

export function formatDistance(distanceMeters) {
  if (distanceMeters === null || distanceMeters === undefined || Number.isNaN(Number(distanceMeters))) {
    return null;
  }
  const meters = Number(distanceMeters);
  if (meters < 1000) {
    return `${Math.round(meters / 10) * 10 || 10} m`;
  }
  const km = meters / 1000;
  return `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
}

export function slugifyText(value = '') {
  return String(value)
    .toLowerCase()
    .trim()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
