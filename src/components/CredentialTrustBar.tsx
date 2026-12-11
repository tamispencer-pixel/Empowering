import React from 'react';
import { BRAND } from '../constants/branding';

interface IconProps {
  className?: string;
}

/** Official Apple Developer icon (rounded Apple Developer blue emblem + Apple mark) */
export function AppleDeveloperIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-label="Apple Developer" role="img">
      <defs>
        <linearGradient id="appleDevGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1E90FF" />
          <stop offset="100%" stopColor="#0066CC" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="5" fill="url(#appleDevGrad)" />
      <path
        d="M14.75 7.45c.54-.66.91-1.57.81-2.48-.78.03-1.73.52-2.29 1.18-.5.58-.94 1.51-.82 2.4.87.07 1.76-.44 2.3-1.1ZM16.92 12.63c-.02-1.92 1.57-2.85 1.64-2.89-.89-1.31-2.28-1.49-2.77-1.51-1.16-.12-2.29.69-2.89.69-.6 0-1.51-.68-2.49-.66-1.27.02-2.45.74-3.11 1.88-1.34 2.32-.34 5.75.95 7.63.64.92 1.39 1.95 2.38 1.91.96-.04 1.32-.62 2.48-.62 1.16 0 1.49.62 2.49.6 1.03-.02 1.68-.93 2.3-1.86.74-1.07 1.04-2.12 1.05-2.17-.02-.01-2.01-.77-2.03-3.1Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

/** Official Google Developers 4-color angle bracket icon */
export function GoogleDeveloperIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-label="Google Developer" role="img">
      {/* Left top blue stroke */}
      <path d="M9.2 6.2 3.2 12l2.1 2.1 6-5.8a1.5 1.5 0 0 0-2.1-2.1Z" fill="#4285F4" />
      {/* Left bottom red stroke */}
      <path d="m3.2 12 6 5.8a1.5 1.5 0 0 0 2.1-2.1l-6-5.8L3.2 12Z" fill="#EA4335" />
      {/* Right top yellow stroke */}
      <path d="m14.8 6.2 6 5.8-2.1 2.1-6-5.8a1.5 1.5 0 0 1 2.1-2.1Z" fill="#FBBC05" />
      {/* Right bottom green stroke */}
      <path d="m20.8 12-6 5.8a1.5 1.5 0 0 1-2.1-2.1l6-5.8L20.8 12Z" fill="#34A853" />
    </svg>
  );
}

/** Official NPI (CMS / NPPES National Provider Identifier) Healthcare Shield Icon */
export function NpiIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-label="NPI National Provider Identifier" role="img">
      <path
        d="M12 2 3.5 5.3v6.2c0 5.3 3.6 9.8 8.5 11.1 4.9-1.3 8.5-5.8 8.5-11.1V5.3L12 2Z"
        fill="#005EA2"
      />
      <path
        d="M12 3.7 5.2 6.3v5.1c0 4.3 2.9 8 6.8 9.2 3.9-1.2 6.8-4.9 6.8-9.2V6.3L12 3.7Z"
        fill="#046B99"
      />
      {/* Medical Cross */}
      <rect x="10.7" y="7" width="2.6" height="9" rx="0.6" fill="#FFFFFF" />
      <rect x="7.5" y="10.2" width="9" height="2.6" rx="0.6" fill="#FFFFFF" />
    </svg>
  );
}

/** Official Dun & Bradstreet (D&B / D-U-N-S) Emblem */
export function DunsIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-label="Dun & Bradstreet D-U-N-S" role="img">
      <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#003B49" />
      <rect x="1.5" y="18.2" width="21" height="4.3" rx="1.5" fill="#00A3E0" />
      <text
        x="12"
        y="14"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="8.2"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
        letterSpacing="-0.4"
      >
        D&amp;B
      </text>
    </svg>
  );
}

/** Official SAM.gov U.S. GSA Federal Registration Shield & Star Icon */
export function SamGovIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-label="SAM.gov Official U.S. Government System" role="img">
      <circle cx="12" cy="12" r="10.5" fill="#112E51" stroke="#0071BC" strokeWidth="1.2" />
      <path
        d="M12 4.5 14 9.5l5.3.4-4 3.5 1.3 5.2L12 15.8l-4.6 2.8 1.3-5.2-4-3.5 5.3-.4L12 4.5Z"
        fill="#FDB81E"
      />
      <circle cx="12" cy="12" r="2.2" fill="#112E51" />
    </svg>
  );
}

