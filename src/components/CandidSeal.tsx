import React, { useState } from 'react';
import {
  Award,
  ShieldCheck,
  Check,
  ExternalLink,
  X,
  Megaphone,
  Send,
  Laptop,
  CreditCard,
  Copy,
  AlertTriangle,
} from 'lucide-react';
import { BRAND } from '../constants/branding';

interface CandidSealProps {
  className?: string;
  variant?: 'compact' | 'badge' | 'full';
}

interface BenefitIconProps {
  src: string;
  alt: string;
  fallback: React.ReactNode;
}

function CandidBenefitIcon({ src, alt, fallback }: BenefitIconProps) {
  const [failed, setFailed] = useState(false);
  if (failed) return <>{fallback}</>;
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-6 w-6 object-contain shrink-0"
    />
  );
}

export default function CandidSeal({ className = '', variant = 'badge' }: CandidSealProps) {
  const [showModal, setShowModal] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const sealDetails = {
    organization: `${BRAND.name} (${BRAND.acronym})`,
    sealLevel: '2026 Platinum Transparency',
    year: '2026',
    status: 'Active & Verified',
    candidUrl: 'https://www.guidestar.org/profile/68-0639086',
    shareUrl: 'https://apwth.org',
    outreachSample: `${BRAND.name} (${BRAND.acronym}) has earned the 2026 Candid Platinum Seal of Transparency! Est. 2006 · Serving Los Angeles County multi-cities & CA, OH, FL, AZ, MS · EIN ${BRAND.identifiers.ein} · NPI# ${BRAND.identifiers.npi}. Learn more at https://apwth.org`,
  };

  const handleCopy = (key: string, text: string) => {
    try {
      navigator.clipboard?.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setCopiedKey(null);
    }
  };

  const renderSealSVG = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      className="w-full h-full drop-shadow-sm select-none"
    >
      <defs>
        <linearGradient id="platinumGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e2e8f0" />
          <stop offset="35%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <filter id="sealShadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#0f172a" floodOpacity="0.12" />
        </filter>
        <linearGradient id="innerRingGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="50%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>

      <g filter="url(#sealShadow)">
        <circle cx="100" cy="100" r="92" fill="url(#platinumGrad)" stroke="#cbd5e1" strokeWidth="2" />
        <circle cx="100" cy="100" r="84" fill="none" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />
        <circle cx="100" cy="100" r="76" fill="#0f172a" />
        <circle cx="100" cy="100" r="71" fill="none" stroke="url(#innerRingGrad)" strokeWidth="1.5" />
      </g>

      <path id="textPathTop" d="M 36,100 A 64,64 0 0,1 164,100" fill="none" />
      <path id="textPathBottom" d="M 164,100 A 64,64 0 0,1 36,100" fill="none" />

      <text fontFamily="Inter, system-ui, sans-serif" fontSize="10.5" fontWeight="900" fill="#f8fafc" letterSpacing="1.2">
        <textPath href="#textPathTop" startOffset="50%" textAnchor="middle">
          PLATINUM TRANSPARENCY
        </textPath>
      </text>

      <text fontFamily="Inter, system-ui, sans-serif" fontSize="11.5" fontWeight="900" fill="#e2e8f0" letterSpacing="1.8">
        <textPath href="#textPathBottom" startOffset="50%" textAnchor="middle">
          2026 • CANDID
        </textPath>
      </text>

      <g transform="translate(100, 100)">
        <path
          d="M 0,-24 L 6,-8 L 22,-8 L 9,4 L 14,20 L 0,10 L -14,20 L -9,4 L -22,-8 L -6,-8 Z"
          fill="url(#platinumGrad)"
          stroke="#ffffff"
          strokeWidth="1"
        />
        <circle cx="0" cy="0" r="3" fill="#0f172a" />
        <text
          y="28"
          fontFamily="Inter, system-ui, sans-serif"
          fontSize="10"
          fontWeight="800"
          fill="#38bdf8"
          textAnchor="middle"
          letterSpacing="2"
        >
          VERIFIED
        </text>
      </g>
    </svg>
  );

  const renderModal = () => (
    <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 z-[60] animate-fade-in">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative font-sans text-slate-800 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-sky-600" />
            <h3 className="font-extrabold text-slate-800 text-sm tracking-tight uppercase">
              Candid 2026 Platinum Seal Certificate
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowModal(false)}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-5 bg-slate-50 border border-slate-200/70 rounded-2xl p-4">
          <div className="w-20 h-20 shrink-0">{renderSealSVG()}</div>
          <div className="space-y-1 text-xs min-w-0">
            <div className="font-extrabold text-slate-900">{sealDetails.organization}</div>
            <div className="text-[11px] text-slate-600">
              Founder &amp; Executive Director: <strong>{BRAND.founder}</strong>
            </div>
            <div className="text-[10px] font-mono text-slate-500">
              EIN {BRAND.identifiers.ein} · NPI# {BRAND.identifiers.npi} · {BRAND.identifiers.dnb}
            </div>
            <div className="text-emerald-700 font-bold flex items-center gap-1 text-[11px] pt-0.5">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{sealDetails.sealLevel} · Verified Active</span>
            </div>
          </div>
        </div>

        {/* Candid 2026 Platinum Seal Benefits Toolkit */}
        <div className="space-y-2.5">
          <h4 className="font-bold text-slate-700 text-[11px] uppercase tracking-wider">
            Candid Platinum Seal Benefits &amp; Outreach Toolkit
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-2.5">
              <CandidBenefitIcon
                src="https://cdn.candid.org/images/nonprofit-profiles/benefits/applePay.svg"
                alt="Apple Pay Donations"
                fallback={<CreditCard className="h-5 w-5 text-slate-700 shrink-0" />}
              />
              <div>
                <div className="font-bold text-slate-800 text-[11px]">Donations with Apple Pay</div>
                <p className="text-[10px] text-slate-500 leading-snug">
                  Eligible nonprofit status for Apple Pay &amp; Google/Apple Developer ecosystem.
                </p>
              </div>
            </div>

            <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-2.5">
              <CandidBenefitIcon
                src="https://cdn.candid.org/images/nonprofit-profiles/benefits/plane.svg"
                alt="Sharable Profile Link"
                fallback={<Send className="h-5 w-5 text-sky-600 shrink-0" />}
              />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-slate-800 text-[11px]">Sharable Full Profile Link</div>
                <p className="text-[10px] text-slate-500 leading-snug">
                  Public access with no login required.
                </p>
                <button
                  type="button"
                  onClick={() => handleCopy('profile', sealDetails.candidUrl)}
                  className="mt-1 text-[10px] font-bold text-sky-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'profile' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedKey === 'profile' ? 'Profile URL Copied' : 'Copy Candid Profile Link'}</span>
                </button>
              </div>
            </div>

            <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-2.5">
              <CandidBenefitIcon
                src="https://cdn.candid.org/images/nonprofit-profiles/benefits/megaphone.svg"
                alt="Outreach Toolkit"
                fallback={<Megaphone className="h-5 w-5 text-emerald-600 shrink-0" />}
              />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-slate-800 text-[11px]">Outreach Toolkit</div>
                <p className="text-[10px] text-slate-500 leading-snug">
                  Verified 2026 Platinum copy for newsletters &amp; socials.
                </p>
                <button
                  type="button"
                  onClick={() => handleCopy('outreach', sealDetails.outreachSample)}
                  className="mt-1 text-[10px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedKey === 'outreach' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedKey === 'outreach' ? 'Outreach Copy Copied' : 'Copy Outreach Blurb'}</span>
                </button>
              </div>
            </div>

            <div className="p-3 bg-white border border-slate-200 rounded-xl flex items-start gap-2.5">
              <CandidBenefitIcon
                src="https://cdn.candid.org/images/nonprofit-profiles/benefits/laptop.svg"
                alt="Dynamic Seal Web Widget"
                fallback={<Laptop className="h-5 w-5 text-indigo-600 shrink-0" />}
              />
              <div>
                <div className="font-bold text-slate-800 text-[11px]">Dynamic Seal Web Widget</div>
                <p className="text-[10px] text-slate-500 leading-snug">
                  Live transparency badge linked directly to Candid verification.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-start gap-2 text-[11px] text-amber-950">
          <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{BRAND.antiFraudNotice}</span>
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <a
            href={sealDetails.candidUrl}
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 text-xs font-bold text-sky-700 hover:text-sky-800 hover:bg-sky-50 rounded-lg flex items-center gap-1.5 transition-all"
          >
            <span>View Candid Profile</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            onClick={() => setShowModal(false)}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors"
          >
            Close Certificate
          </button>
        </div>
      </div>
    </div>
  );

  if (variant === 'compact') {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className={`flex items-center gap-2 bg-slate-900 border border-slate-800 text-slate-100 rounded-lg px-2.5 py-1.5 cursor-pointer hover:bg-slate-800 transition-all shadow-xs text-left ${className}`}
          title={`Candid 2026 Platinum Seal of Transparency · ${BRAND.name}`}
        >
          <div className="w-6 h-6 shrink-0">{renderSealSVG()}</div>
          <div className="flex flex-col font-sans">
            <span className="text-[8px] uppercase tracking-wider text-slate-400 font-extrabold leading-tight">
              Candid Seal
            </span>
            <span className="text-[10px] font-bold text-sky-400 leading-tight">Platinum 2026</span>
          </div>
        </button>
        {showModal && renderModal()}
      </>
    );
  }

  if (variant === 'full') {
    return (
      <>
        <div className={`bg-slate-950 border border-slate-800/80 rounded-2xl p-5 space-y-4 ${className}`}>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 shrink-0">{renderSealSVG()}</div>
            <div className="space-y-1 font-sans min-w-0">
              <div className="text-[10px] uppercase font-bold tracking-widest text-sky-400 font-mono">
                2026 Platinum Seal of Transparency · Candid
              </div>
              <h4 className="text-xs font-bold text-slate-100 tracking-tight">
                {BRAND.name} ({BRAND.acronym}) · EIN {BRAND.identifiers.ein}
              </h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Verified nonprofit transparency, Apple Pay donation eligibility, outreach toolkit, and multi-city/multi-state reporting since {BRAND.foundedYear}.
              </p>
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="text-[11px] font-bold text-sky-400 hover:text-sky-300 transition-colors inline-flex items-center gap-1 cursor-pointer"
              >
                <span>Open Candid Toolkit &amp; Credentials</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-slate-800 text-[10px] text-slate-300">
            <div className="flex items-center gap-1.5">
              <CandidBenefitIcon
                src="https://cdn.candid.org/images/nonprofit-profiles/benefits/applePay.svg"
                alt="Apple Pay"
                fallback={<CreditCard className="h-3.5 w-3.5 text-sky-400 shrink-0" />}
              />
              <span>Apple Pay Eligible</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CandidBenefitIcon
                src="https://cdn.candid.org/images/nonprofit-profiles/benefits/plane.svg"
                alt="Share Profile"
                fallback={<Send className="h-3.5 w-3.5 text-sky-400 shrink-0" />}
              />
              <span>Sharable Profile</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CandidBenefitIcon
                src="https://cdn.candid.org/images/nonprofit-profiles/benefits/megaphone.svg"
                alt="Outreach Toolkit"
                fallback={<Megaphone className="h-3.5 w-3.5 text-emerald-400 shrink-0" />}
              />
              <span>Outreach Toolkit</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CandidBenefitIcon
                src="https://cdn.candid.org/images/nonprofit-profiles/benefits/laptop.svg"
                alt="Web Widget"
                fallback={<Laptop className="h-3.5 w-3.5 text-indigo-400 shrink-0" />}
              />
              <span>Dynamic Web Widget</span>
            </div>
          </div>
        </div>
        {showModal && renderModal()}
      </>
    );
  }

  // Default badge variant
  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className={`group relative bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-3 shadow-sm hover:shadow-md transition-all duration-300 flex items-center gap-3 cursor-pointer text-left max-w-[230px] ${className}`}
      >
        <div className="w-11 h-11 shrink-0 group-hover:scale-105 transition-transform duration-300">
          {renderSealSVG()}
        </div>
        <div className="font-sans flex flex-col justify-center min-w-0">
          <span className="text-[8px] uppercase tracking-wider text-slate-400 font-extrabold leading-none">
            EIN {BRAND.identifiers.ein}
          </span>
          <span className="text-[11px] font-bold text-slate-800 tracking-tight truncate mt-1">
            Candid Platinum
          </span>
          <span className="text-[9px] font-semibold text-sky-700 mt-0.5">
            2026 Verified · Outreach Toolkit
          </span>
        </div>
      </button>
      {showModal && renderModal()}
    </>
  );
}
