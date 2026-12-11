import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  CheckSquare,
  Square,
  Globe,
  Cloud,
  UserCheck,
  Lock,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { BRAND, SYSTEM_DIAGNOSTIC } from '../constants/branding';

interface SystemsDiagnosticPanelProps {
  compact?: boolean;
  onOpenFullDiagnostic?: () => void;
}

const STORAGE_KEY = 'apwth_systems_diagnostic_checks_v1';

export default function SystemsDiagnosticPanel({
  compact = false,
  onOpenFullDiagnostic,
}: SystemsDiagnosticPanelProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'dns' | 'external'>('all');
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedSteps));
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedSteps]);

  const toggleStep = (key: string) => {
    setCheckedSteps((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const resetChecklist = () => {
    setCheckedSteps({});
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const totalChecklistItems = SYSTEM_DIAGNOSTIC.externalChecks.reduce(
    (sum, item) => sum + item.steps.length,
    0
  );
  const completedCount = Object.values(checkedSteps).filter(Boolean).length;

  if (compact) {
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>Account Isolation &amp; {SYSTEM_DIAGNOSTIC.domain} Infrastructure Baseline</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Authorized Owner Account: <span className="font-mono text-slate-800 font-semibold">{SYSTEM_DIAGNOSTIC.primaryAdminEmail}</span> · Cloud Project <span className="font-mono tabular-nums">{SYSTEM_DIAGNOSTIC.cloudProjectNumber}</span>
            </p>
          </div>
          {onOpenFullDiagnostic && (
            <button
              type="button"
              onClick={onOpenFullDiagnostic}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              Open Full Systems Diagnostic
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-slate-500">Account Separation Policy</div>
            <p className="text-slate-800 font-medium">
              Keep <span className="font-mono">{SYSTEM_DIAGNOSTIC.primaryAdminEmail}</span> strictly isolated from personal Gmail, legacy Caltrans, iCloud, OneDrive, and third-party vendor logins.
            </p>
          </div>
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-slate-500">Verified Public DNS ({SYSTEM_DIAGNOSTIC.domain})</div>
            <p className="text-slate-700">
              GoDaddy authoritative DNS · Proofpoint Essentials (<span className="font-mono">ppe-hosted.com</span>) + Google Workspace MX · Single SPF record active · DMARC <span className="font-mono">p=none</span>.
            </p>
          </div>
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-slate-500">External Admin Checks</div>
            <p className="text-slate-700">
              <span className="font-mono tabular-nums font-semibold text-emerald-700">{completedCount}/{totalChecklistItems}</span> external console checks reviewed (GCP IAM, Google Admin AI Studio, DKIM selectors, HubSpot sync).
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="bg-slate-900 text-white border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs text-emerald-400 font-medium">
              {BRAND.name} ({BRAND.acronym}) · Read-Only Infrastructure &amp; Account Governance
            </div>
            <h2 className="text-xl font-bold tracking-tight text-white">
              Systems, Email Authentication &amp; Cloud Access Diagnostic
            </h2>
            <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
              Separates verified public DNS records for <span className="font-mono text-white">{SYSTEM_DIAGNOSTIC.domain}</span> from authenticated console checks requiring sign-in under <span className="font-mono text-emerald-300">{SYSTEM_DIAGNOSTIC.primaryAdminEmail}</span>. No external DNS, IAM, or email records are modified automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-slate-800 rounded-lg border border-slate-700">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filterMode === 'all' ? 'bg-white text-slate-900' : 'text-slate-300 hover:text-white'
                }`}
              >
                All Findings
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('dns')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filterMode === 'dns' ? 'bg-white text-slate-900' : 'text-slate-300 hover:text-white'
                }`}
              >
                Public DNS
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('external')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filterMode === 'external' ? 'bg-white text-slate-900' : 'text-slate-300 hover:text-white'
                }`}
              >
                Admin Checklist ({completedCount}/{totalChecklistItems})
              </button>
            </div>
          </div>
        </div>

        {/* Key Facts Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-800 text-xs">
          <div>
            <span className="text-slate-400 block">Primary Authorized Account</span>
            <span className="font-mono font-semibold text-emerald-300">{SYSTEM_DIAGNOSTIC.primaryAdminEmail}</span>
          </div>
          <div>
            <span className="text-slate-400 block">Google Cloud Project</span>
            <span className="font-mono tabular-nums font-semibold text-white">
              {SYSTEM_DIAGNOSTIC.cloudProjectNumber} ({SYSTEM_DIAGNOSTIC.cloudRegion})
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Registrar &amp; Authoritative DNS</span>
            <span className="font-semibold text-white">GoDaddy · Transfer-Locked</span>
          </div>
          <div>
            <span className="text-slate-400 block">Active Mail Path Observed</span>
            <span className="font-semibold text-white">Proofpoint + Google Workspace</span>
          </div>
        </div>
      </div>

      {/* Account Separation Guardrails */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>Account Separation &amp; Sign-In Allowlist Policy</span>
            </h3>
            <p className="text-xs text-slate-500">
              Enforced across {BRAND.acronym} Admin Portal, Google Workspace Hub, and HubSpot CRM connection prompts to prevent repeated AI Studio permission denied errors.
            </p>
          </div>
          <span className="text-xs font-mono text-emerald-700 font-semibold whitespace-nowrap">
            Enforced in App Auth
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-lg space-y-1.5">
            <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-emerald-700" />
              <span>Permitted Organizational Login</span>
            </div>
            <div className="font-mono text-sm font-bold text-slate-900">
              {SYSTEM_DIAGNOSTIC.primaryAdminEmail}
            </div>
            <p className="text-xs text-emerald-800 leading-relaxed">
              Sole approved Administrator &amp; Google Workspace login for APWTH™ administrative dashboards, Firestore rules, and Cloud Project {SYSTEM_DIAGNOSTIC.cloudProjectNumber}.
            </p>
          </div>

          {SYSTEM_DIAGNOSTIC.accountPolicy.keepSeparate.map((item) => (
            <div
              key={item.label}
              className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5"
            >
              <div className="text-xs font-bold text-slate-900">
                Keep Separate: {item.label}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Public DNS Findings Table */}
      {(filterMode === 'all' || filterMode === 'dns') && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Globe className="h-4 w-4 text-slate-700 shrink-0" />
                <span>Verified Public DNS &amp; Email Authentication ({SYSTEM_DIAGNOSTIC.domain})</span>
              </h3>
              <p className="text-xs text-slate-500">
                Observed from public DNS delegation without modifying live GoDaddy zone records.
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              5 Zones Inspected
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="px-5 py-3 whitespace-nowrap">Area</th>
                  <th className="px-5 py-3 whitespace-nowrap">Diagnostic State</th>
                  <th className="px-5 py-3">Live Public Result</th>
                  <th className="px-5 py-3">Operational Meaning &amp; Required Guardrail</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SYSTEM_DIAGNOSTIC.publicDnsFindings.map((row) => (
                  <tr key={row.area} className="hover:bg-slate-50/70 align-top">
                    <td className="px-5 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                      {row.area}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          row.status === 'Verified Public DNS'
                            ? 'text-emerald-700'
                            : row.status === 'Attention Needed'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-800 max-w-xs break-words">
                      {row.liveResult}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 space-y-1 leading-relaxed">
                      <p className="text-slate-800">{row.meaning}</p>
                      <p className="text-slate-500">{row.guardrail}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* External Console Verification Checklist */}
      {(filterMode === 'all' || filterMode === 'external') && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Cloud className="h-4 w-4 text-emerald-700 shrink-0" />
                <span>Authenticated External Console Verification Checklist</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                These checks live inside Google Cloud, Google Admin, Proofpoint/GoDaddy, M365 Defender, and HubSpot. Mark each item as you verify it under <span className="font-mono text-slate-700">{SYSTEM_DIAGNOSTIC.primaryAdminEmail}</span>.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
                {completedCount} of {totalChecklistItems} verified
              </span>
              {completedCount > 0 && (
                <button
                  type="button"
                  onClick={resetChecklist}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {SYSTEM_DIAGNOSTIC.externalChecks.map((group) => (
              <div
                key={group.id}
                className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/40"
              >
                <div className="space-y-1 border-b border-slate-200/80 pb-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900">{group.system}</h4>
                    <span className="text-[11px] text-amber-700 font-semibold whitespace-nowrap">
                      Admin Action
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">{group.scope}</div>
                  <p className="text-xs text-slate-700 pt-1 leading-relaxed">{group.causeSummary}</p>
                </div>

                <ul className="space-y-2">
                  {group.steps.map((step, idx) => {
                    const key = `${group.id}-${idx}`;
                    const checked = Boolean(checkedSteps[key]);
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          onClick={() => toggleStep(key)}
                          className={`w-full text-left flex items-start gap-2.5 p-2 rounded-lg text-xs transition-colors cursor-pointer ${
                            checked
                              ? 'bg-emerald-50 text-emerald-900'
                              : 'bg-white hover:bg-slate-100/80 text-slate-700 border border-slate-200/80'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Square className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <span className={checked ? 'line-through text-emerald-800/80' : ''}>
                            {step}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          {/* Direct Read-Only Console Quick Links */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>
                Always confirm you are signed into <span className="font-mono font-semibold text-slate-900">{SYSTEM_DIAGNOSTIC.primaryAdminEmail}</span> before changing IAM, DNS, or HubSpot inbox connections.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={`https://console.cloud.google.com/iam-admin/iam?project=${SYSTEM_DIAGNOSTIC.cloudProjectNumber}`}
                target="_blank"
                rel="noreferrer"
                className="text-emerald-700 hover:underline font-semibold inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>GCP IAM ({SYSTEM_DIAGNOSTIC.cloudProjectNumber})</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://admin.google.com/ac/security/alertcenter"
                target="_blank"
                rel="noreferrer"
                className="text-emerald-700 hover:underline font-semibold inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>Google Admin Alerts</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://dcc.godaddy.com/control/apwth.org/dns"
                target="_blank"
                rel="noreferrer"
                className="text-emerald-700 hover:underline font-semibold inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>GoDaddy DNS</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
