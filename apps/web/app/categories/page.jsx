'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  Candy,
  Coffee,
  Croissant,
  CupSoda,
  Flame,
  Sandwich,
  Utensils,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';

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

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [foodTypes, setFoodTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([apiRequest('/categories'), apiRequest('/food-types')])
      .then(([catRes, ftRes]) => {
        setCategories(catRes.categories || []);
        setFoodTypes(ftRes.foodTypes || []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-extrabold text-[#1f1d1a]">
        Categories &amp; food types
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[#635c54]">
        Platform categories stay structured for clean discovery, while local food types grow
        through moderated owner suggestions.
      </p>

      {loading ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-2xl bg-[#efe8dd]" />
          ))}
        </div>
      ) : (
        <>
          <section className="mt-8">
            <h2 className="font-display text-xl font-bold text-[#1f1d1a]">Platform categories</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((cat) => {
                const Icon = ICON_MAP[cat.icon] || Utensils;
                return (
                  <Link
                    key={cat.id}
                    href={`/explore?category=${encodeURIComponent(cat.slug)}`}
                    className="nb-card nb-card-hover flex items-start gap-4 p-5"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#fff1e9] text-[#e85d22]">
                      <Icon className="h-6 w-6" />
                    </span>
                    <div>
                      <h3 className="font-display text-base font-bold text-[#1f1d1a]">{cat.name}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-[#635c54]">
                        {cat.description}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-[#e85d22]">
                        {cat.businessCount} listing{cat.businessCount === 1 ? '' : 's'}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="mt-12">
            <h2 className="font-display text-xl font-bold text-[#1f1d1a]">Local food types</h2>
            <p className="mt-1 text-sm text-[#635c54]">
              Tap any dish to find stalls and restaurants serving it near you.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {foodTypes.map((ft) => (
                <Link
                  key={ft.id}
                  href={`/explore?foodType=${encodeURIComponent(ft.slug)}`}
                  className="rounded-full border border-[#e7dfd4] bg-white px-4 py-2 text-sm font-medium text-[#1f1d1a] shadow-sm transition hover:border-[#e85d22] hover:bg-[#fff1e9] hover:text-[#b84312]"
                >
                  {ft.name}
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
