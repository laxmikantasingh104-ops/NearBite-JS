import { PRESET_LOCATIONS } from '@nearbite/shared';
import { env } from '../config/env.js';

/**
 * Provider-independent Geocoding Adapter: `manual` | `nominatim` | `opencage`.
 * Always returns coordinates in GeoJSON [longitude, latitude] order.
 */
export async function geocodeAddress(query) {
  const trimmed = String(query || '').trim();
  if (!trimmed) return [];

  if (env.GEOCODING_PROVIDER === 'nominatim') {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(trimmed)}`;
    const response = await fetch(url, {
      headers: { 'User-Agent': env.GEOCODING_USER_AGENT },
    });
    if (!response.ok) return [];
    const items = await response.json();
    return items.map((item) => ({
      label: item.display_name,
      coordinates: [Number(item.lon), Number(item.lat)],
      provider: 'nominatim',
    }));
  }

  if (env.GEOCODING_PROVIDER === 'opencage' && env.OPENCAGE_API_KEY) {
    const url = `https://api.opencagedata.com/geocode/v1/json?limit=5&key=${encodeURIComponent(
      env.OPENCAGE_API_KEY
    )}&q=${encodeURIComponent(trimmed)}`;
    const response = await fetch(url);
    if (!response.ok) return [];
    const data = await response.json();
    return (data.results || []).map((item) => ({
      label: item.formatted,
      coordinates: [Number(item.geometry.lng), Number(item.geometry.lat)],
      provider: 'opencage',
    }));
  }

  // Default manual adapter: match against built-in city/area presets
  const lower = trimmed.toLowerCase();
  return PRESET_LOCATIONS.filter(
    (loc) =>
      loc.label.toLowerCase().includes(lower) ||
      loc.city.toLowerCase().includes(lower) ||
      loc.area.toLowerCase().includes(lower)
  ).map((loc) => ({
    label: loc.label,
    city: loc.city,
    area: loc.area,
    coordinates: loc.coordinates,
    provider: 'manual',
  }));
}
