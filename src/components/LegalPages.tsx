import React from 'react';
import { ShieldCheck, Lock, FileText, Scale, AlertTriangle, ArrowLeft, Globe, Building2 } from 'lucide-react';
import { BRAND } from '../constants/branding';
import APWTHLogo from './APWTHLogo';

interface LegalPagesProps {
  mode: 'privacy' | 'terms';
}

export default function LegalPages({ mode }: LegalPagesProps) {
  const isPrivacy = mode === 'privacy';

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-12">
      {/* Header & Switcher */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3">
            <APWTHLogo className="h-12 w-12" showText={false} />
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-700 font-bold block">
                {BRAND.name} ({BRAND.acronym}) · Est. {BRAND.foundedYear}
              </span>
              <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
                {isPrivacy ? 'Privacy Policy & Data Protection' : 'Terms & Conditions & Trademark Notice'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
            <a
              href="#privacy"
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                isPrivacy
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Privacy Policy
            </a>
            <a
              href="#terms"
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                !isPrivacy
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Terms &amp; Conditions
            </a>
          </div>
        </div>

        {/* Compact Institutional Credentials & Anti-Fraud Notice */}
        <div className="space-y-3 text-xs text-slate-600">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-slate-700">
            <span className="font-bold text-slate-900">Founder &amp; Executive Director: {BRAND.founder}</span>
            <span aria-hidden="true">·</span>
            <span>NPI# {BRAND.identifiers.npi}</span>
            <span aria-hidden="true">·</span>
            <span>EIN {BRAND.identifiers.ein}</span>
            <span aria-hidden="true">·</span>
            <span>{BRAND.identifiers.dnb}</span>
            <span aria-hidden="true">·</span>
            <span>UEI {BRAND.identifiers.uei}</span>
            <span aria-hidden="true">·</span>
            <span>CAGE {BRAND.identifiers.cage}</span>
            <span aria-hidden="true">·</span>
            <span>{BRAND.identifiers.developerStatus}</span>
          </div>

          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-amber-950">
            <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-xs leading-relaxed">
              <strong>Non-Affiliation &amp; Fraud Warning:</strong> {BRAND.antiFraudNotice} Always verify communications through{' '}
              <a href={BRAND.headquarters.website} target="_blank" rel="noreferrer" className="underline font-bold">
                apwth.org
              </a>{' '}
              or {BRAND.headquarters.phoneBusiness}.
            </p>
          </div>
        </div>
      </div>

      {/* Document Body */}
      {isPrivacy ? (
        <article className="bg-white border border-slate-200 rounded-3xl p-6 md:p-10 shadow-sm space-y-6 text-sm text-slate-700 leading-relaxed max-w-none">
          <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-4 font-mono">
            <span>Effective: 2006 – {new Date().getFullYear()} (Updated 2026)</span>
            <span>HIPAA · CJIS · California Privacy Protected</span>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Lock className="h-4 w-4 text-emerald-700" />
              <span>1. Our Commitment to Confidentiality &amp; Resident Safety</span>
            </h2>
            <p className="max-w-prose">
              {BRAND.name} ({BRAND.acronym}), founded in {BRAND.foundedYear} by Executive Director {BRAND.founder}, respects the dignity, safety, and legal privacy of every participant, tenant, family, volunteer, and donor. Confidential residential locations are strictly withheld from public directories to protect resident privacy and safety.
            </p>
          </section>

          <hr className="border-slate-100" />

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              <span>2. Information Collected &amp; Program Compliance (NPI# {BRAND.identifiers.npi})</span>
            </h2>
            <p className="max-w-prose">
              Information submitted through our centralized intake, Prop 36 / Anger Management / Domestic Violence / Parenting enrollment portals, Emergency Readiness Registry, Workforce Vetting, or Prayer Request forms is used solely for delivering court-approved programs, care coordination, transitional housing placement, and volunteer administration.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600 max-w-prose">
              <li>Protected health, behavioral, and court compliance records adhere to HIPAA, CJIS, and California statutes under NPI# {BRAND.identifiers.npi}.</li>
              <li>We never sell, rent, or trade personal data or donor lists to third parties.</li>
              <li>Administrative records are guarded by Zero-Trust Firebase role-based rules and browser print/clipboard safeguards.</li>
            </ul>
          </section>

          <hr className="border-slate-100" />

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Globe className="h-4 w-4 text-emerald-700" />
              <span>3. Google Workspace, Apple &amp; Google Developer Standards</span>
            </h2>
            <p className="max-w-prose">
              Our platform adheres to {BRAND.identifiers.developerStatus} security standards. Authorized Google Workspace connections (Drive, Calendar, Gmail, Contacts, Sheets, Docs, Forms, Slides, Tasks, Meet, Classroom, and Chat) operate strictly via encrypted client-side OAuth tokens authorized by the Executive Director and are never shared publicly.
            </p>
          </section>

          <hr className="border-slate-100" />

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-emerald-700" />
              <span>4. Multi-City &amp; Multi-State Privacy Contact</span>
            </h2>
            <p className="max-w-prose">
              Questions or privacy requests across Los Angeles County ({BRAND.serviceReach.laCountyCities.slice(0, 6).join(', ')}, and partner cities) or our multi-state online regions ({BRAND.serviceReach.multiStates.join(', ')}) may be directed to {BRAND.founder} at {BRAND.headquarters.address}, or {BRAND.headquarters.phoneBusiness}.
            </p>
          </section>
        </article>
      ) : (
        <article className="bg-white border border-slate-200 rounded-3xl p-6 md:p-10 shadow-sm space-y-6 text-sm text-slate-700 leading-relaxed max-w-none">
          <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-4 font-mono">
            <span>Copyright &amp; Trademark Notice · {BRAND.anniversaryRange}</span>
            <span>501(c)(3) California Nonprofit Corporation</span>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Scale className="h-4 w-4 text-emerald-700" />
              <span>1. Intellectual Property, Trademarks &amp; Service Marks</span>
            </h2>
            <p className="max-w-prose">
              All brand names, wordmarks, designs, slogans, curriculum materials, and service marks associated with {BRAND.name}, {BRAND.acronym}, and Founder/Executive Director {BRAND.founder} have been in continuous commercial and charitable use since {BRAND.foundedYear} and are protected intellectual property:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-slate-600 max-w-prose">
              <li><strong>Wordmarks:</strong> {BRAND.name} · {BRAND.acronym} · {BRAND.founder}</li>
              <li><strong>Protected Logos &amp; Emblems:</strong> Hands-and-Heart Logo™ · Telescope Emblem℠</li>
              <li><strong>Protected Taglines:</strong> {BRAND.taglines.secondChance} · {BRAND.taglines.oneMission} · {BRAND.taglines.buildingStability}</li>
              <li>Unauthorized reproduction, imitation, misrepresentation, or unauthorized use of these marks is strictly prohibited.</li>
            </ul>
          </section>

          <hr className="border-slate-100" />

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>2. Non-Affiliation &amp; Anti-Imposter Notice</span>
            </h2>
            <p className="max-w-prose">
              {BRAND.antiFraudNotice} Official programs, contracts, and solicitations are conducted solely under Federal EIN {BRAND.identifiers.ein}, NPI# {BRAND.identifiers.npi}, CA Entity {BRAND.identifiers.caEntity}, CA Charitable Trust {BRAND.identifiers.caTrust}, UEI {BRAND.identifiers.uei}, CAGE {BRAND.identifiers.cage}, and {BRAND.identifiers.dnb}.
            </p>
          </section>

          <hr className="border-slate-100" />

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileText className="h-4 w-4 text-emerald-700" />
              <span>3. Program Services, Appointments &amp; Multi-City Jurisdiction</span>
            </h2>
            <p className="max-w-prose">
              All facility consultations and intakes operate strictly by appointment. Online courses, court diversion classes, housing guidance, workforce OJT/construction trades coordination, and youth programs serve Los Angeles County multi-city corridors and online participants across {BRAND.serviceReach.multiStates.join(', ')}. Services are governed by California law.
            </p>
          </section>
        </article>
      )}

      <div className="flex justify-center">
        <a
          href="#"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to {BRAND.name} Home</span>
        </a>
      </div>
    </div>
  );
}
