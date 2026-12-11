import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Phone,
  Clock,
  Globe,
  Hash,
  FileCheck2,
  ShieldCheck,
  Building2,
  Hammer,
  Users,
  AlertTriangle,
  Copy,
  Check,
  Droplets,
} from 'lucide-react';
import { BRAND } from '../constants/branding';
import CredentialTrustBar from './CredentialTrustBar';

interface AdminOperationsCardProps {
  compact?: boolean;
}

export default function AdminOperationsCard({ compact = false }: AdminOperationsCardProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [telError, setTelError] = useState(false);

  useEffect(() => {
    if (copiedCode) {
      const t = setTimeout(() => setCopiedCode(null), 1800);
      return () => clearTimeout(t);
    }
  }, [copiedCode]);

  const handleCopy = (val: string) => {
    try {
      navigator.clipboard?.writeText(val);
      setCopiedCode(val);
    } catch {
      setCopiedCode(null);
    }
  };

  return (
    <section
      aria-label="Administrative Operations and Headquarters"
      className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm space-y-6 text-slate-800"
    >
      {/* Top Institutional Heading */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold">
            <span>{BRAND.name} ({BRAND.acronym})</span>
            <span aria-hidden="true">·</span>
            <span>Est. {BRAND.foundedYear}</span>
            <span aria-hidden="true">·</span>
            <span>501(c)(3) Nonprofit</span>
          </div>
          <h2 className="text-xl md:text-2xl font-extrabold font-sans text-slate-900 tracking-tight flex items-center gap-2">
            <Building2 className="h-5 w-5 text-emerald-700 shrink-0" />
            <span>Administrative Operations &amp; Headquarters</span>
          </h2>
          <p className="text-xs text-slate-500">
            {BRAND.taglines.secondChance} · {BRAND.taglines.oneMission}
          </p>
        </div>

        {/* Official Credential & Developer Icons Strip */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 space-y-1.5 max-w-md">
          <CredentialTrustBar tone="light" compact />
          <div className="text-[10px] font-mono text-slate-500">
            CA Entity {BRAND.identifiers.caEntity} · {BRAND.identifiers.caTrust}
          </div>
        </div>
      </div>

      {/* Core Headquarters + Multi-City Grid */}
      <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'lg:grid-cols-3'} gap-6`}>
        {/* Headquarters Address & Hours */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-emerald-700" />
            <span>Compton Administrative Office</span>
          </h3>
          <div className="text-xs text-slate-700 space-y-1.5 leading-relaxed">
            <p className="font-bold text-slate-900">{BRAND.headquarters.address}</p>
            <p className="flex items-start gap-1.5 text-slate-600">
              <Clock className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {BRAND.headquarters.adminHours}
                <br />
                {BRAND.headquarters.fieldHours} · {BRAND.headquarters.supportHours}
              </span>
            </p>
            <p className="flex items-center gap-1.5 text-slate-700 font-medium">
              <Phone className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>
                {BRAND.headquarters.phoneBusiness} (Business) · {BRAND.headquarters.phoneVoice} (Google Voice)
              </span>
            </p>
            {!telError && (
              <p className="text-[11px] text-amber-800 font-medium pt-0.5">
                {BRAND.headquarters.appointmentNotice}
              </p>
            )}
          </div>
        </div>

        {/* Multi-City & Multi-State Reach */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-emerald-700" />
            <span>Multi-City &amp; Multi-State Service Reach</span>
          </h3>
          <div className="text-xs text-slate-700 space-y-2 leading-relaxed">
            <div>
              <span className="font-semibold text-slate-900 block text-[11px]">
                Los Angeles County Multi-City Network:
              </span>
              <p className="text-[11px] text-slate-600">
                {BRAND.serviceReach.laCountyCities.join(' · ')}
              </p>
            </div>
            <div>
              <span className="font-semibold text-slate-900 block text-[11px]">
                Multi-State Online Programs &amp; Training:
              </span>
              <p className="text-[11px] text-slate-600">
                {BRAND.serviceReach.multiStates.join(' · ')}
              </p>
            </div>
            <p className="text-[10px] text-slate-400 italic">
              Historical heritage street offices (Zamora Ave, Hooper Ave, N. Sloan, Van Ness) are archived — not current walk-in sites.
            </p>
          </div>
        </div>

        {/* Visual Brand Emblem */}
        {!compact && (
          <div className="bg-amber-50/50 border border-amber-200/70 rounded-2xl p-4 flex items-center gap-4">
            <div className="relative shrink-0">
              <img
                src="/telescope_figure_warm_brown.png"
                alt={`${BRAND.taglines.secondChance} Emblem`}
                className="h-20 w-20 object-contain rounded-xl border border-amber-200 bg-amber-50"
                onError={() => setTelError(true)}
              />
              <span className="absolute -top-1.5 -right-1.5 bg-slate-900 text-white text-[9px] font-bold px-1 py-0.2 rounded">
                ℠
              </span>
            </div>
            <div className="space-y-1 text-xs">
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-800 font-bold block">
                Protected Service Mark
              </span>
              <p className="font-bold text-slate-900 leading-snug">
                {BRAND.taglines.secondChance}
              </p>
              <p className="text-[11px] text-slate-600 leading-snug">
                {BRAND.taglines.buildingStability}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* LA County Bath Houses, Cities & States Represented */}
      <div className="border-t border-slate-100 pt-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Droplets className="h-4 w-4 text-sky-600 shrink-0" />
              <span>LA County Bath Houses, Cities &amp; States Represented</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Cities: <strong className="text-slate-800">{BRAND.serviceReach.laCountyCities.join(' · ')}</strong> &nbsp;|&nbsp; States: <strong className="text-slate-800">{BRAND.serviceReach.multiStates.join(' · ')}</strong>
            </p>
          </div>
          <a
            href="#gis-properties"
            className="text-xs font-semibold text-sky-700 hover:underline whitespace-nowrap shrink-0"
          >
            Open Interactive GIS Bath House Map
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {BRAND.serviceReach.laCountyBathHouses.map((site) => (
            <div
              key={site.name}
              className="p-3.5 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-1"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-bold text-slate-900">{site.name}</span>
                <span className="text-[10px] font-mono font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                  {site.status}
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-600">{site.location}</div>
              <p className="text-[11px] text-slate-500 leading-snug">{site.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Official Campaign Hashtags, Target Key Codes & Contracts */}
      <div className="border-t border-slate-100 pt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Official Campaign Hashtags & Target Key Codes */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <Hash className="h-3.5 w-3.5 text-emerald-700" />
            <span>Official Campaign Hashtags &amp; Target Key Codes</span>
          </h3>

          <div className="text-xs text-slate-700 leading-relaxed space-y-2">
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">
                Verified Campaign Tags (Youth Programs &amp; Construction Trades)
              </span>
              <p className="font-mono text-[11px] text-emerald-800 font-semibold leading-relaxed">
                {BRAND.campaignCodes.hashtags.map((h) => h.tag).join(' · ')}
              </p>
            </div>

            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                Target Program Key Codes
              </span>
              <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
                {BRAND.campaignCodes.targetKeyCodes.map((item) => (
                  <div
                    key={item.code}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-50/60 text-[11px]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {item.code.includes('CON') ? (
                        <Hammer className="h-3 w-3 text-amber-700 shrink-0" />
                      ) : item.code.includes('YTH') ? (
                        <Users className="h-3 w-3 text-emerald-700 shrink-0" />
                      ) : (
                        <Hash className="h-3 w-3 text-slate-400 shrink-0" />
                      )}
                      <span className="font-mono font-bold text-slate-900 shrink-0">{item.code}</span>
                      <span className="text-slate-600 truncate">{item.label}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.code)}
                      className="text-[10px] text-slate-500 hover:text-emerald-700 font-medium flex items-center gap-1 shrink-0 cursor-pointer"
                      title={`Copy ${item.code}`}
                    >
                      {copiedCode === item.code ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Official Contracts & Compliance Schedule */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <FileCheck2 className="h-3.5 w-3.5 text-emerald-700" />
            <span>Contracts, Procurement &amp; Compliance Schedules</span>
          </h3>

          <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-xl overflow-hidden">
            {BRAND.campaignCodes.contracts.map((contract) => (
              <div key={contract.title} className="px-3.5 py-2.5 bg-slate-50/50 space-y-0.5">
                <div className="text-xs font-bold text-slate-900">{contract.title}</div>
                <div className="text-[11px] text-slate-600 leading-snug">{contract.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Non-Affiliation & Anti-Fraud Disclosure */}
      <div className="border-t border-slate-100 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-slate-600">
        <div className="flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{BRAND.antiFraudNotice}</span>
        </div>
        <div className="flex items-center gap-3 shrink-0 font-semibold text-emerald-700">
          <a href="#privacy" className="hover:underline">Privacy Policy</a>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <a href="#terms" className="hover:underline">Terms &amp; Conditions</a>
        </div>
      </div>
    </section>
  );
}
