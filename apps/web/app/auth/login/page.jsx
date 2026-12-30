'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export default function LoginPage() {
  const router = useRouter();
  const { login, verifyMfaLogin } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaToken, setMfaToken] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await login({ email, password });
      if (res.mfaRequired) {
        setMfaToken(res.mfaToken);
        return;
      }
      if (res.user?.role === 'ADMIN') router.push('/admin');
      else if (res.user?.role === 'OWNER') router.push('/owner');
      else router.push('/');
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMfaSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await verifyMfaLogin({ mfaToken, code: mfaCode });
      if (res.user?.role === 'ADMIN') router.push('/admin');
      else router.push('/');
    } catch (err) {
      setError(err.message || 'Invalid MFA code.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14">
      <div className="nb-card p-8">
        <div className="text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#e85d22] text-white">
            <MapPin className="h-6 w-6" />
          </span>
          <h1 className="font-display mt-4 text-2xl font-extrabold text-[#1f1d1a]">
            {mfaToken ? 'Two-factor verification' : 'Welcome back'}
          </h1>
          <p className="mt-1 text-sm text-[#635c54]">
            {mfaToken ? 'Enter the 6-digit code from your authenticator app.' : 'Sign in to NearBite'}
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        {mfaToken ? (
          <form onSubmit={handleMfaSubmit} className="mt-6 space-y-4">
            <input
              type="text"
              required
              maxLength={6}
              value={mfaCode}
              onChange={(e) => setMfaCode(e.target.value)}
              placeholder="000000"
              className="w-full rounded-xl border border-[#e7dfd4] px-3 py-3 text-center text-lg tracking-widest focus:border-[#e85d22] focus:outline-none"
            />
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#e85d22] py-3 text-sm font-semibold text-white hover:bg-[#cf4e18]"
            >
              {submitting ? 'Verifying…' : 'Verify & Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-semibold text-[#635c54]">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-xl border border-[#e7dfd4] px-3 py-2.5 text-sm focus:border-[#e85d22] focus:outline-none"
              />
            </div>
            <div>
              <div className="flex justify-between">
                <label className="text-xs font-semibold text-[#635c54]">Password</label>
                <Link href="/forgot-password" className="text-xs font-medium text-[#e85d22] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1 w-full rounded-xl border border-[#e7dfd4] px-3 py-2.5 text-sm focus:border-[#e85d22] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#e85d22] py-3 text-sm font-semibold text-white transition hover:bg-[#cf4e18] disabled:opacity-60"
            >
              {submitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-[#635c54]">
          New to NearBite?{' '}
          <Link href="/auth/register" className="font-semibold text-[#e85d22] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
