'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { MapPin } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState(
    params.get('type') === 'OWNER' ? 'OWNER' : 'CUSTOMER'
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await register({ name, email, phone, password, accountType });
      if (res.user?.role === 'OWNER') router.push('/owner');
      else router.push('/');
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
      <div className="nb-card p-8">
        <div className="text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#e85d22] text-white">
            <MapPin className="h-6 w-6" />
          </span>
          <h1 className="font-display mt-4 text-2xl font-extrabold text-[#1f1d1a]">
            Create your account
          </h1>
          <p className="mt-1 text-sm text-[#635c54]">Join NearBite for free local food discovery.</p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-[#f3ede4] p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setAccountType('CUSTOMER')}
            className={`rounded-lg py-2 transition ${
              accountType === 'CUSTOMER' ? 'bg-white text-[#1f1d1a] shadow-sm' : 'text-[#635c54]'
            }`}
          >
            Food Explorer
          </button>
          <button
            type="button"
            onClick={() => setAccountType('OWNER')}
            className={`rounded-lg py-2 transition ${
              accountType === 'OWNER' ? 'bg-white text-[#1f1d1a] shadow-sm' : 'text-[#635c54]'
            }`}
          >
            Business Owner
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label className="text-xs font-semibold text-[#635c54]">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e7dfd4] px-3 py-2.5 text-sm focus:border-[#e85d22] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#635c54]">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e7dfd4] px-3 py-2.5 text-sm focus:border-[#e85d22] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#635c54]">Phone (optional)</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e7dfd4] px-3 py-2.5 text-sm focus:border-[#e85d22] focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#635c54]">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 chars, letters & numbers"
              className="mt-1 w-full rounded-xl border border-[#e7dfd4] px-3 py-2.5 text-sm focus:border-[#e85d22] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#e85d22] py-3 text-sm font-semibold text-white hover:bg-[#cf4e18] disabled:opacity-60"
          >
            {submitting ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#635c54]">
          Already registered?{' '}
          <Link href="/auth/login" className="font-semibold text-[#e85d22] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="py-12 text-center text-sm text-[#635c54]">Loading…</div>}>
      <RegisterForm />
    </Suspense>
  );
}
