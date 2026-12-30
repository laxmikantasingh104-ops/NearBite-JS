'use client';

import { useState } from 'react';
import { LocateFixed, MapPin, Search, X } from 'lucide-react';
import { PRESET_LOCATIONS } from '@nearbite/shared';
import { useLocation } from '@/hooks/useLocation';
import { apiRequest } from '@/lib/api';

export function LocationModal() {
  const {
    modalOpen,
    closeLocationModal,
    selectPresetLocation,
    requestCurrentLocation,
    gpsStatus,
    gpsMessage,
    location,
  } = useLocation();
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  if (!modalOpen) return null;

  const filteredPresets = PRESET_LOCATIONS.filter(
    (loc) =>
      loc.label.toLowerCase().includes(query.trim().toLowerCase()) ||
      loc.state.toLowerCase().includes(query.trim().toLowerCase())
  );

  async function handleGeocode(e) {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    try {
      const data = await apiRequest(`/locations/geocode?q=${encodeURIComponent(query.trim())}`);
      setSearchResults(data.results || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#e7dfd4] bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="location-modal-title" className="font-display text-xl font-bold text-[#1f1d1a]">
              Choose your location
            </h2>
            <p className="mt-0.5 text-sm text-[#635c54]">
              GPS is optional. Pick a city or neighborhood to explore nearby food.
            </p>
          </div>
          <button
            type="button"
            onClick={closeLocationModal}
            className="rounded-full p-2 text-[#635c54] hover:bg-[#f3ede4]"
            aria-label="Close location modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={requestCurrentLocation}
          disabled={gpsStatus === 'locating'}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#e85d22] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#cf4e18] disabled:opacity-60"
        >
          <LocateFixed className="h-4 w-4" />
          <span>{gpsStatus === 'locating' ? 'Detecting location…' : 'Use my current location'}</span>
        </button>

        {gpsMessage && (
          <p className="mt-2 rounded-lg bg-[#f3ede4] px-3 py-2 text-xs text-[#635c54]">
            {gpsMessage}
          </p>
        )}

        <form onSubmit={handleGeocode} className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c8277]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city or area (e.g. Patia, Cuttack)"
              className="w-full rounded-xl border border-[#e7dfd4] bg-[#faf7f2] py-2.5 pl-9 pr-3 text-sm text-[#1f1d1a] focus:border-[#e85d22] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="rounded-xl border border-[#e7dfd4] bg-white px-4 py-2.5 text-sm font-medium text-[#1f1d1a] hover:bg-[#f3ede4]"
          >
            {searching ? '…' : 'Search'}
          </button>
        </form>

        {searchResults.length > 0 && (
          <div className="mt-3">
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#8c8277]">
              Search Results
            </p>
            <div className="max-h-36 space-y-1 overflow-y-auto">
              {searchResults.map((res, idx) => (
                <button
                  key={`${res.label}-${idx}`}
                  type="button"
                  onClick={() =>
                    selectPresetLocation({
                      label: res.label,
                      city: res.city || '',
                      area: res.area || '',
                      coordinates: res.coordinates,
                    })
                  }
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-[#fff1e9]"
                >
                  <MapPin className="h-4 w-4 shrink-0 text-[#e85d22]" />
                  <span className="truncate">{res.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#8c8277]">
            Popular Areas
          </p>
          <div className="grid max-h-52 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
            {filteredPresets.map((preset) => {
              const isSelected = location.label === preset.label;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPresetLocation(preset)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
                    isSelected
                      ? 'border-[#e85d22] bg-[#fff1e9] font-medium text-[#b84312]'
                      : 'border-[#e7dfd4] bg-white text-[#1f1d1a] hover:bg-[#faf7f2]'
                  }`}
                >
                  <MapPin className="h-4 w-4 shrink-0 text-[#e85d22]" />
                  <div className="min-w-0">
                    <p className="truncate">{preset.area}</p>
                    <p className="truncate text-[11px] text-[#635c54]">{preset.city}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
