'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { apiRequest } from '@/lib/api';

function VerifyEmailContent() {
  const params = useSearchParams();
  const token = params.get('token');
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('Verifying your email address…');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Verification token is missing.');
      return;
    }
    apiRequest('/auth/verify-email', { method: 'POST', body: { token } })
      .then((res) => {
        setStatus('success');
        setMessage(res.message || 'Email verified successfully!');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err.message || 'Verification failed or link expired.');
      });
  }, [token]);

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <div className="nb-card p-8">
        <h1 className="font-display text-2xl font-bold text-[#1f1d1a]">Email verification</h1>
        <p className={`mt-3 text-sm ${status === 'error' ? 'text-red-700' : 'text-[#635c54]'}`}>
          {message}
        </p>
        <Link href="/auth/login" className="mt-6 inline-block rounded-full bg-[#e85d22] px-6 py-2.5 text-sm font-semibold text-white">
          Continue to Sign In
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm">Loading…</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
