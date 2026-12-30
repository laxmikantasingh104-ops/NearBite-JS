'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, Shield, ShieldCheck, User } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';

export default function ProfilePage() {
  const { user, loading, isAuthenticated, refreshUser } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saveMsg, setSaveMsg] = useState('');
  const [reports, setReports] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // MFA setup
  const [mfaSetup, setMfaSetup] = useState(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaMsg, setMfaMsg] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      Promise.all([apiRequest('/reports/mine'), apiRequest('/notifications')])
        .then(([repRes, notifRes]) => {
          setReports(repRes.reports || []);
          setNotifications(notifRes.notifications || []);
        })
        .catch(() => {});
    }
  }, [user]);

  async function handleProfileSave(e) {
    e.preventDefault();
    setSaveMsg('');
    try {
      await apiRequest('/auth/me', { method: 'PATCH', body: { name, phone } });
      await refreshUser();
      setSaveMsg('Profile updated.');
    } catch (err) {
      setSaveMsg(err.message || 'Could not update profile.');
    }
  }

  async function startMfaSetup() {
    setMfaMsg('');
    try {
      const data = await apiRequest('/auth/mfa/setup', { method: 'POST' });
      setMfaSetup(data);
    } catch (err) {
      setMfaMsg(err.message);
    }
  }

  async function confirmMfa(e) {
    e.preventDefault();
    setMfaMsg('');
    try {
      await apiRequest('/auth/mfa/enable', { method: 'POST', body: { code: mfaCode } });
      setMfaSetup(null);
      setMfaCode('');
      setMfaMsg('Two-factor authentication enabled successfully.');
      await refreshUser();
    } catch (err) {
      setMfaMsg(err.message);
    }
  }

  if (!loading && !isAuthenticated) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <User className="mx-auto h-10 w-10 text-[#e85d22]" />
        <h1 className="font-display mt-4 text-2xl font-bold">Sign in to your account</h1>
        <Link href="/auth/login" className="mt-6 inline-block rounded-full bg-[#e85d22] px-6 py-2.5 text-sm font-semibold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#1f1d1a]">Your profile</h1>
        <p className="mt-1 text-sm text-[#635c54]">
          Role: <span className="font-semibold text-[#1f1d1a]">{user?.role}</span> · Email{' '}
          {user?.isEmailVerified ? (
            <span className="font-semibold text-emerald-700">verified</span>
          ) : (
            <span className="font-semibold text-amber-700">not verified yet</span>
          )}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={handleProfileSave} className="nb-card space-y-4 p-6">
          <h2 className="font-display text-lg font-bold">Account details</h2>
          <div>
            <label className="text-xs font-medium text-[#635c54]">Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[#635c54]">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center justify-between">
            <button type="submit" className="rounded-full bg-[#e85d22] px-5 py-2 text-sm font-semibold text-white">
              Save Changes
            </button>
            {saveMsg && <span className="text-xs text-emerald-700">{saveMsg}</span>}
          </div>
        </form>

        {/* Security & TOTP MFA */}
        <div className="nb-card space-y-4 p-6">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <Shield className="h-5 w-5 text-[#e85d22]" /> Security &amp; MFA
          </h2>
          <p className="text-xs text-[#635c54]">
            Two-factor authentication (TOTP) adds a second verification step with Google Authenticator or Authy. Strongly recommended for admins.
          </p>

          {user?.mfaEnabled ? (
            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">
              <ShieldCheck className="h-4 w-4" /> MFA is enabled
            </div>
          ) : mfaSetup ? (
            <form onSubmit={confirmMfa} className="space-y-3">
              <img src={mfaSetup.qrDataUrl} alt="MFA QR Code" className="h-40 w-40 rounded-lg border" />
              <p className="text-[11px] break-all text-[#635c54]">Manual key: {mfaSetup.secret}</p>
              <input
                type="text"
                maxLength={6}
                required
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder="Enter 6-digit code"
                className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-full bg-[#1f1d1a] px-5 py-2 text-sm font-semibold text-white">
                Confirm &amp; Enable MFA
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={startMfaSetup}
              className="rounded-full border border-[#e7dfd4] px-5 py-2 text-sm font-semibold hover:bg-[#f3ede4]"
            >
              Set up Authenticator App
            </button>
          )}
          {mfaMsg && <p className="text-xs font-medium text-[#e85d22]">{mfaMsg}</p>}
        </div>
      </div>

      {/* Notifications */}
      <section className="nb-card p-6">
        <h2 className="font-display flex items-center gap-2 text-lg font-bold">
          <Bell className="h-5 w-5 text-[#e85d22]" /> Notifications
        </h2>
        {notifications.length === 0 ? (
          <p className="mt-3 text-sm text-[#635c54]">No notifications yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#f0e9df]">
            {notifications.map((n) => (
              <li key={n._id} className="py-3 text-sm">
                <p className="font-semibold text-[#1f1d1a]">{n.title}</p>
                <p className="text-xs text-[#635c54]">{n.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Submitted reports */}
      <section className="nb-card p-6">
        <h2 className="font-display text-lg font-bold">My submitted reports</h2>
        {reports.length === 0 ? (
          <p className="mt-3 text-sm text-[#635c54]">You have not submitted any reports.</p>
        ) : (
          <div className="mt-3 space-y-3">
            {reports.map((r) => (
              <div key={r._id} className="rounded-xl border border-[#efe8dd] p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/business/${r.business?.slug}`} className="font-semibold hover:text-[#e85d22]">
                    {r.business?.name}
                  </Link>
                  <span className="rounded-full bg-[#f3ede4] px-2.5 py-0.5 text-xs font-semibold">
                    {r.linkedDispute?.status || r.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#635c54]">{r.reportType.replace(/_/g, ' ')} — {r.description}</p>
                {r.linkedDispute?.ownerResponse?.text && (
                  <p className="mt-2 rounded-lg bg-[#faf7f2] p-2 text-xs text-[#4f4942]">
                    <strong>Owner response:</strong> {r.linkedDispute.ownerResponse.text}
                  </p>
                )}
                {r.linkedDispute?.adminResolution?.decision && (
                  <p className="mt-1.5 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-900">
                    <strong>Resolution:</strong> {r.linkedDispute.adminResolution.decision}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
