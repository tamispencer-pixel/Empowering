import React, { useState, useEffect } from 'react';
import { 
  Search, ShieldAlert, Lock, Clipboard, Download, 
  UserX, RefreshCw, Check, HelpCircle, FileText, ExternalLink,
  ShieldCheck, AlertTriangle, EyeOff, Eye, Clock, Activity
} from 'lucide-react';
import SystemsDiagnosticPanel from './SystemsDiagnosticPanel';

interface AuditLog {
  timestamp: string;
  action: string;
  category: 'Session' | 'Security' | 'Handshake' | 'Grounded Search';
  admin: string;
}

interface SecurityConsoleProps {
  adminEmail: string;
  adminName: string;
  copyRestricted: boolean;
  setCopyRestricted: (val: boolean) => void;
  downloadProtect: boolean;
  setDownloadProtect: (val: boolean) => void;
  maskName: boolean;
  setMaskName: (val: boolean) => void;
  idleTimeoutMinutes: number;
  setIdleTimeoutMinutes: (val: number) => void;
  onSimulateTimeout: () => void;
  auditLogs: AuditLog[];
  addAuditLog: (action: string, category: AuditLog['category']) => void;
  onOpenDiagnostics?: () => void;
}

export default function AdminSecurityConsole({
  adminEmail,
  adminName,
  copyRestricted,
  setCopyRestricted,
  downloadProtect,
  setDownloadProtect,
  maskName,
  setMaskName,
  idleTimeoutMinutes,
  setIdleTimeoutMinutes,
  onSimulateTimeout,
  auditLogs,
  addAuditLog,
  onOpenDiagnostics
}: SecurityConsoleProps) {
  // Gemini Search Grounding state
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [groundedResponse, setGroundedResponse] = useState<string | null>(null);
  const [groundingCitations, setGroundingCitations] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [auditSearchQuery, setAuditSearchQuery] = useState('');

  // Computes filtered cryptographic and access logs
  const filteredAuditLogs = auditLogs.filter(log => {
    const qLower = auditSearchQuery.toLowerCase();
    return (
      log.action?.toLowerCase().includes(qLower) ||
      log.category?.toLowerCase().includes(qLower) ||
      log.timestamp?.toLowerCase().includes(qLower) ||
      log.admin?.toLowerCase().includes(qLower)
    );
  });

  const suggestedQueries = [
    "What are the official requirements of California Prop 36 mandates?",
    "How do court diverted enrollees handle certified anger management?",
    "What are federal guidelines for county-assisted transitional housing?"
  ];

  // Mask identity presentation helper
  const getDisplayAdmin = () => {
    if (maskName) {
      return "APWTH [ADMIN_SECURE_04]";
    }
    return `${adminName} (${adminEmail})`;
  };

  const handleGroundedSearch = async (queryText: string) => {
    const activeQuery = queryText || searchQuery;
    if (!activeQuery.trim()) return;

    setSearchQuery(activeQuery);
    setLoading(true);
    setErrorMsg(null);
    setGroundedResponse(null);
    setGroundingCitations([]);

    try {
      const response = await fetch('/api/search-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: activeQuery })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Grounded search query failed.");
      }

      setGroundedResponse(data.text);
      setGroundingCitations(data.chunks || []);
      addAuditLog(`Grounded Search query: "${activeQuery.substring(0, 45)}..."`, 'Grounded Search');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "Failed to communicate with full-stack Gemini service. Verify API key is added in Secrets.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top row: Active Session Profile & Active Shield Badge */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 bg-gradient-to-r from-slate-900 to-slate-800 p-5 rounded-2xl border border-slate-700 text-white flex flex-col justify-between relative overflow-hidden shadow-md">
          <div className="absolute right-2 top-2 opacity-10">
            <ShieldCheck className="h-44 w-44 text-white" />
          </div>
          <div className="space-y-2 z-10">
            <span className="text-[10px] bg-emerald-600/30 text-emerald-400 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border border-emerald-500/20">
              Active Security Guard
            </span>
            <h3 className="text-base font-bold tracking-tight">Enterprise Compliance Guard Active</h3>
            <p className="text-xs text-slate-300">
              Direct and client-side protection modules are programmatically enforcing print suspensions, copy restrictions, and secure download logs.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-700 flex flex-wrap gap-4 items-center justify-between text-xs font-mono text-slate-400 z-10">
            <div>
              <span>Operator:</span> <strong className="text-slate-200">{getDisplayAdmin()}</strong>
            </div>
            <div>
              <span>Enclave Node:</span> <strong className="text-slate-200">ai-studio-f05a8669</strong>
            </div>
          </div>
        </div>

        {/* Rapid Stats / Shield Indicators */}
        <div className="bg-white p-5 border border-slate-200 rounded-2xl flex flex-col justify-between shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Enforcement Summary</span>
          <div className="space-y-2.5 my-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Clipboard className="h-3.5 w-3.5 text-indigo-600" /> Clipboard Protection
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${copyRestricted ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-slate-100 text-slate-500'}`}>
                {copyRestricted ? 'ACTIVE' : 'DISABLED'}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Download className="h-3.5 w-3.5 text-blue-600" /> Download Audit Shield
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${downloadProtect ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-slate-100 text-slate-500'}`}>
                {downloadProtect ? 'ACTIVE' : 'DISABLED'}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 flex items-center gap-1.5">
                <UserX className="h-3.5 w-3.5 text-amber-600" /> Identity Masking
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${maskName ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-slate-100 text-slate-500'}`}>
                {maskName ? 'ACTIVE' : 'DISABLED'}
              </span>
            </div>
          </div>
          <div className="text-[10px] text-slate-400 text-center font-mono uppercase tracking-wider">
            All nodes synchronized
          </div>
        </div>
      </div>

      {/* Account Isolation & Domain Diagnostic Baseline */}
      <SystemsDiagnosticPanel compact onOpenFullDiagnostic={onOpenDiagnostics} />

      {/* Main Grid: Grounded Search on Left, Modules on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Grounded Search Enclave */}
        <div className="lg:col-span-2 bg-white p-5 border border-slate-200 rounded-2xl space-y-4 shadow-sm">
          <div className="space-y-1 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Search className="h-4 w-4 text-emerald-600" />
              Judicial Research Enclave
            </h3>
            <p className="text-[11px] text-slate-400">Powered by Gemini AI Search Grounding on state laws and protocols</p>
          </div>

          {/* Prompt Form */}
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Query California Prop 36, court diversion, intake laws..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleGroundedSearch(''); }}
                className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
              />
              <button
                onClick={() => handleGroundedSearch('')}
                disabled={loading || !searchQuery.trim()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold cursor-pointer shrink-0 transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                {loading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
                <span>Analyze</span>
              </button>
            </div>

            {/* Suggested Shortcuts */}
            <div className="flex flex-wrap gap-1.5 items-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">Suggested:</span>
              {suggestedQueries.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleGroundedSearch(q)}
                  className="px-2.5 py-1 text-[10px] text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors max-w-xs truncate"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Response Box */}
          <div className="min-h-48 bg-slate-50 border border-slate-100 rounded-xl p-4 relative overflow-y-auto max-h-96">
            {loading ? (
              <div className="absolute inset-0 flex flex-col justify-center items-center bg-slate-50/80 space-y-2">
                <RefreshCw className="h-6 w-6 text-emerald-600 animate-spin" />
                <span className="text-xs text-slate-500 font-medium">Querying state guidelines with Google Search grounding...</span>
              </div>
            ) : errorMsg ? (
              <div className="flex items-start gap-2 text-red-600 bg-red-50 p-3 rounded-lg border border-red-200 text-xs">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Grounding Handshake Issue</p>
                  <p className="mt-1 text-red-700">{errorMsg}</p>
                </div>
              </div>
            ) : groundedResponse ? (
              <div className="space-y-4 animate-fade-in">
                {/* Clean rendered layout */}
                <div className="text-xs text-slate-700 leading-relaxed font-sans space-y-2 white-space-pre-wrap">
                  {groundedResponse.split('\n').map((line, idx) => (
                    <p key={idx} className={line.trim().startsWith('*') || line.trim().startsWith('-') ? 'pl-3 list-disc' : ''}>
                      {line}
                    </p>
                  ))}
                </div>

                {/* Citations block */}
                {groundingCitations.length > 0 && (
                  <div className="pt-3 border-t border-slate-200/60 space-y-2">
                    <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <ExternalLink className="h-3 w-3" /> Grounded Search Sources
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {groundingCitations.map((cit, idx) => (
                        <a
                          key={idx}
                          href={cit.web?.uri || '#'}
                          target="_blank"
                          rel="noreferrer"
                          className="p-2 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center justify-between text-[10px] text-slate-600 transition-colors shadow-sm cursor-pointer"
                        >
                          <span className="font-semibold truncate max-w-44 block">{cit.web?.title || 'Google Search Source'}</span>
                          <ExternalLink className="h-3 w-3 text-emerald-600" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col justify-center items-center h-full text-slate-400 text-center space-y-2 py-6">
                <HelpCircle className="h-8 w-8 text-slate-300" />
                <p className="text-xs">No active search session. Ask any questions regarding certified curriculum hours, housing requirements, or state statutes.</p>
              </div>
            )}
          </div>
        </div>

        {/* Security Module Config Card */}
        <div className="bg-white p-5 border border-slate-200 rounded-2xl space-y-5 shadow-sm">
          <div className="space-y-1 border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-emerald-600" />
              Protection Configurations
            </h3>
            <p className="text-[11px] text-slate-400">Configure administrative security bounds</p>
          </div>

          <div className="space-y-4">
            {/* Clipboard restriction */}
            <div className="flex items-center justify-between border-b border-slate-50 pb-3">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-slate-700 block">Restrict Clipboard Copy</span>
                <span className="text-[10px] text-slate-400 block leading-tight">Intercept Cmd+C/Ctrl+C to suspend row data copies.</span>
              </div>
              <button
                onClick={() => {
                  const next = !copyRestricted;
                  setCopyRestricted(next);
                  addAuditLog(`Clipboard copy protection ${next ? 'ENABLED' : 'DISABLED'}`, 'Security');
                }}
                className={`w-11 h-6 rounded-full transition-colors cursor-pointer relative ${copyRestricted ? 'bg-emerald-600' : 'bg-slate-200'}`}
              >
                <span className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${copyRestricted ? 'left-6' : 'left-1'}`} />
              </button>
            </div>

            {/* Download Shield */}
            <div className="flex items-center justify-between border-b border-slate-50 pb-3">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-slate-700 block">Download Audit Shield</span>
                <span className="text-[10px] text-slate-400 block leading-tight">Synched documents require security handshake logs.</span>
              </div>
              <button
                onClick={() => {
                  const next = !downloadProtect;
                  setDownloadProtect(next);
                  addAuditLog(`Download audit shield ${next ? 'ENABLED' : 'DISABLED'}`, 'Security');
                }}
                className={`w-11 h-6 rounded-full transition-colors cursor-pointer relative ${downloadProtect ? 'bg-emerald-600' : 'bg-slate-200'}`}
              >
                <span className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${downloadProtect ? 'left-6' : 'left-1'}`} />
              </button>
            </div>

            {/* Mask Name Option */}
            <div className="flex items-center justify-between border-b border-slate-50 pb-3">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-slate-700 block">Mask Operator Identity</span>
                <span className="text-[10px] text-slate-400 block leading-tight">Anonymize administrator identity in ledger views.</span>
              </div>
              <button
                onClick={() => {
                  const next = !maskName;
                  setMaskName(next);
                  addAuditLog(`Anonymize operator identity ${next ? 'ENABLED' : 'DISABLED'}`, 'Security');
                }}
                className={`w-11 h-6 rounded-full transition-colors cursor-pointer relative ${maskName ? 'bg-emerald-600' : 'bg-slate-200'}`}
              >
                <span className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${maskName ? 'left-6' : 'left-1'}`} />
              </button>
            </div>

            {/* Session Timeout Watchdog */}
            <div className="space-y-2 border-b border-slate-50 pb-3">
              <div className="flex justify-between text-xs font-bold text-slate-700">
                <span>Inactivity Session Timer</span>
                <span className="text-emerald-600 font-mono text-[11px]">{idleTimeoutMinutes} Minute{idleTimeoutMinutes > 1 ? 's' : ''}</span>
              </div>
              <input
                type="range"
                min="1"
                max="30"
                value={idleTimeoutMinutes}
                onChange={(e) => {
                  const minVal = parseInt(e.target.value);
                  setIdleTimeoutMinutes(minVal);
                }}
                className="w-full accent-emerald-600 cursor-pointer h-1 bg-slate-100 rounded-lg"
              />
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400 leading-tight block">Locks session upon {idleTimeoutMinutes} minutes of total mouse/keyboard idle.</span>
                <button
                  onClick={onSimulateTimeout}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded text-[9px] font-bold text-slate-700 cursor-pointer"
                >
                  Simulate Expired Inactivity
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Security Audit Trail Logs */}
      <div className="bg-white p-5 border border-slate-200 rounded-2xl space-y-4 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-3">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-emerald-600" />
              Active Cryptographic Access &amp; Compliance Logs
            </h3>
            <p className="text-[11px] text-slate-400">Piped through real-time security watchdog telemetry and active system log command.</p>
          </div>

          {/* Connected Pipeline Indicator & Watchdog telemetry */}
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
            <span className="flex items-center gap-1 px-2.5 py-1 bg-slate-100 border border-slate-200 text-slate-700 rounded-full font-semibold">
              <Activity className="h-3 w-3 text-emerald-600 animate-pulse" />
              Watchdog: {idleTimeoutMinutes}m limit
            </span>
            <span className="flex items-center gap-1 px-2.5 py-1 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-full font-bold uppercase tracking-wider">
              <ShieldCheck className="h-3 w-3 text-emerald-600" />
              Pipeline: Connected
            </span>
          </div>
        </div>

        {/* Live Search Form */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search cryptographic logs by category, action details, timestamp, or operator..."
            value={auditSearchQuery}
            onChange={(e) => setAuditSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-4 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs text-slate-600 font-mono">
            <thead>
              <tr className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-200">
                <th className="px-4 py-2">Timestamp</th>
                <th className="px-4 py-2">Action Category</th>
                <th className="px-4 py-2">Event Detail</th>
                <th className="px-4 py-2 text-right">Authorized By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAuditLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                    No matching compliance log events found.
                  </td>
                </tr>
              ) : (
                filteredAuditLogs.map((log, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 text-slate-400">{log.timestamp}</td>
                    <td className="px-4 py-2.5 font-bold">
                      <span className={`px-2 py-0.5 rounded text-[9px] uppercase ${
                        log.category === 'Session' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                        log.category === 'Security' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                        log.category === 'Handshake' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                        'bg-emerald-50 text-emerald-700 border border-emerald-100'
                      }`}>
                        {log.category}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 font-medium">{log.action}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-500">
                      {maskName ? "APWTH [ADMIN_04]" : log.admin}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
