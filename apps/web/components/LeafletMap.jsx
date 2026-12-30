'use client';

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

const DEFAULT_TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const DEFAULT_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_TILE_ATTRIBUTION || '&copy; OpenStreetMap contributors';

/**
 * Interactive Leaflet map component supporting:
 * - Configurable map tile provider (env or /api/v1/config/public)
 * - Real business markers using stored GeoJSON [lng, lat] coordinates
 * - Popups + selected marker highlight
 * - Safe client-only loading for Next.js App Router
 */
export function LeafletMap({
  businesses = [],
  center = [20.2906, 85.8442], // [lat, lng] for Leaflet
  zoom = 13,
  selectedId = null,
  onSelectBusiness,
  tileUrl = DEFAULT_TILE_URL,
  attribution = DEFAULT_ATTRIBUTION,
  heightClass = 'h-[480px]',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const leafletRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function initMap() {
      const L = (await import('leaflet')).default;
      if (!active || !containerRef.current) return;
      leafletRef.current = L;

      if (!mapRef.current) {
        mapRef.current = L.map(containerRef.current, {
          center,
          zoom,
          scrollWheelZoom: true,
        });

        L.tileLayer(tileUrl, {
          attribution,
          maxZoom: 19,
        }).addTo(mapRef.current);

        markersLayerRef.current = L.layerGroup().addTo(mapRef.current);
      }

      updateMarkers(L);
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    function updateMarkers(L) {
      if (!mapRef.current || !markersLayerRef.current) return;
      markersLayerRef.current.clearLayers();

      const validBounds = [];

      businesses.forEach((b) => {
        const coords = b.location?.coordinates;
        if (!Array.isArray(coords) || coords.length !== 2) return;
        // Convert MongoDB GeoJSON [lng, lat] -> Leaflet [lat, lng]
        const lat = Number(coords[1]);
        const lng = Number(coords[0]);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

        const isSelected = selectedId && String(b._id || b.id) === String(selectedId);
        const icon = L.divIcon({
          className: 'nb-pin-wrapper',
          html: `<div class="nb-pin ${isSelected ? 'nb-pin-selected' : ''}"><div class="nb-pin-dot"></div></div>`,
          iconSize: [32, 32],
          iconAnchor: [16, 32],
          popupAnchor: [0, -30],
        });

        const marker = L.marker([lat, lng], { icon });
        const statusLabel = escapeHtml(b.openingStatus?.label || '');
        const areaText = escapeHtml(`${b.address?.area || ''}, ${b.address?.city || ''}`);
        const nameText = escapeHtml(b.name);
        const slugText = escapeHtml(b.slug);
        const catText = escapeHtml(b.category?.name || 'Local Food');

        marker.bindPopup(`
          <div style="min-width:190px">
            <div style="font-weight:700;font-size:14px;color:#1f1d1a;margin-bottom:2px">${nameText}</div>
            <div style="font-size:12px;color:#635c54;margin-bottom:4px">${catText} · ${areaText}</div>
            ${statusLabel ? `<div style="font-size:11px;font-weight:600;color:#1b7446;margin-bottom:8px">${statusLabel}</div>` : ''}
            <a href="/business/${slugText}" style="display:inline-block;background:#e85d22;color:#fff;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:600;text-decoration:none">View details</a>
          </div>
        `);

        marker.on('click', () => {
          if (onSelectBusiness) onSelectBusiness(b);
        });

        marker.addTo(markersLayerRef.current);
        validBounds.push([lat, lng]);
      });

      if (validBounds.length === 1) {
        mapRef.current.setView(validBounds[0], 15, { animate: true });
      } else if (validBounds.length > 1) {
        mapRef.current.fitBounds(validBounds, { padding: [40, 40], maxZoom: 15 });
      } else if (center?.length === 2) {
        mapRef.current.setView(center, zoom, { animate: true });
      }

      setTimeout(() => {
        mapRef.current?.invalidateSize();
      }, 150);
    }

    initMap();
    return () => {
      active = false;
    };
  }, [businesses, selectedId, tileUrl, attribution]);

  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-2xl border border-[#e7dfd4] ${heightClass}`}
      aria-label="Interactive NearBite food discovery map"
    />
  );
}
