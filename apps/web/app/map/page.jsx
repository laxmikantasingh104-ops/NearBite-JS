'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { MapPin, Search } from 'lucide-react';
import { formatDistance } from '@nearbite/shared';
import { apiRequest, buildQueryString } from '@/lib/api';
import { useLocation } from '@/hooks/useLocation';
import { OpenStatusBadge } from '@/components/StatusBadges';

const LeafletMap = dynamic(
  () => import('@/components/LeafletMap').then((mod) => mod.LeafletMap),
  { ssr: false, loading: () => <div className="h-[600px] animate-pulse rounded-2xl bg-[#efe8dd]" /> }
);

export default function MapPage() {
  const { location, lat, lng, openLocationModal } = useLocation();
  const [query, setQuery] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const [businesses, setBusinesses] = useState([]);
  const [selected, setSelected] = useState(null);
  const [mapConfig, setMapConfig] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/config/public')
      .then((res) => setMapConfig(res.map || null))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await apiRequest(
          `/businesses${buildQueryString({
            q: query.trim(),
            openNow: openOnly ? 'true' : '',
            lat,
            lng,
            radiusKm: 60,
            sort: 'distance',
            limit: 40,
          })}`
        );
        if (!cancelled) setBusinesses(res.items || []);
      } catch {
        if (!cancelled) setBusinesses([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [query, openOnly, lat, lng]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#1f1d1a]">Map Explorer</h1>
          <p className="text-xs text-[#635c54]">
            Tile provider: {mapConfig?.provider || 'configurable'} · Pins reflect stored MongoDB GeoJSON coordinates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c8277]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter map pins…"
              className="rounded-full border border-[#e7dfd4] bg-white py-2 pl-9 pr-4 text-sm focus:border-[#e85d22] focus:outline-none"
            />
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e7dfd4] bg-white px-3 py-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={openOnly}
              onChange={(e) => setOpenOnly(e.target.checked)}
              className="accent-[#e85d22]"
            />
            Open Now
          </label>
          <button
            type="button"
            onClick={openLocationModal}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e7dfd4] bg-white px-3.5 py-2 text-xs font-semibold hover:border-[#e85d22]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#e85d22]" />
            {location.area || location.label}
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="order-2 space-y-2.5 lg:order-1 lg:col-span-4 lg:max-h-[620px] lg:overflow-y-auto lg:pr-1">
          {loading ? (
            <p className="p-4 text-sm text-[#635c54]">Loading nearby spots…</p>
          ) : businesses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d9cec0] bg-white p-6 text-center text-sm text-[#635c54]">
              No spots found within 60 km of this location.
            </div>
          ) : (
            businesses.map((b) => {
              const id = b.id || b._id;
              const isSelected = selected && (selected.id || selected._id) === id;
              return (
                <div
                  key={id}
                  onClick={() => setSelected(b)}
                  className={`cursor-pointer rounded-2xl border p-3.5 transition ${
                    isSelected
                      ? 'border-[#e85d22] bg-[#fff8f4] shadow-sm'
                      : 'border-[#e7dfd4] bg-white hover:border-[#d5c8b8]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-[#1f1d1a]">{b.name}</h3>
                    {b.distanceMeters !== null && (
                      <span className="shrink-0 text-xs font-semibold text-[#e85d22]">
                        {formatDistance(b.distanceMeters)}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-[#635c54]">
                    {b.category?.name} · {b.address?.area}, {b.address?.city}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <OpenStatusBadge openingStatus={b.openingStatus} />
                    <Link
                      href={`/business/${b.slug}`}
                      className="text-xs font-semibold text-[#e85d22] hover:underline"
                    >
                      Details →
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="order-1 lg:order-2 lg:col-span-8">
          <LeafletMap
            businesses={businesses}
            center={[lat, lng]}
            selectedId={selected?.id || selected?._id}
            onSelectBusiness={(b) => setSelected(b)}
            tileUrl={mapConfig?.tileUrl}
            attribution={mapConfig?.attribution}
            heightClass="h-[620px]"
          />
        </div>
      </div>
    </div>
  );
}
