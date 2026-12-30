'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { BusinessCard } from '@/components/BusinessCard';

export default function FavoritesPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    apiRequest('/favorites')
      .then((res) => setItems(res.items || []))
      .catch((err) => setError(err.message || 'Could not load saved places.'))
      .finally(() => setLoading(false));
  }, [authLoading, isAuthenticated]);

  async function handleRemove(business) {
    const id = business.id || business._id;
    setItems((prev) => prev.filter((b) => String(b.id || b._id) !== String(id)));
    try {
      await apiRequest(`/favorites/${id}`, { method: 'DELETE' });
    } catch {
      const res = await apiRequest('/favorites');
      setItems(res.items || []);
    }
  }

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <Heart className="mx-auto h-10 w-10 text-[#e85d22]" />
        <h1 className="font-display mt-4 text-2xl font-bold text-[#1f1d1a]">Sign in to view saved places</h1>
        <p className="mt-2 text-sm text-[#635c54]">
          Keep track of your favorite gupchup stalls, cafés, bakeries, and local eateries.
        </p>
        <Link href="/auth/login" className="mt-6 inline-block rounded-full bg-[#e85d22] px-6 py-2.5 text-sm font-semibold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold text-[#1f1d1a]">Saved places</h1>
      <p className="mt-1 text-sm text-[#635c54]">Your personal list of nearby food discoveries.</p>

      {error && <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      {loading ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 animate-pulse rounded-2xl bg-[#efe8dd]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#d9cec0] bg-white p-12 text-center">
          <p className="text-sm text-[#635c54]">You haven&apos;t saved any places yet.</p>
          <Link href="/explore" className="mt-4 inline-block rounded-full bg-[#e85d22] px-5 py-2 text-sm font-semibold text-white">
            Explore Food
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((business) => (
            <BusinessCard
              key={business.id || business._id}
              business={business}
              onToggleFavorite={handleRemove}
            />
          ))}
        </div>
      )}
    </div>
  );
}
