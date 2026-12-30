'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  CheckCircle2,
  Clock,
  MessageSquare,
  Plus,
  ShieldCheck,
  Store,
  Utensils,
} from 'lucide-react';
import {
  DAY_NAMES,
  VERIFICATION_EVIDENCE_TYPES,
  VERIFICATION_LABELS,
} from '@nearbite/shared';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { OpenStatusBadge, VerificationBadge } from '@/components/StatusBadges';

export default function OwnerDashboardPage() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [categories, setCategories] = useState([]);
  const [foodTypes, setFoodTypes] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [bundle, setBundle] = useState(null);
  const [activeTab, setActiveTab] = useState('overview'); // overview | add | hours | menu | photos | reviews | disputes | verify
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Add business form
  const [newBiz, setNewBiz] = useState({
    name: '',
    description: '',
    category: '',
    street: '',
    area: '',
    city: 'Bhubaneswar',
    state: 'Odisha',
    latitude: '20.2906',
    longitude: '85.8442',
    phone: '',
    priceRange: 'BUDGET',
  });

  // Menu item form
  const [itemForm, setItemForm] = useState({ name: '', price: '', unit: 'plate', description: '', isVeg: true });
  const [suggestionName, setSuggestionName] = useState('');

  // Hours editor
  const [hoursState, setHoursState] = useState(
    DAY_NAMES.map((_, i) => ({ dayOfWeek: i, isClosed: false, openTime: '10:00', closeTime: '22:00' }))
  );
  const [specialForm, setSpecialForm] = useState({ date: '', isClosed: true, reason: 'Festival holiday' });

  // Verification form
  const [verForm, setVerForm] = useState({
    requestedStatus: 'OWNER_VERIFIED',
    evidenceType: 'STOREFRONT_PHOTO',
    evidenceSummary: '',
  });

  // Closure form
  const [closureReason, setClosureReason] = useState('');

  // Inline response maps
  const [reviewReply, setReviewReply] = useState({});
  const [disputeReply, setDisputeReply] = useState({});

  async function loadDashboard() {
    setError('');
    try {
      const [dash, catRes, ftRes] = await Promise.all([
        apiRequest('/owner/dashboard'),
        apiRequest('/categories'),
        apiRequest('/food-types'),
      ]);
      setDashboard(dash);
      setCategories(catRes.categories || []);
      setFoodTypes(ftRes.foodTypes || []);
      if (!newBiz.category && catRes.categories?.[0]) {
        setNewBiz((prev) => ({ ...prev, category: catRes.categories[0].id }));
      }
      if (!selectedId && dash.businesses?.[0]) {
        setSelectedId(dash.businesses[0].id);
      }
    } catch (err) {
      setError(err.message || 'Could not load owner dashboard.');
    }
  }

  async function loadBundle(businessId) {
    if (!businessId) return;
    try {
      const data = await apiRequest(`/owner/businesses/${businessId}/manage`);
      setBundle(data);
      const mapped = DAY_NAMES.map((_, idx) => {
        const existing = (data.weeklyHours || []).find((h) => h.dayOfWeek === idx);
        return {
          dayOfWeek: idx,
          isClosed: existing?.isClosed || false,
          openTime: existing?.periods?.[0]?.openTime || '10:00',
          closeTime: existing?.periods?.[0]?.closeTime || '22:00',
        };
      });
      setHoursState(mapped);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      loadDashboard();
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    if (selectedId) loadBundle(selectedId);
  }, [selectedId]);

  async function handleCreateBusiness(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const res = await apiRequest('/businesses', {
        method: 'POST',
        body: {
          name: newBiz.name,
          description: newBiz.description,
          category: newBiz.category,
          address: {
            street: newBiz.street,
            area: newBiz.area,
            city: newBiz.city,
            state: newBiz.state,
          },
          latitude: Number(newBiz.latitude),
          longitude: Number(newBiz.longitude),
          contact: { phone: newBiz.phone },
          priceRange: newBiz.priceRange,
        },
      });
      setMessage(res.message);
      setNewBiz((prev) => ({ ...prev, name: '', description: '', street: '', area: '' }));
      await loadDashboard();
      if (res.business?.id) setSelectedId(res.business.id);
      setActiveTab('overview');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSaveHours(e) {
    e.preventDefault();
    if (!selectedId) return;
    setMessage('');
    try {
      await apiRequest(`/businesses/${selectedId}/hours`, {
        method: 'PUT',
        body: {
          hours: hoursState.map((h) => ({
            dayOfWeek: h.dayOfWeek,
            isClosed: h.isClosed,
            periods: h.isClosed ? [] : [{ openTime: h.openTime, closeTime: h.closeTime }],
          })),
        },
      });
      setMessage('Weekly opening hours saved.');
      await loadBundle(selectedId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddSpecialHour(e) {
    e.preventDefault();
    if (!selectedId || !specialForm.date) return;
    try {
      await apiRequest(`/businesses/${selectedId}/special-hours`, {
        method: 'POST',
        body: { ...specialForm, periods: [] },
      });
      setMessage('Special holiday hour saved.');
      setSpecialForm({ date: '', isClosed: true, reason: 'Festival holiday' });
      await loadBundle(selectedId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddMenuItem(e) {
    e.preventDefault();
    if (!selectedId || !bundle?.menus?.[0]) return;
    try {
      await apiRequest(`/businesses/${selectedId}/menu-items`, {
        method: 'POST',
        body: {
          menuId: bundle.menus[0]._id,
          name: itemForm.name,
          price: Number(itemForm.price),
          unit: itemForm.unit,
          description: itemForm.description,
          isVeg: itemForm.isVeg,
        },
      });
      setItemForm({ name: '', price: '', unit: 'plate', description: '', isVeg: true });
      setMessage('Menu item added.');
      await loadBundle(selectedId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleQuickPriceUpdate(item, newPrice) {
    try {
      await apiRequest(`/businesses/${selectedId}/menu-items/${item._id}`, {
        method: 'PATCH',
        body: { price: Number(newPrice), priceChangeReason: 'Updated via Owner Dashboard' },
      });
      setMessage(`Price updated for ${item.name} (previous price saved in history).`);
      await loadBundle(selectedId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file || !selectedId) return;
    const form = new FormData();
    form.append('photo', file);
    form.append('photoType', 'FOOD');
    setMessage('Uploading photo…');
    try {
      await apiRequest(`/businesses/${selectedId}/photos`, {
        method: 'POST',
        body: form,
        isFormData: true,
      });
      setMessage('Photo uploaded and validated.');
      await loadBundle(selectedId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSuggestFoodType(e) {
    e.preventDefault();
    try {
      const res = await apiRequest('/food-types/suggestions', {
        method: 'POST',
        body: { name: suggestionName, businessId: selectedId || null },
      });
      setMessage(res.message);
      setSuggestionName('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleReviewRespond(reviewId) {
    const text = reviewReply[reviewId];
    if (!text) return;
    try {
      await apiRequest(`/reviews/${reviewId}/respond`, { method: 'POST', body: { text } });
      setMessage('Response posted.');
      await loadBundle(selectedId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDisputeRespond(disputeId) {
    const text = disputeReply[disputeId];
    if (!text) return;
    try {
      await apiRequest(`/disputes/${disputeId}/owner-response`, { method: 'POST', body: { text } });
      setMessage('Private dispute response sent.');
      await loadBundle(selectedId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleVerificationRequest(e) {
    e.preventDefault();
    if (!selectedId) return;
    try {
      const res = await apiRequest(`/owner/businesses/${selectedId}/verification-requests`, {
        method: 'POST',
        body: verForm,
      });
      setMessage(res.message);
      setVerForm((p) => ({ ...p, evidenceSummary: '' }));
      await loadBundle(selectedId);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleClosureUpdate(status) {
    if (!selectedId) return;
    try {
      await apiRequest(`/businesses/${selectedId}/closure`, {
        method: 'PATCH',
        body: { status, reason: closureReason },
      });
      setMessage(`Business status set to ${status}.`);
      await loadBundle(selectedId);
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <Store className="mx-auto h-12 w-12 text-[#e85d22]" />
        <h1 className="font-display mt-4 text-3xl font-extrabold text-[#1f1d1a]">
          NearBite for Local Businesses
        </h1>
        <p className="mt-2 text-sm text-[#635c54]">
          List your restaurant, café, sweet shop, bakery, or street-food stall for free. Manage
          hours, menus, listed prices, photos, and customer reviews from one dashboard.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/auth/register?type=OWNER" className="rounded-full bg-[#e85d22] px-6 py-2.5 text-sm font-semibold text-white">
            Register Free
          </Link>
          <Link href="/auth/login" className="rounded-full border border-[#e7dfd4] bg-white px-6 py-2.5 text-sm font-semibold">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#1f1d1a]">Owner dashboard</h1>
          <p className="text-sm text-[#635c54]">
            Free V1 management for {user?.name} · Every business change is securely authorized server-side.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('add')}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#e85d22] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#cf4e18]"
        >
          <Plus className="h-4 w-4" /> Add Business
        </button>
      </div>

      {message && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* KPIs */}
      {dashboard && (
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="nb-card p-4">
            <p className="text-xs text-[#635c54]">My Listings</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{dashboard.stats.businessCount}</p>
          </div>
          <div className="nb-card p-4">
            <p className="text-xs text-[#635c54]">Published Reviews</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{dashboard.stats.totalReviews}</p>
          </div>
          <div className="nb-card p-4">
            <p className="text-xs text-[#635c54]">Open Disputes</p>
            <p className="font-display mt-1 text-2xl font-extrabold text-[#e85d22]">{dashboard.stats.openDisputes}</p>
          </div>
          <div className="nb-card p-4">
            <p className="text-xs text-[#635c54]">Pending Claims</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{dashboard.stats.pendingClaims}</p>
          </div>
        </div>
      )}

      {/* Business Selector + Tabs */}
      {dashboard?.businesses?.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <label className="text-xs font-semibold uppercase tracking-wide text-[#635c54]">Managing:</label>
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-xl border border-[#e7dfd4] bg-white px-3 py-2 text-sm font-semibold"
          >
            {dashboard.businesses.map((b) => (
              <option key={b.id} value={b.id}>{b.name} ({VERIFICATION_LABELS[b.verificationStatus]})</option>
            ))}
          </select>
          {bundle?.business?.slug && (
            <Link href={`/business/${bundle.business.slug}`} className="text-xs font-semibold text-[#e85d22] hover:underline">
              View public page →
            </Link>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2 border-b border-[#e7dfd4] pb-3 text-sm">
        {[
          { id: 'overview', label: 'Overview', Icon: Store },
          { id: 'menu', label: 'Menu & Prices', Icon: Utensils },
          { id: 'hours', label: 'Hours & Closure', Icon: Clock },
          { id: 'photos', label: 'Photos', Icon: Camera },
          { id: 'reviews', label: 'Reviews', Icon: MessageSquare },
          { id: 'disputes', label: 'Reports & Disputes', Icon: CheckCircle2 },
          { id: 'verify', label: 'Verification', Icon: ShieldCheck },
          { id: 'add', label: '+ Add Listing', Icon: Plus },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === id ? 'bg-[#1f1d1a] text-white' : 'bg-white text-[#635c54] hover:bg-[#f3ede4]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'overview' && (
          <div className="grid gap-4 md:grid-cols-2">
            {(dashboard?.businesses || []).length === 0 ? (
              <div className="nb-card col-span-2 p-10 text-center">
                <p className="text-sm text-[#635c54]">
                  You do not manage any businesses yet. Add a new listing or claim an existing one from its detail page.
                </p>
              </div>
            ) : (
              dashboard.businesses.map((b) => (
                <div key={b.id} className="nb-card p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-bold">{b.name}</h3>
                      <p className="text-xs text-[#635c54]">{b.category?.name} · {b.address?.area}, {b.address?.city}</p>
                    </div>
                    <OpenStatusBadge openingStatus={b.openingStatus} />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <VerificationBadge status={b.verificationStatus} />
                    <span className="text-xs text-[#635c54]">Rating: {b.averageRating || 0} ({b.reviewCount || 0})</span>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setSelectedId(b.id); setActiveTab('menu'); }}
                      className="rounded-full bg-[#fff1e9] px-3.5 py-1.5 text-xs font-semibold text-[#c24614]"
                    >
                      Manage Menu
                    </button>
                    <Link href={`/business/${b.slug}`} className="rounded-full border border-[#e7dfd4] px-3.5 py-1.5 text-xs font-semibold">
                      Open Page
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'add' && (
          <form onSubmit={handleCreateBusiness} className="nb-card max-w-2xl space-y-4 p-6">
            <h2 className="font-display text-xl font-bold">Add a local food business</h2>
            <p className="text-xs text-[#635c54]">
              New listings start as <strong>Community Added</strong> and never automatically receive the Owner Verified badge.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="Business name" value={newBiz.name} onChange={(e) => setNewBiz({ ...newBiz, name: e.target.value })} className="rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
              <select required value={newBiz.category} onChange={(e) => setNewBiz({ ...newBiz, category: e.target.value })} className="rounded-xl border border-[#e7dfd4] bg-white px-3 py-2 text-sm">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <textarea rows={3} placeholder="Short description of specialties" value={newBiz.description} onChange={(e) => setNewBiz({ ...newBiz, description: e.target.value })} className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
            <div className="grid gap-3 sm:grid-cols-2">
              <input required placeholder="Street / stall location" value={newBiz.street} onChange={(e) => setNewBiz({ ...newBiz, street: e.target.value })} className="rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
              <input required placeholder="Area / neighborhood" value={newBiz.area} onChange={(e) => setNewBiz({ ...newBiz, area: e.target.value })} className="rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
              <input required placeholder="City" value={newBiz.city} onChange={(e) => setNewBiz({ ...newBiz, city: e.target.value })} className="rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
              <input required placeholder="State" value={newBiz.state} onChange={(e) => setNewBiz({ ...newBiz, state: e.target.value })} className="rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
              <input required type="number" step="any" placeholder="Latitude (e.g. 20.2906)" value={newBiz.latitude} onChange={(e) => setNewBiz({ ...newBiz, latitude: e.target.value })} className="rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
              <input required type="number" step="any" placeholder="Longitude (e.g. 85.8442)" value={newBiz.longitude} onChange={(e) => setNewBiz({ ...newBiz, longitude: e.target.value })} className="rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
              <input placeholder="Phone" value={newBiz.phone} onChange={(e) => setNewBiz({ ...newBiz, phone: e.target.value })} className="rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
              <select value={newBiz.priceRange} onChange={(e) => setNewBiz({ ...newBiz, priceRange: e.target.value })} className="rounded-xl border border-[#e7dfd4] bg-white px-3 py-2 text-sm">
                <option value="BUDGET">Budget (₹)</option>
                <option value="MODERATE">Moderate (₹₹)</option>
                <option value="UPSCALE">Upscale (₹₹₹)</option>
              </select>
            </div>
            <button type="submit" className="rounded-full bg-[#e85d22] px-6 py-2.5 text-sm font-semibold text-white">
              Submit Business
            </button>
          </form>
        )}

        {activeTab === 'menu' && bundle && (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="nb-card space-y-4 p-6 lg:col-span-2">
              <h2 className="font-display text-lg font-bold">Menu items &amp; listed prices</h2>
              <div className="divide-y divide-[#f0e9df]">
                {(bundle.menuItems || []).map((item) => (
                  <div key={item._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-xs text-[#635c54]">{item.unit} · {item.isVeg ? 'Veg' : 'Non-veg'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">₹{item.price}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = window.prompt(`New price (₹) for ${item.name}:`, String(item.price));
                          if (next !== null && !Number.isNaN(Number(next))) {
                            handleQuickPriceUpdate(item, next);
                          }
                        }}
                        className="rounded-full border border-[#e7dfd4] px-3 py-1 text-xs font-medium hover:border-[#e85d22]"
                      >
                        Update price
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <form onSubmit={handleAddMenuItem} className="nb-card space-y-3 p-5">
                <h3 className="font-display text-base font-bold">Add menu item</h3>
                <input required placeholder="Item name" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
                <div className="grid grid-cols-2 gap-2">
                  <input required type="number" min="0" placeholder="Price (₹)" value={itemForm.price} onChange={(e) => setItemForm({ ...itemForm, price: e.target.value })} className="rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
                  <input placeholder="Unit (plate)" value={itemForm.unit} onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })} className="rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
                </div>
                <textarea rows={2} placeholder="Description" value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
                <button type="submit" className="w-full rounded-full bg-[#e85d22] py-2 text-sm font-semibold text-white">
                  Add Item
                </button>
              </form>

              <form onSubmit={handleSuggestFoodType} className="nb-card space-y-2.5 p-5">
                <h3 className="font-display text-sm font-bold">Suggest a new food type</h3>
                <p className="text-[11px] text-[#635c54]">Current food types: {foodTypes.length}. Suggestions go to admin review.</p>
                <input required placeholder="e.g. Litti Chokha" value={suggestionName} onChange={(e) => setSuggestionName(e.target.value)} className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
                <button type="submit" className="w-full rounded-full border border-[#e7dfd4] py-2 text-xs font-semibold hover:bg-[#f3ede4]">
                  Submit Suggestion
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'hours' && bundle && (
          <div className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={handleSaveHours} className="nb-card space-y-3 p-6">
              <h2 className="font-display text-lg font-bold">Weekly opening hours</h2>
              {hoursState.map((row, idx) => (
                <div key={row.dayOfWeek} className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="w-24 font-semibold">{DAY_NAMES[row.dayOfWeek]}</span>
                  <label className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={row.isClosed}
                      onChange={(e) => {
                        const copy = [...hoursState];
                        copy[idx].isClosed = e.target.checked;
                        setHoursState(copy);
                      }}
                    /> Closed
                  </label>
                  {!row.isClosed && (
                    <>
                      <input type="time" value={row.openTime} onChange={(e) => { const c = [...hoursState]; c[idx].openTime = e.target.value; setHoursState(c); }} className="rounded border border-[#e7dfd4] px-2 py-1" />
                      <span>to</span>
                      <input type="time" value={row.closeTime} onChange={(e) => { const c = [...hoursState]; c[idx].closeTime = e.target.value; setHoursState(c); }} className="rounded border border-[#e7dfd4] px-2 py-1" />
                    </>
                  )}
                </div>
              ))}
              <button type="submit" className="rounded-full bg-[#e85d22] px-5 py-2 text-sm font-semibold text-white">
                Save Weekly Hours
              </button>
            </form>

            <div className="space-y-4">
              <form onSubmit={handleAddSpecialHour} className="nb-card space-y-3 p-6">
                <h2 className="font-display text-lg font-bold">Special holiday hours</h2>
                <input required type="date" value={specialForm.date} onChange={(e) => setSpecialForm({ ...specialForm, date: e.target.value })} className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
                <input placeholder="Reason (e.g. Diwali holiday)" value={specialForm.reason} onChange={(e) => setSpecialForm({ ...specialForm, reason: e.target.value })} className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
                <button type="submit" className="rounded-full bg-[#1f1d1a] px-5 py-2 text-xs font-semibold text-white">
                  Add Special Closure
                </button>
              </form>

              <div className="nb-card space-y-3 p-6">
                <h2 className="font-display text-lg font-bold">Temporary / permanent closure</h2>
                <input placeholder="Closure reason (optional)" value={closureReason} onChange={(e) => setClosureReason(e.target.value)} className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm" />
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => handleClosureUpdate('ACTIVE')} className="rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">Mark Active</button>
                  <button type="button" onClick={() => handleClosureUpdate('TEMPORARILY_CLOSED')} className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">Temporarily Closed</button>
                  <button type="button" onClick={() => handleClosureUpdate('PERMANENTLY_CLOSED')} className="rounded-full border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800">Report Permanently Closed</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'photos' && bundle && (
          <div className="nb-card space-y-4 p-6">
            <h2 className="font-display text-lg font-bold">Business photos</h2>
            <p className="text-xs text-[#635c54]">Accepts JPEG, PNG, or WebP up to 5 MB. Files are validated by binary magic bytes and dimensions.</p>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoUpload} className="text-sm" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(bundle.photos || []).map((p) => (
                <img key={p._id} src={p.url} alt={p.caption || 'Photo'} className="aspect-square w-full rounded-xl object-cover" />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'reviews' && bundle && (
          <div className="nb-card space-y-4 p-6">
            <h2 className="font-display text-lg font-bold">Customer reviews</h2>
            <p className="text-xs text-[#635c54]">Owners cannot delete customer reviews. Respond constructively or flag abusive reviews for admin moderation.</p>
            {(bundle.reviews || []).length === 0 ? (
              <p className="text-sm text-[#635c54]">No reviews yet.</p>
            ) : (
              bundle.reviews.map((rev) => (
                <div key={rev._id} className="rounded-xl border border-[#efe8dd] p-4 text-sm">
                  <p className="font-semibold">{rev.author?.name} · {rev.rating}★</p>
                  <p className="mt-1 text-xs text-[#4f4942]">{rev.comment}</p>
                  {rev.ownerResponse?.text ? (
                    <p className="mt-2 rounded bg-[#faf7f2] p-2 text-xs"><strong>Your reply:</strong> {rev.ownerResponse.text}</p>
                  ) : (
                    <div className="mt-2 flex gap-2">
                      <input
                        placeholder="Write a polite public response…"
                        value={reviewReply[rev._id] || ''}
                        onChange={(e) => setReviewReply({ ...reviewReply, [rev._id]: e.target.value })}
                        className="flex-1 rounded-lg border border-[#e7dfd4] px-3 py-1.5 text-xs"
                      />
                      <button type="button" onClick={() => handleReviewRespond(rev._id)} className="rounded-lg bg-[#1f1d1a] px-3 py-1.5 text-xs font-semibold text-white">
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'disputes' && bundle && (
          <div className="nb-card space-y-4 p-6">
            <h2 className="font-display text-lg font-bold">Private reports &amp; disputes</h2>
            {(bundle.disputes || []).length === 0 ? (
              <p className="text-sm text-[#635c54]">No reports filed against this business.</p>
            ) : (
              bundle.disputes.map((d) => (
                <div key={d._id} className="rounded-xl border border-[#efe8dd] p-4 text-sm">
                  <div className="flex justify-between">
                    <span className="font-semibold">{d.disputeType.replace(/_/g, ' ')}</span>
                    <span className="rounded-full bg-[#f3ede4] px-2.5 py-0.5 text-xs font-semibold">{d.status}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#4f4942]">{d.summary}</p>
                  {d.ownerResponse?.text ? (
                    <p className="mt-2 rounded bg-[#faf7f2] p-2 text-xs"><strong>Your response:</strong> {d.ownerResponse.text}</p>
                  ) : (
                    <div className="mt-2 flex gap-2">
                      <input
                        placeholder="Respond privately to this report…"
                        value={disputeReply[d._id] || ''}
                        onChange={(e) => setDisputeReply({ ...disputeReply, [d._id]: e.target.value })}
                        className="flex-1 rounded-lg border border-[#e7dfd4] px-3 py-1.5 text-xs"
                      />
                      <button type="button" onClick={() => handleDisputeRespond(d._id)} className="rounded-lg bg-[#e85d22] px-3 py-1.5 text-xs font-semibold text-white">
                        Send
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'verify' && bundle && (
          <form onSubmit={handleVerificationRequest} className="nb-card max-w-xl space-y-4 p-6">
            <h2 className="font-display text-lg font-bold">Request verification</h2>
            <p className="text-xs text-[#635c54]">
              Street-food vendors and small stalls do not need formal corporate documents — a storefront or menu-board photo works great.
            </p>
            <select value={verForm.requestedStatus} onChange={(e) => setVerForm({ ...verForm, requestedStatus: e.target.value })} className="w-full rounded-xl border border-[#e7dfd4] bg-white px-3 py-2 text-sm">
              <option value="OWNER_VERIFIED">Owner Verified</option>
              <option value="INFORMATION_VERIFIED">Information Verified</option>
            </select>
            <select value={verForm.evidenceType} onChange={(e) => setVerForm({ ...verForm, evidenceType: e.target.value })} className="w-full rounded-xl border border-[#e7dfd4] bg-white px-3 py-2 text-sm">
              {VERIFICATION_EVIDENCE_TYPES.map((ev) => (
                <option key={ev.value} value={ev.value}>{ev.label}</option>
              ))}
            </select>
            <textarea
              rows={3}
              required
              minLength={10}
              value={verForm.evidenceSummary}
              onChange={(e) => setVerForm({ ...verForm, evidenceSummary: e.target.value })}
              placeholder="Describe the verification details for our reviewer…"
              className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-full bg-[#e85d22] px-6 py-2.5 text-sm font-semibold text-white">
              Submit for Review
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
