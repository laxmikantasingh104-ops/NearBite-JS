'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiRequest } from '@/lib/api';

function ResetPasswordContent() {
  const params = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const res = await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: { token, password },
      });
      setMessage(res.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="nb-card p-8">
        <h1 className="font-display text-2xl font-bold">Choose a new password</h1>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 8 chars)"
            className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2.5 text-sm"
          />
          {message && <p className="text-xs text-emerald-700">{message}</p>}
          {error && <p className="text-xs text-red-700">{error}</p>}
          <button type="submit" className="w-full rounded-full bg-[#e85d22] py-2.5 text-sm font-semibold text-white">
            Update Password
          </button>
        </form>
        <Link href="/auth/login" className="mt-4 block text-center text-xs text-[#635c54] hover:text-[#e85d22]">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm">Loading…</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
