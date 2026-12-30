'use client';

import { CheckCircle2, Clock, Info, ShieldCheck } from 'lucide-react';
import { VERIFICATION_LABELS } from '@nearbite/shared';

export function OpenStatusBadge({ openingStatus }) {
  if (!openingStatus) return null;
  const status = openingStatus.status;

  let classes = 'bg-[#f1ede8] text-[#635c54] border-[#e2dad0]';
  if (status === 'OPEN') {
    classes = 'bg-[#e7f6ee] text-[#1b7446] border-[#bfe5cf]';
  } else if (status === 'CLOSING_SOON' || status === 'OPENING_SOON') {
    classes = 'bg-[#fef3c7] text-[#92400e] border-[#fde68a]';
  }

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}>
      <Clock className="h-3 w-3 shrink-0" />
      <span>{openingStatus.label || status}</span>
    </span>
  );
}

export function VerificationBadge({ status, compact = false }) {
  const label = VERIFICATION_LABELS[status] || 'Community Added';

  if (status === 'OWNER_VERIFIED') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
        title="Ownership verified through NearBite review."
      >
        <ShieldCheck className="h-3 w-3 shrink-0" />
        <span>{compact ? 'Verified' : label}</span>
      </span>
    );
  }

  if (status === 'INFORMATION_VERIFIED') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800"
        title="Listing details checked by NearBite, ownership not yet claimed."
      >
        <CheckCircle2 className="h-3 w-3 shrink-0" />
        <span>{compact ? 'Info Checked' : label}</span>
      </span>
    );
  }

  if (status === 'UNDER_REVIEW') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
        <Info className="h-3 w-3 shrink-0" />
        <span>{label}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-100 px-2.5 py-0.5 text-xs font-medium text-stone-600">
      <span>{label}</span>
    </span>
  );
}
