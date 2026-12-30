'use client';

import Link from 'next/link';
import { Heart, MapPin, Star, Utensils } from 'lucide-react';
import { formatDistance, PRICE_RANGE_LABELS } from '@nearbite/shared';
import { OpenStatusBadge, VerificationBadge } from './StatusBadges';

export function BusinessCard({ business, onToggleFavorite, onSelect }) {
  const distanceLabel = formatDistance(business.distanceMeters);
  const priceLabel = PRICE_RANGE_LABELS[business.priceRange] || '';
  const hasRating = business.reviewCount > 0 && business.averageRating > 0;

  return (
    <article
      className="nb-card nb-card-hover group flex h-full flex-col overflow-hidden"
      onClick={onSelect ? () => onSelect(business) : undefined}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#f3ede4]">
        <Link href={`/business/${business.slug}`} className="block h-full w-full">
          {business.coverPhotoUrl ? (
            <img
              src={business.coverPhotoUrl}
              alt={business.coverPhotoAlt || business.name}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#9b9185]">
              <Utensils className="h-10 w-10" />
            </div>
          )}
        </Link>

        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          <OpenStatusBadge openingStatus={business.openingStatus} />
        </div>

        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFavorite(business);
            }}
            aria-label={business.isFavorited ? 'Remove from saved places' : 'Save place'}
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-[#1f1d1a] shadow-sm transition hover:scale-105"
          >
            <Heart
              className={`h-4 w-4 ${
                business.isFavorited ? 'fill-[#e85d22] text-[#e85d22]' : 'text-[#635c54]'
              }`}
            />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/business/${business.slug}`}
              className="font-display line-clamp-1 text-base font-semibold text-[#1f1d1a] transition-colors group-hover:text-[#e85d22]"
            >
              {business.name}
            </Link>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#635c54]">
              <span>{business.category?.name || 'Local Food'}</span>
              {priceLabel && (
                <>
                  <span>•</span>
                  <span className="font-medium text-[#1f1d1a]">{priceLabel}</span>
                </>
              )}
              {distanceLabel && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-0.5 font-medium text-[#e85d22]">
                    <MapPin className="h-3 w-3" />
                    {distanceLabel}
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="shrink-0">
            {hasRating ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#fff1e9] px-2 py-1 text-xs font-semibold text-[#b84312]">
                <Star className="h-3.5 w-3.5 fill-[#e85d22] text-[#e85d22]" />
                {Number(business.averageRating).toFixed(1)}
              </span>
            ) : (
              <span className="rounded-lg bg-[#f3ede4] px-2 py-1 text-[11px] font-medium text-[#635c54]">
                New
              </span>
            )}
          </div>
        </div>

        <p className="mt-2 line-clamp-1 text-xs text-[#635c54]">
          {business.address?.area}, {business.address?.city}
        </p>

        {business.openingStatus?.nextChangeText && (
          <p className="mt-1 text-xs text-[#635c54]">
            {business.openingStatus.nextChangeText}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          <VerificationBadge status={business.verificationStatus} compact />
          {business.foodTypes?.length > 0 && (
            <span className="truncate text-[11px] text-[#635c54]">
              {business.foodTypes.slice(0, 2).map((ft) => ft.name).join(' · ')}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
