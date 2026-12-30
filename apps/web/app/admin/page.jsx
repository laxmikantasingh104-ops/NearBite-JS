'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shield } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { VerificationBadge } from '@/components/StatusBadges';

export default function AdminDashboardPage() {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [businesses, setBusinesses] = useState([]);
  const [claims, setClaims] = useState([]);
  const [verifications, setVerifications] = useState([]);
  const [disputes, setDisputes] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [users, setUsers] = useState([]);
  const [duplicates, setDuplicates] = useState([]);
  const [logs, setLogs] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadAll() {
    setError('');
    try {
      const [ov, biz, cl, ver, disp, rev, sug, usr, dup, aud] = await Promise.all([
        apiRequest('/admin/overview'),
        apiRequest('/admin/businesses'),
        apiRequest('/admin/claims'),
        apiRequest('/admin/verifications'),
        apiRequest('/admin/disputes'),
        apiRequest('/admin/reviews'),
        apiRequest('/admin/suggestions'),
        apiRequest('/admin/users'),
        apiRequest('/admin/duplicates'),
        apiRequest('/admin/audit-logs'),
      ]);
      setOverview(ov);
      setBusinesses(biz.items || []);
      setClaims(cl.claims || []);
      setVerifications(ver.requests || []);
      setDisputes(disp.disputes || []);
      setReviews(rev.reviews || []);
      setSuggestions(sug.suggestions || []);
      setUsers(usr.users || []);
      setDuplicates(dup.duplicates || []);
      setLogs(aud.logs || []);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (!authLoading && isAdmin) loadAll();
  }, [authLoading, isAdmin]);

  async function action(fn, okMsg) {
    setMessage('');
    setError('');
    try {
      await fn();
      setMessage(okMsg);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!authLoading && !isAdmin) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <Shield className="mx-auto h-12 w-12 text-[#e85d22]" />
        <h1 className="font-display mt-4 text-2xl font-bold">Admin access required</h1>
        <p className="mt-2 text-sm text-[#635c54]">
          This area is strictly restricted to authorized NearBite administrators.
        </p>
        <Link href="/auth/login" className="mt-6 inline-block rounded-full bg-[#1f1d1a] px-6 py-2.5 text-sm font-semibold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-[#1f1d1a]">Admin moderation console</h1>
          <p className="text-sm text-[#635c54]">
            Signed in as {user?.email} · MFA: {user?.mfaEnabled ? 'Enabled' : 'Not enabled (recommended!)'}
          </p>
        </div>
        {!user?.mfaEnabled && (
          <Link href="/profile" className="rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900">
            Enable Admin MFA
          </Link>
        )}
      </div>

      {message && <div className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</div>}
      {error && <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      <div className="mt-5 flex flex-wrap gap-2 border-b border-[#e7dfd4] pb-3 text-xs font-semibold">
        {[
          'overview',
          'businesses',
          'claims',
          'verifications',
          'disputes',
          'reviews',
          'suggestions',
          'duplicates',
          'users',
          'audit',
        ].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full px-3.5 py-2 capitalize ${
              tab === t ? 'bg-[#1f1d1a] text-white' : 'bg-white text-[#635c54] hover:bg-[#f3ede4]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'overview' && overview && (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Object.entries(overview.stats).map(([key, val]) => (
              <div key={key} className="nb-card p-4">
                <p className="text-xs capitalize text-[#635c54]">{key.replace(/([A-Z])/g, ' $1')}</p>
                <p className="font-display mt-1 text-2xl font-extrabold">{val}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'businesses' && (
          <div className="nb-card divide-y divide-[#f0e9df] p-4">
            {businesses.map((b) => (
              <div key={b._id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-semibold">{b.name}</p>
                  <p className="text-xs text-[#635c54]">{b.category?.name} · {b.address?.city} · {b.status}</p>
                  <div className="mt-1"><VerificationBadge status={b.verificationStatus} compact /></div>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => action(() => apiRequest(`/admin/businesses/${b._id}`, { method: 'PATCH', body: { verificationStatus: 'OWNER_VERIFIED' } }), 'Marked Owner Verified.')}
                    className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800"
                  >
                    Verify Owner
                  </button>
                  <button
                    type="button"
                    onClick={() => action(() => apiRequest(`/admin/businesses/${b._id}`, { method: 'PATCH', body: { isFeatured: !b.isFeatured } }), 'Updated featured state.')}
                    className="rounded-full border border-[#e7dfd4] px-3 py-1 font-semibold"
                  >
                    {b.isFeatured ? 'Unfeature' : 'Feature'}
                  </button>
                  <button
                    type="button"
                    onClick={() => action(() => apiRequest(`/admin/businesses/${b._id}`, { method: 'PATCH', body: { status: b.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED' } }), 'Updated suspension status.')}
                    className="rounded-full bg-red-50 px-3 py-1 font-semibold text-red-700"
                  >
                    {b.status === 'SUSPENDED' ? 'Restore' : 'Suspend'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'claims' && (
          <div className="nb-card space-y-3 p-4">
            {claims.length === 0 ? <p className="text-sm text-[#635c54]">No claims.</p> : claims.map((c) => (
              <div key={c._id} className="rounded-xl border border-[#efe8dd] p-4 text-sm">
                <p className="font-semibold">{c.business?.name} — claimed by {c.claimant?.name} ({c.relationship})</p>
                <p className="mt-1 text-xs text-[#635c54]">{c.message} · Status: {c.status}</p>
                {c.status === 'PENDING' && (
                  <div className="mt-2 flex gap-2 text-xs">
                    <button type="button" onClick={() => action(() => apiRequest(`/admin/claims/${c._id}/review`, { method: 'POST', body: { decision: 'APPROVED', grantOwnerVerified: true } }), 'Claim approved.')} className="rounded-full bg-emerald-600 px-3 py-1 text-white">Approve</button>
                    <button type="button" onClick={() => action(() => apiRequest(`/admin/claims/${c._id}/review`, { method: 'POST', body: { decision: 'REJECTED' } }), 'Claim rejected.')} className="rounded-full bg-red-600 px-3 py-1 text-white">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'verifications' && (
          <div className="nb-card space-y-3 p-4">
            {verifications.length === 0 ? <p className="text-sm text-[#635c54]">No verification requests.</p> : verifications.map((r) => (
              <div key={r._id} className="rounded-xl border border-[#efe8dd] p-4 text-sm">
                <p className="font-semibold">{r.business?.name} → {r.requestedStatus}</p>
                <p className="mt-1 text-xs text-[#635c54]">{r.evidenceType}: {r.evidenceSummary} ({r.decision})</p>
                {r.decision === 'PENDING' && (
                  <div className="mt-2 flex gap-2 text-xs">
                    <button type="button" onClick={() => action(() => apiRequest(`/admin/verifications/${r._id}/review`, { method: 'POST', body: { decision: 'APPROVED' } }), 'Verification approved.')} className="rounded-full bg-emerald-600 px-3 py-1 text-white">Approve</button>
                    <button type="button" onClick={() => action(() => apiRequest(`/admin/verifications/${r._id}/review`, { method: 'POST', body: { decision: 'REJECTED' } }), 'Verification rejected.')} className="rounded-full bg-red-600 px-3 py-1 text-white">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'disputes' && (
          <div className="nb-card space-y-3 p-4">
            {disputes.length === 0 ? <p className="text-sm text-[#635c54]">No disputes.</p> : disputes.map((d) => (
              <div key={d._id} className="rounded-xl border border-[#efe8dd] p-4 text-sm">
                <p className="font-semibold">{d.business?.name} — {d.disputeType} ({d.status})</p>
                <p className="mt-1 text-xs text-[#635c54]">{d.summary}</p>
                {d.ownerResponse?.text && <p className="mt-1 text-xs"><strong>Owner:</strong> {d.ownerResponse.text}</p>}
                {!['RESOLVED', 'CLOSED'].includes(d.status) && (
                  <button
                    type="button"
                    onClick={() => action(() => apiRequest(`/admin/disputes/${d._id}/resolve`, { method: 'POST', body: { status: 'RESOLVED', decision: 'Reviewed and resolved by NearBite admin.' } }), 'Dispute resolved.')}
                    className="mt-2 rounded-full bg-[#1f1d1a] px-3 py-1 text-xs font-semibold text-white"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'reviews' && (
          <div className="nb-card space-y-3 p-4">
            {reviews.map((r) => (
              <div key={r._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#efe8dd] p-3 text-xs">
                <div>
                  <p className="font-semibold">{r.business?.name} · {r.rating}★ by {r.author?.name} ({r.moderationStatus})</p>
                  <p className="text-[#635c54]">{r.comment}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => action(() => apiRequest(`/admin/reviews/${r._id}/moderate`, { method: 'PATCH', body: { moderationStatus: 'PUBLISHED' } }), 'Review published.')} className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">Publish</button>
                  <button type="button" onClick={() => action(() => apiRequest(`/admin/reviews/${r._id}/moderate`, { method: 'PATCH', body: { moderationStatus: 'HIDDEN' } }), 'Review hidden.')} className="rounded-full bg-amber-50 px-3 py-1 font-semibold text-amber-800">Hide</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'suggestions' && (
          <div className="nb-card space-y-3 p-4">
            {suggestions.length === 0 ? <p className="text-sm text-[#635c54]">No food-type suggestions.</p> : suggestions.map((s) => (
              <div key={s._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#efe8dd] p-3 text-xs">
                <span className="font-semibold">{s.name} ({s.status})</span>
                {s.status === 'PENDING' && (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => action(() => apiRequest(`/admin/suggestions/${s._id}/review`, { method: 'POST', body: { decision: 'APPROVED' } }), 'Food type approved.')} className="rounded-full bg-emerald-600 px-3 py-1 text-white">Approve</button>
                    <button type="button" onClick={() => action(() => apiRequest(`/admin/suggestions/${s._id}/review`, { method: 'POST', body: { decision: 'REJECTED' } }), 'Suggestion rejected.')} className="rounded-full bg-red-600 px-3 py-1 text-white">Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'duplicates' && (
          <div className="nb-card p-4 text-sm">
            {duplicates.length === 0 ? (
              <p className="text-[#635c54]">No duplicate business clusters detected.</p>
            ) : (
              duplicates.map((group, idx) => (
                <div key={idx} className="mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs">
                  {group.map((g) => <p key={g._id}>{g.name} — {g.address?.area}, {g.address?.city}</p>)}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'users' && (
          <div className="nb-card divide-y divide-[#f0e9df] p-4 text-xs">
            {users.map((u) => (
              <div key={u._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div>
                  <span className="font-semibold">{u.name}</span> ({u.email}) — <strong>{u.role}</strong> · {u.isActive ? 'Active' : 'Suspended'}
                </div>
                {u.role !== 'ADMIN' && (
                  <button
                    type="button"
                    onClick={() => action(() => apiRequest(`/admin/users/${u._id}`, { method: 'PATCH', body: { isActive: !u.isActive } }), 'Updated user status.')}
                    className="rounded-full border border-[#e7dfd4] px-3 py-1 font-semibold"
                  >
                    {u.isActive ? 'Suspend' : 'Activate'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'audit' && (
          <div className="nb-card divide-y divide-[#f0e9df] p-4 text-xs">
            {logs.map((l) => (
              <div key={l._id} className="py-2.5">
                <p className="font-semibold">{l.action} — {l.summary}</p>
                <p className="text-[#635c54]">{l.actor?.email || 'System'} · {new Date(l.createdAt).toLocaleString('en-IN')}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
