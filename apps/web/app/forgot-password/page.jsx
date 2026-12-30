'use client';

import { useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const res = await apiRequest('/auth/forgot-password', { method: 'POST', body: { email } });
      setMessage(res.message);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="nb-card p-8">
        <h1 className="font-display text-2xl font-bold">Reset password</h1>
        <p className="mt-1 text-sm text-[#635c54]">
          Enter your email and we&apos;ll send you a reset link.
        </p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-[#e7dfd4] px-3 py-2.5 text-sm"
          />
          {message && <p className="text-xs text-emerald-700">{message}</p>}
          {error && <p className="text-xs text-red-700">{error}</p>}
          <button type="submit" className="w-full rounded-full bg-[#e85d22] py-2.5 text-sm font-semibold text-white">
            Send Reset Link
          </button>
        </form>
        <Link href="/auth/login" className="mt-4 block text-center text-xs text-[#635c54] hover:text-[#e85d22]">
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
