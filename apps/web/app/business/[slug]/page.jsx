'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Flag,
  Heart,
  History,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  Star,
  Utensils,
} from 'lucide-react';
import {
  BRAND,
  DAY_NAMES,
  formatDistance,
  PRICE_RANGE_LABELS,
  REPORT_TYPE_LABELS,
  REPORT_TYPES,
} from '@nearbite/shared';
import { apiRequest, buildQueryString } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useLocation } from '@/hooks/useLocation';
import { OpenStatusBadge, VerificationBadge } from '@/components/StatusBadges';

const LeafletMap = dynamic(
  () => import('@/components/LeafletMap').then((mod) => mod.LeafletMap),
  { ssr: false, loading: () => <div className="h-[260px] animate-pulse rounded-2xl bg-[#efe8dd]" /> }
);

export default function BusinessDetailPage({ params }) {
  const { slug } = use(params);
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { lat, lng } = useLocation();

  const [data, setData] = useState(null);
  const [priceHistory, setPriceHistory] = useState([]);
  const [showPriceHistory, setShowPriceHistory] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewStatus, setReviewStatus] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportType, setReportType] = useState('INCORRECT_PRICE');
  const [reportDesc, setReportDesc] = useState('');
  const [reportedPrice, setReportedPrice] = useState('');
  const [reportTargetReview, setReportTargetReview] = useState(null);
  const [reportMessage, setReportMessage] = useState('');

  // Claim modal state
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimRelation, setClaimRelation] = useState('Owner');
  const [claimPhone, setClaimPhone] = useState('');
  const [claimMsg, setClaimMsg] = useState('');
  const [claimNotice, setClaimNotice] = useState('');

  async function loadBusiness() {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest(`/businesses/slug/${encodeURIComponent(slug)}${buildQueryString({ lat, lng })}`);
      setData(res);
    } catch (err) {
      setError(err.message || 'Business not found.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBusiness();
  }, [slug, lat, lng]);

  async function handleToggleFavorite() {
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    const b = data.business;
    const nextFav = !b.isFavorited;
    setData((prev) => ({ ...prev, business: { ...prev.business, isFavorited: nextFav } }));
    try {
      await apiRequest(`/favorites/${b.id}`, { method: nextFav ? 'POST' : 'DELETE' });
    } catch {
      setData((prev) => ({ ...prev, business: { ...prev.business, isFavorited: !nextFav } }));
    }
  }

  async function loadPriceHistory() {
    if (!data?.business?.id) return;
    setShowPriceHistory((v) => !v);
    if (priceHistory.length === 0) {
      try {
        const res = await apiRequest(`/businesses/${data.business.id}/price-history`);
        setPriceHistory(res.history || []);
      } catch {
        setPriceHistory([]);
      }
    }
  }

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    setSubmittingReview(true);
    setReviewStatus('');
    try {
      await apiRequest(`/reviews/business/${data.business.id}`, {
        method: 'POST',
        body: { rating, title: reviewTitle, comment: reviewComment },
      });
      setReviewTitle('');
      setReviewComment('');
      setReviewStatus('Thank you! Your review has been published.');
      await loadBusiness();
    } catch (err) {
      setReviewStatus(err.message || 'Could not submit review.');
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleReportSubmit(e) {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    setReportMessage('');
    try {
      await apiRequest('/reports', {
        method: 'POST',
        body: {
          targetType: reportTargetReview ? 'REVIEW' : 'BUSINESS',
          businessId: data.business.id,
          reviewId: reportTargetReview || null,
          reportType,
          description: reportDesc,
          reportedPrice: reportedPrice ? Number(reportedPrice) : null,
        },
      });
      setReportMessage('Submitted securely! Track updates inside your Profile page.');
      setReportDesc('');
      setReportedPrice('');
      setTimeout(() => {
        setReportOpen(false);
        setReportTargetReview(null);
      }, 1200);
    } catch (err) {
      setReportMessage(err.message || 'Failed to submit report.');
    }
  }

  async function handleClaimSubmit(e) {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push('/auth/login');
      return;
    }
    setClaimNotice('');
    try {
      const res = await apiRequest('/owner/claims', {
        method: 'POST',
        body: {
          businessId: data.business.id,
          relationship: claimRelation,
          contactPhone: claimPhone,
          message: claimMsg,
        },
      });
      setClaimNotice(res.message || 'Claim submitted for admin review.');
      setClaimMsg('');
    } catch (err) {
      setClaimNotice(err.message || 'Could not submit claim.');
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="h-72 animate-pulse rounded-3xl bg-[#efe8dd]" />
        <div className="mt-6 h-40 animate-pulse rounded-2xl bg-[#efe8dd]" />
      </div>
    );
  }

  if (error || !data?.business) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-[#1f1d1a]">Place not found</h1>
        <p className="mt-2 text-sm text-[#635c54]">{error || 'This listing may have been removed or suspended.'}</p>
        <Link href="/explore" className="mt-6 inline-block rounded-full bg-[#e85d22] px-6 py-2.5 text-sm font-semibold text-white">
          Explore nearby food
        </Link>
      </div>
    );
  }

  const { business, weeklyHours, specialHours, menus, photos, reviews } = data;
  const coords = business.location?.coordinates; // [lng, lat]
  const directionsUrl =
    coords?.length === 2
      ? `https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}`
      : '#';
  const distanceLabel = formatDistance(business.distanceMeters);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <Link href="/explore" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#635c54] hover:text-[#e85d22]">
        <ArrowLeft className="h-4 w-4" /> Back to Explore
      </Link>

      {/* Hero Photo & Core Info */}
      <div className="mt-4 overflow-hidden rounded-3xl border border-[#e7dfd4] bg-white shadow-sm">
        <div className="relative h-64 w-full bg-[#f3ede4] sm:h-80">
          {business.coverPhotoUrl ? (
            <img
              src={business.coverPhotoUrl}
              alt={business.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#9b9185]">
              <Utensils className="h-14 w-14" />
            </div>
          )}
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <OpenStatusBadge openingStatus={business.openingStatus} />
                <VerificationBadge status={business.verificationStatus} />
                <span className="rounded-full bg-[#f3ede4] px-2.5 py-0.5 text-xs font-medium text-[#635c54]">
                  {business.category?.name}
                </span>
                {business.priceRange && (
                  <span className="rounded-full bg-[#f3ede4] px-2.5 py-0.5 text-xs font-semibold text-[#1f1d1a]">
                    {PRICE_RANGE_LABELS[business.priceRange]}
                  </span>
                )}
              </div>

              <h1 className="font-display mt-3 text-3xl font-extrabold text-[#1f1d1a] sm:text-4xl">
                {business.name}
              </h1>

              <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[#635c54]">
                <MapPin className="h-4 w-4 text-[#e85d22]" />
                <span>
                  {business.address?.street}, {business.address?.area}, {business.address?.city},{' '}
                  {business.address?.state}
                </span>
                {distanceLabel && (
                  <span className="font-semibold text-[#e85d22]">· {distanceLabel} away</span>
                )}
              </p>

              {business.foodTypes?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {business.foodTypes.map((ft) => (
                    <Link
                      key={ft._id}
                      href={`/explore?foodType=${encodeURIComponent(ft.slug)}`}
                      className="rounded-full border border-[#e7dfd4] bg-[#faf7f2] px-2.5 py-0.5 text-xs font-medium text-[#635c54] hover:border-[#e85d22] hover:text-[#e85d22]"
                    >
                      {ft.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {business.reviewCount > 0 && (
                <div className="flex items-center gap-1.5 rounded-2xl border border-[#f2ccb8] bg-[#fff1e9] px-3.5 py-2">
                  <Star className="h-5 w-5 fill-[#e85d22] text-[#e85d22]" />
                  <div>
                    <div className="text-sm font-bold text-[#1f1d1a]">
                      {Number(business.averageRating).toFixed(1)}
                    </div>
                    <div className="text-[11px] text-[#635c54]">
                      {business.reviewCount} review{business.reviewCount === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>
              )}

              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#e85d22] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#cf4e18]"
              >
                <Navigation className="h-4 w-4" /> Directions
              </a>

              {business.contact?.phone && (
                <a
                  href={`tel:${business.contact.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e7dfd4] bg-white px-4 py-2.5 text-sm font-semibold text-[#1f1d1a] hover:bg-[#f3ede4]"
                >
                  <Phone className="h-4 w-4 text-[#e85d22]" /> Call
                </a>
              )}

              <button
                type="button"
                onClick={handleToggleFavorite}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e7dfd4] bg-white px-4 py-2.5 text-sm font-semibold text-[#1f1d1a] hover:border-[#e85d22]"
              >
                <Heart
                  className={`h-4 w-4 ${
                    business.isFavorited ? 'fill-[#e85d22] text-[#e85d22]' : 'text-[#635c54]'
                  }`}
                />
                {business.isFavorited ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>

          {business.description && (
            <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[#4f4942]">
              {business.description}
            </p>
          )}
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Left: Menu + Photos + Reviews */}
        <div className="space-y-8 lg:col-span-2">
          {/* Price Disclaimer Banner */}
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Price disclaimer</p>
              <p className="mt-0.5">{BRAND.priceDisclaimer}</p>
              {business.priceLastUpdatedAt && (
                <p className="mt-1 text-[11px] text-amber-800">
                  Prices last updated: {new Date(business.priceLastUpdatedAt).toLocaleDateString('en-IN')}
                </p>
              )}
            </div>
          </div>

          {/* Menu Section */}
          <section className="nb-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-[#1f1d1a]">Menu &amp; listed prices</h2>
              <button
                type="button"
                onClick={loadPriceHistory}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#e7dfd4] px-3 py-1.5 text-xs font-medium text-[#635c54] hover:border-[#e85d22] hover:text-[#e85d22]"
              >
                <History className="h-3.5 w-3.5" />
                {showPriceHistory ? 'Hide price history' : 'Price history'}
              </button>
            </div>

            {showPriceHistory && (
              <div className="mt-4 rounded-xl border border-[#e7dfd4] bg-[#faf7f2] p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#635c54]">
                  Recent price changes (preserved audit log)
                </h3>
                {priceHistory.length === 0 ? (
                  <p className="mt-2 text-xs text-[#635c54]">No price changes recorded yet.</p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-xs">
                    {priceHistory.map((h) => (
                      <li key={h._id} className="flex items-center justify-between border-b border-[#ece5dc] pb-1.5 last:border-0">
                        <span className="font-medium text-[#1f1d1a]">{h.itemName}</span>
                        <span className="text-[#635c54]">
                          ₹{h.previousPrice} → <strong className="text-[#1f1d1a]">₹{h.newPrice}</strong>{' '}
                          ({new Date(h.changedAt).toLocaleDateString('en-IN')})
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {menus?.length === 0 ? (
              <p className="mt-4 text-sm text-[#635c54]">No menu items listed yet.</p>
            ) : (
              <div className="mt-5 space-y-6">
                {menus.map((menu) => (
                  <div key={menu.id}>
                    <h3 className="font-display text-base font-bold text-[#1f1d1a]">{menu.title}</h3>
                    {menu.description && (
                      <p className="text-xs text-[#635c54]">{menu.description}</p>
                    )}
                    <div className="mt-3 divide-y divide-[#f0e9df]">
                      {menu.items.length === 0 ? (
                        <p className="py-2 text-xs text-[#8c8277]">No items added to this section yet.</p>
                      ) : (
                        menu.items.map((item) => (
                          <div key={item.id} className="flex items-start justify-between gap-4 py-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`h-2.5 w-2.5 rounded-full border ${
                                    item.isVeg
                                      ? 'border-emerald-600 bg-emerald-500'
                                      : 'border-red-600 bg-red-500'
                                  }`}
                                  title={item.isVeg ? 'Vegetarian' : 'Non-vegetarian'}
                                />
                                <span className="font-medium text-[#1f1d1a]">{item.name}</span>
                                {item.isPopular && (
                                  <span className="rounded bg-[#fff1e9] px-1.5 py-0.5 text-[10px] font-semibold text-[#cf4e18]">
                                    Popular
                                  </span>
                                )}
                              </div>
                              {item.description && (
                                <p className="mt-1 text-xs text-[#635c54]">{item.description}</p>
                              )}
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-sm font-bold text-[#1f1d1a]">₹{item.price}</p>
                              {item.unit && (
                                <p className="text-[11px] text-[#8c8277]">{item.unit}</p>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Photos Gallery */}
          {photos?.length > 1 && (
            <section className="nb-card p-6">
              <h2 className="font-display text-xl font-bold text-[#1f1d1a]">Photos</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((photo) => (
                  <img
                    key={photo._id}
                    src={photo.url}
                    alt={photo.caption || business.name}
                    className="aspect-square w-full rounded-xl object-cover"
                    loading="lazy"
                  />
                ))}
              </div>
            </section>
          )}

          {/* Reviews */}
          <section className="nb-card p-6">
            <h2 className="font-display text-xl font-bold text-[#1f1d1a]">
              Customer reviews ({business.reviewCount || 0})
            </h2>

            <form onSubmit={handleReviewSubmit} className="mt-4 rounded-2xl border border-[#e7dfd4] bg-[#faf7f2] p-4">
              <p className="text-sm font-semibold text-[#1f1d1a]">Share your experience</p>
              <div className="mt-2 flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-0.5"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= rating ? 'fill-[#e85d22] text-[#e85d22]' : 'text-[#c9bfb2]'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs font-medium text-[#635c54]">{rating} / 5</span>
              </div>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Short headline (optional)"
                className="mt-3 w-full rounded-xl border border-[#e7dfd4] bg-white px-3 py-2 text-sm focus:border-[#e85d22] focus:outline-none"
              />
              <textarea
                rows={3}
                required
                minLength={10}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="How was the food, hygiene, accuracy of prices, and timings?"
                className="mt-2 w-full rounded-xl border border-[#e7dfd4] bg-white px-3 py-2 text-sm focus:border-[#e85d22] focus:outline-none"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-full bg-[#e85d22] px-5 py-2 text-sm font-semibold text-white hover:bg-[#cf4e18] disabled:opacity-60"
                >
                  {submittingReview ? 'Posting…' : 'Post Review'}
                </button>
                {reviewStatus && <p className="text-xs text-[#635c54]">{reviewStatus}</p>}
              </div>
            </form>

            <div className="mt-6 space-y-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-[#635c54]">No reviews yet. Be the first to review!</p>
              ) : (
                reviews.map((rev) => (
                  <div key={rev._id} className="rounded-xl border border-[#efe8dd] p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#1f1d1a]">
                          {rev.author?.name || 'Community Member'}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="h-3.5 w-3.5 fill-[#e85d22] text-[#e85d22]" />
                          ))}
                          <span className="ml-1 text-[11px] text-[#8c8277]">
                            {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setReportTargetReview(rev._id);
                          setReportType('MISLEADING_INFO');
                          setReportOpen(true);
                        }}
                        className="text-xs text-[#8c8277] hover:text-red-600"
                        title="Report abusive review"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {rev.title && <p className="mt-2 text-sm font-semibold text-[#1f1d1a]">{rev.title}</p>}
                    <p className="mt-1 text-sm leading-relaxed text-[#4f4942]">{rev.comment}</p>

                    {rev.ownerResponse?.text && (
                      <div className="mt-3 rounded-lg border border-[#e7dfd4] bg-[#faf7f2] p-3">
                        <p className="text-xs font-semibold text-[#1f1d1a]">Response from owner</p>
                        <p className="mt-0.5 text-xs text-[#635c54]">{rev.ownerResponse.text}</p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Right Sidebar: Hours + Map + Actions */}
        <aside className="space-y-6">
          <div className="nb-card p-5">
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[#1f1d1a]">
              <Clock className="h-4 w-4 text-[#e85d22]" /> Opening hours
            </h2>
            <p className="mt-1 text-xs text-[#635c54]">
              Timezone: {business.timezone || 'Asia/Kolkata'}
            </p>
            {business.openingStatus?.todayHoursText && (
              <p className="mt-2 rounded-lg bg-[#faf7f2] px-3 py-2 text-xs font-medium text-[#1f1d1a]">
                Today: {business.openingStatus.todayHoursText}
                {business.openingStatus.nextChangeText && ` · ${business.openingStatus.nextChangeText}`}
              </p>
            )}
            <ul className="mt-3 space-y-1.5 text-xs">
              {DAY_NAMES.map((dayName, idx) => {
                const entry = weeklyHours.find((h) => h.dayOfWeek === idx);
                return (
                  <li key={dayName} className="flex justify-between gap-2 text-[#4f4942]">
                    <span className="font-medium">{dayName}</span>
                    <span>
                      {!entry
                        ? 'Not listed'
                        : entry.isClosed
                          ? 'Closed'
                          : (entry.periods || []).map((p) => `${p.openTime}–${p.closeTime}`).join(', ')}
                    </span>
                  </li>
                );
              })}
            </ul>

            {specialHours?.length > 0 && (
              <div className="mt-4 border-t border-[#f0e9df] pt-3">
                <p className="text-xs font-bold text-[#1f1d1a]">Special / holiday hours</p>
                <ul className="mt-1.5 space-y-1 text-xs text-[#635c54]">
                  {specialHours.map((sh) => (
                    <li key={sh._id} className="flex justify-between gap-2">
                      <span>{sh.date} ({sh.reason})</span>
                      <span className="font-medium">
                        {sh.isClosed ? 'Closed' : (sh.periods || []).map((p) => `${p.openTime}–${p.closeTime}`).join(', ')}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {coords?.length === 2 && (
            <div className="nb-card p-4">
              <h2 className="font-display mb-3 text-base font-bold text-[#1f1d1a]">Location</h2>
              <LeafletMap
                businesses={[business]}
                center={[coords[1], coords[0]]}
                zoom={15}
                heightClass="h-[240px]"
              />
              {business.address?.landmark && (
                <p className="mt-2 text-xs text-[#635c54]">Landmark: {business.address.landmark}</p>
              )}
            </div>
          )}

          <div className="nb-card space-y-2.5 p-5">
            <h2 className="font-display text-base font-bold text-[#1f1d1a]">Trust &amp; actions</h2>
            <button
              type="button"
              onClick={() => {
                setReportTargetReview(null);
                setReportType('INCORRECT_PRICE');
                setReportOpen(true);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#e7dfd4] px-4 py-2.5 text-sm font-medium text-[#1f1d1a] hover:bg-[#f3ede4]"
            >
              <Flag className="h-4 w-4 text-[#e85d22]" /> Report incorrect information
            </button>
            {(!business.owner || (user && String(business.owner._id || business.owner) !== String(user.id))) && (
              <button
                type="button"
                onClick={() => setClaimOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#e7dfd4] px-4 py-2.5 text-sm font-medium text-[#1f1d1a] hover:bg-[#f3ede4]"
              >
                <ShieldCheck className="h-4 w-4 text-emerald-700" /> Own this business? Claim it
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#1f1d1a]">
              {reportTargetReview ? 'Report review' : 'Report incorrect information'}
            </h3>
            <p className="mt-1 text-xs text-[#635c54]">
              Reports open a private review workflow between you, the business owner, and NearBite admins.
            </p>
            <form onSubmit={handleReportSubmit} className="mt-4 space-y-3">
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="w-full rounded-xl border border-[#e7dfd4] bg-[#faf7f2] px-3 py-2 text-sm"
              >
                {REPORT_TYPES.map((rt) => (
                  <option key={rt} value={rt}>{REPORT_TYPE_LABELS[rt]}</option>
                ))}
              </select>
              {reportType === 'INCORRECT_PRICE' && (
                <input
                  type="number"
                  min="0"
                  value={reportedPrice}
                  onChange={(e) => setReportedPrice(e.target.value)}
                  placeholder="Observed price in ₹ (optional)"
                  className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm"
                />
              )}
              <textarea
                rows={3}
                required
                minLength={10}
                value={reportDesc}
                onChange={(e) => setReportDesc(e.target.value)}
                placeholder="Describe what seems wrong (minimum 10 characters)…"
                className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm"
              />
              {reportMessage && <p className="text-xs font-medium text-[#e85d22]">{reportMessage}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-full border border-[#e7dfd4] px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#e85d22] px-5 py-2 text-sm font-semibold text-white"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Claim Modal */}
      {claimOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="font-display text-lg font-bold text-[#1f1d1a]">Claim {business.name}</h3>
            <p className="mt-1 text-xs text-[#635c54]">
              Claims are reviewed manually by admins. Small street vendors do not need formal company paperwork.
            </p>
            <form onSubmit={handleClaimSubmit} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={claimRelation}
                onChange={(e) => setClaimRelation(e.target.value)}
                placeholder="Your role (e.g. Owner, Co-owner, Manager)"
                className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm"
              />
              <input
                type="text"
                value={claimPhone}
                onChange={(e) => setClaimPhone(e.target.value)}
                placeholder="Contact phone (optional)"
                className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                required
                minLength={10}
                value={claimMsg}
                onChange={(e) => setClaimMsg(e.target.value)}
                placeholder="How can our team verify your connection to this stall or restaurant?"
                className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm"
              />
              {claimNotice && <p className="text-xs font-medium text-emerald-700">{claimNotice}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setClaimOpen(false)}
                  className="rounded-full border border-[#e7dfd4] px-4 py-2 text-sm"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#1f1d1a] px-5 py-2 text-sm font-semibold text-white"
                >
                  Submit Claim
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
