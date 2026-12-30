'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { List, Map as MapIcon, MapPin, Search, SlidersHorizontal } from 'lucide-react';
import { apiRequest, buildQueryString } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useLocation } from '@/hooks/useLocation';
import { BusinessCard } from '@/components/BusinessCard';

const LeafletMap = dynamic(
  () => import('@/components/LeafletMap').then((mod) => mod.LeafletMap),
  { ssr: false, loading: () => <div className="h-[540px] animate-pulse rounded-2xl bg-[#efe8dd]" /> }
);

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useAuth();
  const { location, lat, lng, openLocationModal } = useLocation();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [foodType, setFoodType] = useState(searchParams.get('foodType') || '');
  const [openNow, setOpenNow] = useState(searchParams.get('openNow') === 'true');
  const [radiusKm, setRadiusKm] = useState(searchParams.get('radiusKm') || '50');
  const [minRating, setMinRating] = useState(searchParams.get('minRating') || '');
  const [priceRange, setPriceRange] = useState(searchParams.get('priceRange') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'relevance');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [useNearbyFilter, setUseNearbyFilter] = useState(searchParams.get('sort') === 'distance');
  const [viewMode, setViewMode] = useState('list');
  const [selectedMapId, setSelectedMapId] = useState(null);

  const [categories, setCategories] = useState([]);
  const [foodTypes, setFoodTypes] = useState([]);
  const [mapConfig, setMapConfig] = useState(null);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiRequest('/categories'),
      apiRequest('/food-types'),
      apiRequest('/config/public'),
    ])
      .then(([catRes, ftRes, cfgRes]) => {
        setCategories(catRes.categories || []);
        setFoodTypes(ftRes.foodTypes || []);
        setMapConfig(cfgRes.map || null);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function runSearch() {
      setLoading(true);
      setError('');
      try {
        const params = {
          q: q.trim(),
          category,
          foodType,
          openNow: openNow ? 'true' : '',
          minRating,
          priceRange,
          sort,
          page,
          limit: 12,
          ...(useNearbyFilter || sort === 'distance' ? { lat, lng, radiusKm } : {}),
        };
        const data = await apiRequest(`/businesses${buildQueryString(params)}`);
        if (cancelled) return;
        setItems(data.items || []);
        setPagination(data.pagination || { page: 1, total: 0, totalPages: 0 });
      } catch (err) {
        if (!cancelled) setError(err.message || 'Search failed. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    runSearch();
    return () => {
      cancelled = true;
    };
  }, [q, category, foodType, openNow, radiusKm, minRating, priceRange, sort, page, useNearbyFilter, lat, lng]);

  async function handleToggleFavorite(business) {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    const id = business._id || business.id;
    const nextFav = !business.isFavorited;
    setItems((prev) =>
      prev.map((b) => (String(b._id || b.id) === String(id) ? { ...b, isFavorited: nextFav } : b))
    );
    try {
      await apiRequest(`/favorites/${id}`, { method: nextFav ? 'POST' : 'DELETE' });
    } catch {
      setItems((prev) =>
        prev.map((b) =>
          String(b._id || b.id) === String(id) ? { ...b, isFavorited: !nextFav } : b
        )
      );
    }
  }

  function resetFilters() {
    setQ('');
    setCategory('');
    setFoodType('');
    setOpenNow(false);
    setMinRating('');
    setPriceRange('');
    setSort('relevance');
    setUseNearbyFilter(false);
    setPage(1);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#1f1d1a]">Explore local food</h1>
          <p className="mt-1 text-sm text-[#635c54]">
            Search by business name, food item, category, city, or neighborhood.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openLocationModal}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e7dfd4] bg-white px-3.5 py-2 text-xs font-medium text-[#1f1d1a] hover:border-[#e85d22]"
          >
            <MapPin className="h-3.5 w-3.5 text-[#e85d22]" />
            <span>{location.label}</span>
          </button>

          <div className="inline-flex rounded-full border border-[#e7dfd4] bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                viewMode === 'list' ? 'bg-[#1f1d1a] text-white' : 'text-[#635c54]'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                viewMode === 'map' ? 'bg-[#1f1d1a] text-white' : 'text-[#635c54]'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" /> Map
            </button>
          </div>
        </div>
      </div>

      {/* Filters Card */}
      <div className="mt-6 rounded-2xl border border-[#e7dfd4] bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c8277]" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search food, shop, area…"
              className="w-full rounded-xl border border-[#e7dfd4] bg-[#faf7f2] py-2.5 pl-9 pr-3 text-sm focus:border-[#e85d22] focus:outline-none"
            />
          </div>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#e7dfd4] bg-[#faf7f2] px-3 py-2.5 text-sm md:col-span-2"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name}</option>
            ))}
          </select>

          <select
            value={foodType}
            onChange={(e) => {
              setFoodType(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#e7dfd4] bg-[#faf7f2] px-3 py-2.5 text-sm md:col-span-2"
          >
            <option value="">All Food Types</option>
            {foodTypes.map((f) => (
              <option key={f.id} value={f.slug}>{f.name}</option>
            ))}
          </select>

          <select
            value={priceRange}
            onChange={(e) => {
              setPriceRange(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#e7dfd4] bg-[#faf7f2] px-3 py-2.5 text-sm md:col-span-2"
          >
            <option value="">Any Price</option>
            <option value="BUDGET">Budget (₹)</option>
            <option value="MODERATE">Moderate (₹₹)</option>
            <option value="UPSCALE">Upscale (₹₹₹)</option>
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              if (e.target.value === 'distance') setUseNearbyFilter(true);
              setPage(1);
            }}
            className="rounded-xl border border-[#e7dfd4] bg-[#faf7f2] px-3 py-2.5 text-sm md:col-span-2"
          >
            <option value="relevance">Sort: Relevance</option>
            <option value="distance">Sort: Nearest</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="popular">Sort: Popular</option>
            <option value="newest">Sort: Newest</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[#f0e9df] pt-3 text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-[#635c54]">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters:
          </span>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e7dfd4] px-3 py-1.5 font-medium">
            <input
              type="checkbox"
              checked={openNow}
              onChange={(e) => {
                setOpenNow(e.target.checked);
                setPage(1);
              }}
              className="accent-[#e85d22]"
            />
            Open Now
          </label>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#e7dfd4] px-3 py-1.5 font-medium">
            <input
              type="checkbox"
              checked={useNearbyFilter}
              onChange={(e) => {
                setUseNearbyFilter(e.target.checked);
                setPage(1);
              }}
              className="accent-[#e85d22]"
            />
            Within {radiusKm} km
          </label>

          {useNearbyFilter && (
            <select
              value={radiusKm}
              onChange={(e) => {
                setRadiusKm(e.target.value);
                setPage(1);
              }}
              className="rounded-full border border-[#e7dfd4] bg-[#faf7f2] px-2.5 py-1 text-xs"
            >
              <option value="2">2 km</option>
              <option value="5">5 km</option>
              <option value="10">10 km</option>
              <option value="25">25 km</option>
              <option value="50">50 km</option>
            </select>
          )}

          <select
            value={minRating}
            onChange={(e) => {
              setMinRating(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-[#e7dfd4] bg-[#faf7f2] px-2.5 py-1 text-xs"
          >
            <option value="">Any Rating</option>
            <option value="3">3+ stars</option>
            <option value="4">4+ stars</option>
            <option value="4.5">4.5+ stars</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto font-semibold text-[#e85d22] hover:underline"
          >
            Reset all
          </button>
        </div>
      </div>

      {/* Results Header */}
      <div className="mt-5 flex items-center justify-between text-sm text-[#635c54]">
        <p>
          {loading ? 'Searching…' : `${pagination.total} place${pagination.total === 1 ? '' : 's'} found`}
        </p>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-2xl bg-[#efe8dd]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#d9cec0] bg-white p-12 text-center">
          <h3 className="font-display text-lg font-bold text-[#1f1d1a]">No matching places found</h3>
          <p className="mt-1 text-sm text-[#635c54]">
            Try clearing a filter, increasing the distance radius, or searching a different area.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-full bg-[#e85d22] px-5 py-2 text-sm font-semibold text-white hover:bg-[#cf4e18]"
          >
            Clear Filters
          </button>
        </div>
      ) : viewMode === 'map' ? (
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-5 lg:max-h-[600px] lg:overflow-y-auto lg:pr-1">
            {items.map((business) => (
              <BusinessCard
                key={business.id || business._id}
                business={business}
                onToggleFavorite={handleToggleFavorite}
                onSelect={(b) => setSelectedMapId(b.id || b._id)}
              />
            ))}
          </div>
          <div className="lg:col-span-7">
            <div className="sticky top-20">
              <LeafletMap
                businesses={items}
                center={[lat, lng]}
                selectedId={selectedMapId}
                onSelectBusiness={(b) => setSelectedMapId(b.id || b._id)}
                tileUrl={mapConfig?.tileUrl}
                attribution={mapConfig?.attribution}
                heightClass="h-[580px]"
              />
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((business) => (
              <BusinessCard
                key={business.id || business._id}
                business={business}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-full border border-[#e7dfd4] bg-white px-4 py-2 text-sm font-medium disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-3 text-sm text-[#635c54]">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-full border border-[#e7dfd4] bg-white px-4 py-2 text-sm font-medium disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-sm text-[#635c54]">Loading explore…</div>}>
      <ExploreContent />
    </Suspense>
  );
}