/** Official Candid 2026 Platinum Seal of Transparency Mini Emblem */
export function CandidSealIcon({ className = 'h-4 w-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-label="Candid 2026 Platinum Seal of Transparency" role="img">
      <circle cx="12" cy="12" r="10.5" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
      <circle cx="12" cy="12" r="7.8" fill="#0F172A" />
      <path
        d="M12 6.8 13.4 10l3.4.3-2.6 2.2.8 3.3L12 14l-3 1.8.8-3.3-2.6-2.2 3.4-.3L12 6.8Z"
        fill="#38BDF8"
      />
    </svg>
  );
}

interface CredentialTrustBarProps {
  tone?: 'light' | 'dark';
  compact?: boolean;
  className?: string;
}

export default function CredentialTrustBar({
  tone = 'light',
  compact = false,
  className = '',
}: CredentialTrustBarProps) {
  const isDark = tone === 'dark';
  const textColor = isDark ? 'text-slate-200' : 'text-slate-700';
  const mutedColor = isDark ? 'text-slate-400' : 'text-slate-500';
  const sepColor = isDark ? 'text-slate-600' : 'text-slate-300';

  const items = [
    {
      id: 'npi',
      icon: <NpiIcon className={compact ? 'h-4 w-4 shrink-0' : 'h-4 w-4 shrink-0'} />,
      label: `NPI# ${BRAND.identifiers.npi}`,
      title: `National Provider Identifier #${BRAND.identifiers.npi}`,
    },
    {
      id: 'duns',
      icon: <DunsIcon className={compact ? 'h-4 w-4 shrink-0' : 'h-4 w-4 shrink-0'} />,
      label: BRAND.identifiers.dnb,
      title: 'Dun & Bradstreet (D-U-N-S®) Registered Nonprofit',
    },
    {
      id: 'sam',
      icon: <SamGovIcon className={compact ? 'h-4 w-4 shrink-0' : 'h-4 w-4 shrink-0'} />,
      label: BRAND.identifiers.samGov,
      title: 'SAM.gov Active Federal Registration',
    },
    {
      id: 'candid',
      icon: <CandidSealIcon className={compact ? 'h-4 w-4 shrink-0' : 'h-4 w-4 shrink-0'} />,
      label: BRAND.identifiers.candidSeal,
      title: 'Candid 2026 Platinum Seal of Transparency',
    },
    {
      id: 'apple',
      icon: <AppleDeveloperIcon className={compact ? 'h-4 w-4 shrink-0' : 'h-4 w-4 shrink-0'} />,
      label: 'Apple Developer',
      title: 'Apple Developer Approved Organization',
    },
    {
      id: 'google',
      icon: <GoogleDeveloperIcon className={compact ? 'h-4 w-4 shrink-0' : 'h-4 w-4 shrink-0'} />,
      label: 'Google Developer',
      title: 'Google Developer Approved Organization',
    },
  ];

  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 ${compact ? 'text-[11px]' : 'text-xs'} ${textColor} ${className}`}
      aria-label="Verified Developer and Government Credentials"
    >
      {items.map((item, idx) => (
        <React.Fragment key={item.id}>
          <span
            className="inline-flex items-center gap-1.5 font-medium whitespace-nowrap"
            title={item.title}
          >
            {item.icon}
            <span className={item.id === 'npi' || item.id === 'sam' ? 'font-mono tabular-nums' : ''}>
              {item.label}
            </span>
          </span>
          {idx < items.length - 1 && (
            <span aria-hidden="true" className={sepColor}>
              ·
            </span>
          )}
        </React.Fragment>
      ))}
      <span aria-hidden="true" className={sepColor}>
        ·
      </span>
      <span className={`font-mono tabular-nums whitespace-nowrap ${mutedColor}`}>
        EIN {BRAND.identifiers.ein}
      </span>
    </div>
  );
}
