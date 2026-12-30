'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  ArrowRight,
  Building2,
  Candy,
  Coffee,
  Croissant,
  CupSoda,
  Flame,
  MapPin,
  Sandwich,
  Search,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { BRAND } from '@nearbite/shared';
import { apiRequest, buildQueryString } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useLocation } from '@/hooks/useLocation';
import { BusinessCard } from '@/components/BusinessCard';

const LeafletMap = dynamic(
  () => import('@/components/LeafletMap').then((mod) => mod.LeafletMap),
  { ssr: false, loading: () => <div className="h-[380px] animate-pulse rounded-2xl bg-[#efe8dd]" /> }
);

const ICON_MAP = {
  Utensils,
  Flame,
  Sandwich,
  Coffee,
  Croissant,
  Candy,
  CupSoda,
  Building2,
};

export default function HomePage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { location, lat, lng, openLocationModal } = useLocation();

  const [searchTerm, setSearchTerm] = useState('');
  const [categories, setCategories] = useState([]);
  const [nearby, setNearby] = useState([]);
  const [popular, setPopular] = useState([]);
  const [openNow, setOpenNow] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [mapConfig, setMapConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadHomepage() {
      setLoading(true);
      setError('');
      try {
        const [catRes, cfgRes, nearbyRes, popularRes, openRes, featuredRes] = await Promise.all([
          apiRequest('/categories'),
          apiRequest('/config/public'),
          apiRequest(`/businesses${buildQueryString({ lat, lng, radiusKm: 40, sort: 'distance', limit: 6 })}`),
          apiRequest(`/businesses${buildQueryString({ sort: 'popular', limit: 4 })}`),
          apiRequest(`/businesses${buildQueryString({ openNow: true, limit: 4 })}`),
          apiRequest(`/businesses${buildQueryString({ featured: true, limit: 4 })}`),
        ]);
        if (cancelled) return;
        setCategories(catRes.categories || []);
        setMapConfig(cfgRes.map || null);
        setNearby(nearbyRes.items || []);
        setPopular(popularRes.items || []);
        setOpenNow(openRes.items || []);
        setFeatured(featuredRes.items || []);
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load nearby discoveries.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadHomepage();
    return () => {
      cancelled = true;
    };
  }, [lat, lng]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchTerm.trim();
    router.push(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  }

  async function handleToggleFavorite(business) {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    const id = business._id || business.id;
    const nextFav = !business.isFavorited;
    const updater = (list) =>
      list.map((b) => (String(b._id || b.id) === String(id) ? { ...b, isFavorited: nextFav } : b));

    setNearby(updater);
    setPopular(updater);
    setOpenNow(updater);
    setFeatured(updater);

    try {
      await apiRequest(`/favorites/${id}`, { method: nextFav ? 'POST' : 'DELETE' });
    } catch {
      const revert = (list) =>
        list.map((b) =>
          String(b._id || b.id) === String(id) ? { ...b, isFavorited: !nextFav } : b
        );
      setNearby(revert);
      setPopular(revert);
      setOpenNow(revert);
      setFeatured(revert);
    }
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="border-b border-[#e7dfd4] bg-[#f5efe6]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f2ccb8] bg-[#fff1e9] px-3 py-1 text-xs font-semibold text-[#c24614]">
              <Sparkles className="h-3.5 w-3.5" />
              Local food discovery · Free for everyone
            </span>
            <h1 className="font-display mt-4 text-4xl font-extrabold tracking-tight text-[#1f1d1a] sm:text-5xl">
              {BRAND.heroTitle}
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#635c54] sm:text-lg">
              Find nearby restaurants, cafés, bakeries, sweet shops, juice stalls, gupchup, chaat,
              and street-food corners — with real opening status and listed prices.
            </p>

            {/* Search + Location Bar */}
            <form
              onSubmit={handleSearchSubmit}
              className="mt-7 flex flex-col gap-2.5 rounded-2xl border border-[#e2d8cb] bg-white p-2.5 shadow-md sm:flex-row sm:items-center"
            >
              <button
                type="button"
                onClick={openLocationModal}
                className="flex items-center gap-2 rounded-xl bg-[#faf7f2] px-3.5 py-3 text-left text-sm font-medium text-[#1f1d1a] transition hover:bg-[#f3ede4] sm:w-56 sm:shrink-0"
              >
                <MapPin className="h-4 w-4 shrink-0 text-[#e85d22]" />
                <span className="truncate">{location.label}</span>
              </button>

              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c8277]" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search gupchup, biryani, café, chaat, bakery…"
                  className="w-full rounded-xl py-3 pl-9 pr-3 text-sm text-[#1f1d1a] placeholder:text-[#8c8277] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="rounded-xl bg-[#e85d22] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#cf4e18]"
              >
                Search Food
              </button>
            </form>

            {/* Quick Dish Shortcuts */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-[#635c54]">Popular cravings:</span>
              {['Gupchup', 'Chaat', 'Bada Paw', 'Momos', 'Biryani', 'Tea'].map((dish) => (
                <Link
                  key={dish}
                  href={`/explore?q=${encodeURIComponent(dish)}`}
                  className="rounded-full border border-[#e7dfd4] bg-white px-3 py-1 font-medium text-[#1f1d1a] transition hover:border-[#e85d22] hover:text-[#e85d22]"
                >
                  {dish}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6 lg:px-8">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}

        {/* Categories Shortcuts */}
        <section>
          <div className="mb-5 flex items-end justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#1f1d1a]">Browse by category</h2>
              <p className="mt-1 text-sm text-[#635c54]">From quick street-food stalls to family hotels</p>
            </div>
            <Link
              href="/categories"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#e85d22] hover:underline"
            >
              All categories <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {categories.map((cat) => {
              const Icon = ICON_MAP[cat.icon] || Utensils;
              return (
                <Link
                  key={cat.id}
                  href={`/explore?category=${encodeURIComponent(cat.slug)}`}
                  className="nb-card nb-card-hover flex flex-col items-center gap-2 p-4 text-center"
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fff1e9] text-[#e85d22]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-semibold text-[#1f1d1a]">{cat.name}</span>
                  <span className="text-[11px] text-[#8c8277]">{cat.businessCount} places</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Nearby Businesses */}
        <SectionGrid
          title={`Near ${location.area || location.label}`}
          subtitle="Ranked by real MongoDB geospatial distance from your selected location"
          href="/explore?sort=distance"
          items={nearby}
          loading={loading}
          emptyText="No businesses found within 40 km of this location yet. Try switching area or exploring all listings."
          onToggleFavorite={handleToggleFavorite}
        />

        {/* Open Now */}
        <SectionGrid
          title="Open right now"
          subtitle="Opening status calculated server-side using each business's timezone"
          href="/explore?openNow=true"
          items={openNow}
          loading={loading}
          emptyText="No places are currently open at this hour. Browse all listings to check opening times."
          onToggleFavorite={handleToggleFavorite}
        />

        {/* Featured Discoveries */}
        <SectionGrid
          title="Featured discoveries"
          subtitle="Highlighted local spots verified or reviewed by our community"
          href="/explore?featured=true"
          items={featured}
          loading={loading}
          emptyText="Featured places will appear here as listings are curated."
          onToggleFavorite={handleToggleFavorite}
        />

        {/* Popular Local Places */}
        <SectionGrid
          title="Popular local places"
          subtitle="Frequently saved and reviewed spots across NearBite"
          href="/explore?sort=popular"
          items={popular}
          loading={loading}
          emptyText="No popular listings yet."
          onToggleFavorite={handleToggleFavorite}
        />

        {/* Map Exploration Section */}
        <section className="grid gap-6 rounded-2xl border border-[#e7dfd4] bg-white p-5 sm:p-7 lg:grid-cols-5 lg:items-center">
          <div className="lg:col-span-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-[#e85d22]">
              Interactive Map
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold text-[#1f1d1a]">
              Explore food stalls &amp; eateries on the map
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#635c54]">
              Every pin uses stored GeoJSON coordinates in MongoDB. Tap any marker to check open
              status and jump straight to the business menu, listed prices, and directions.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/map"
                className="inline-flex items-center gap-2 rounded-full bg-[#1f1d1a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3a352f]"
              >
                Open Full Map <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={openLocationModal}
                className="inline-flex items-center gap-2 rounded-full border border-[#e7dfd4] px-5 py-2.5 text-sm font-semibold text-[#1f1d1a] hover:bg-[#f3ede4]"
              >
                Change Area
              </button>
            </div>
          </div>
          <div className="lg:col-span-3">
            <LeafletMap
              businesses={nearby.length > 0 ? nearby : popular}
              center={[lat, lng]}
              tileUrl={mapConfig?.tileUrl}
              attribution={mapConfig?.attribution}
              heightClass="h-[360px]"
            />
          </div>
        </section>
      </div>
    </div>
  );
}

function SectionGrid({ title, subtitle, href, items, loading, emptyText, onToggleFavorite }) {
  return (
    <section>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1f1d1a]">{title}</h2>
          <p className="mt-1 text-sm text-[#635c54]">{subtitle}</p>
        </div>
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[#e85d22] hover:underline"
        >
          See all <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-2xl bg-[#efe8dd]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d9cec0] bg-white/60 p-8 text-center text-sm text-[#635c54]">
          {emptyText}
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((business) => (
            <BusinessCard
              key={business.id || business._id}
              business={business}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      )}
    </section>
  );
}
