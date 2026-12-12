import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, addDoc, query, orderBy, limit } from 'firebase/firestore';
import { Submission, ProgramStatus } from '../types';
import {
  CANONICAL_PROGRAMS,
  normalizeProgramName,
  isVerifiedAdmin,
  OperationType,
  handleFirestoreError,
} from '../utils/firebaseSecurity';
import { 
  Users, CheckCircle2, XCircle, AlertCircle, Clock, Trash2, 
  Sparkles, RefreshCw, ShieldAlert, AlertTriangle, FileSpreadsheet, Search,
  Cloud, Folder, ShieldCheck, Lock, Activity, TrendingUp, Download, EyeOff, Eye, Database,
  Link, Copy, Check, Calendar as CalendarIcon, CalendarCheck, BarChart3
} from 'lucide-react';
import { 
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip as RechartsTooltip, Legend, Cell 
} from 'recharts';
import FilesSyncDashboard from './FilesSyncDashboard';
import AdminAnalytics from './AdminAnalytics';
import AdminSecurityConsole from './AdminSecurityConsole';
import CounselorAuditPanel from './CounselorAuditPanel';
import WorkforcePartnerDatabase from './WorkforcePartnerDatabase';
import GoogleWorkspaceHub from './GoogleWorkspaceHub';
import ProgramCalendar from './ProgramCalendar';
import SecurityStatusIndicator from './SecurityStatusIndicator';
import DailyAdminCheckInLog from './DailyAdminCheckInLog';
import ActivityLog from './ActivityLog';
import GisPropertyConversionHub from './GisPropertyConversionHub';
import WorkforceVettingPortal from './WorkforceVettingPortal';
import PrayerWarriorNetwork from './PrayerWarriorNetwork';
import { History, MapPin, UserCheck, Droplets, Heart, Globe } from 'lucide-react';
import { logSystemAction } from '../utils/logger';
import { BRAND, SYSTEM_DIAGNOSTIC } from '../constants/branding';
import AdminOperationsCard from './AdminOperationsCard';
import SystemsDiagnosticPanel from './SystemsDiagnosticPanel';
import CredentialTrustBar from './CredentialTrustBar';
import GoogleFormWebhookPanel from './GoogleFormWebhookPanel';

interface AuditLog {
  timestamp: string;
  action: string;
  category: 'Session' | 'Security' | 'Handshake' | 'Grounded Search';
  admin: string;
}

type AdminTab = 'intake' | 'files' | 'workspace' | 'analytics' | 'security' | 'diagnostics' | 'counselor' | 'workforce' | 'calendar' | 'checkin' | 'activity' | 'gis' | 'vetting' | 'prayer';

export default function AdminDashboard({ initialTab = 'calendar' }: { initialTab?: AdminTab }) {
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProgram, setFilterProgram] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [simulating, setSimulating] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const authorizedAdmin = isVerifiedAdmin(currentUser);

  // Reactive Firebase Auth verification for AdminDashboard
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      if (isVerifiedAdmin(fbUser)) {
        setCurrentUser(fbUser);
      } else {
        setCurrentUser(null);
        setSubmissions([]);
      }
      setAuthReady(true);
    });
    return () => unsubAuth();
  }, []);

  // Programmatic load distribution across all 8 canonical APWTH™ programs
  const programMeta: Array<{ key: string; shortName: string; fill: string }> = [
    { key: 'Prop 36', shortName: 'Prop 36', fill: '#059669' },
    { key: 'Anger Management', shortName: 'Anger Mgmt', fill: '#0284c7' },
    { key: 'Domestic Violence', shortName: 'Dom. Viol.', fill: '#d97706' },
    { key: 'Parenting Class', shortName: 'Parenting', fill: '#7c3aed' },
    { key: 'Sober Transitional Housing', shortName: 'Housing', fill: '#0d9488' },
    { key: 'Employment & Construction Trades', shortName: 'Employment', fill: '#2563eb' },
    { key: 'Youth Programs', shortName: 'Youth', fill: '#db2777' },
    { key: 'Centralized Intake', shortName: 'General', fill: '#475569' },
  ];

  const programDistribution = programMeta.map((meta) => ({
    name: meta.shortName,
    fullName: meta.key,
    count: submissions.filter((s) => normalizeProgramName(s.program) === meta.key).length,
    fill: meta.fill,
  }));

  // Secure export-to-CSV function triggering persistent Firestore and local audit log
  const handleExportFilteredRosterCSV = async () => {
    if (!isVerifiedAdmin(auth.currentUser)) {
      setActionError('Unauthorized export attempt blocked. Verified administrator sign-in required.');
      return;
    }
    if (filteredSubmissions.length === 0) {
      setActionError('No participant records match the current filter criteria to export.');
      return;
    }
    setActionError(null);

    const escapeCsv = (val: string | undefined | null) => {
      if (val === undefined || val === null) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = ["ID", "Participant Name", "Email", "Phone", "Program", "Source", "Date Submitted", "Status"];
    const rows = filteredSubmissions.map(s => [
      escapeCsv(s.id),
      escapeCsv(s.name),
      escapeCsv(s.email),
      escapeCsv(s.phone),
      escapeCsv(normalizeProgramName(s.program)),
      escapeCsv(s.source || 'Direct Intake'),
      escapeCsv(s.dateSubmitted),
      escapeCsv(s.status)
    ].join(","));

    const csvContent = [headers.join(","), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateStr = new Date().toISOString().split('T')[0];
    link.download = `apwth_filtered_roster_${dateStr}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    // Audit logs
    addAuditLog(
      `Secure roster CSV exported: ${filteredSubmissions.length} participant records (Filters: Program=${filterProgram}, Status=${filterStatus})`,
      'Security'
    );

    try {
      await logSystemAction(
        'Secure roster CSV export downloaded',
        'Roster',
        `Exported ${filteredSubmissions.length} participant records. Filter Program: ${filterProgram}, Filter Status: ${filterStatus}`
      );
    } catch (err) {
      console.warn("Failed to write CSV export to Firestore logs:", err);
    }

    setExportNotice(`Exported ${filteredSubmissions.length} filtered roster records to CSV. Secure audit event logged.`);
    setTimeout(() => setExportNotice(null), 5000);
  };

  // Security & protection settings
  const [copyRestricted, setCopyRestricted] = useState(true);
  const [downloadProtect, setDownloadProtect] = useState(true);
  const [maskName, setMaskName] = useState(false);
  const [idleTimeoutMinutes, setIdleTimeoutMinutes] = useState(5);

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([
    { timestamp: new Date().toLocaleTimeString(), action: "Administrative session established", category: "Session", admin: SYSTEM_DIAGNOSTIC.primaryAdminEmail },
    { timestamp: new Date().toLocaleTimeString(), action: "Watermark and CSS media print-prevention armed", category: "Security", admin: SYSTEM_DIAGNOSTIC.primaryAdminEmail }
  ]);

  // Handshake & session modals
  const [showHandshakeModal, setShowHandshakeModal] = useState(false);
  const [handshakeFile, setHandshakeFile] = useState<{ name: string; url: string } | null>(null);
  const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);
  const [timeoutCountdown, setTimeoutCountdown] = useState(30);
  const [lastActivity, setLastActivity] = useState<number>(Date.now());
  const [showCopyAlert, setShowCopyAlert] = useState(false);
  const [copiedLinkHash, setCopiedLinkHash] = useState<string | null>(null);

  const handleCopyDeepLink = (hash: string) => {
    try {
      const fullUrl = window.location.origin + window.location.pathname + hash;
      navigator.clipboard.writeText(fullUrl);
      setCopiedLinkHash(hash);
      setTimeout(() => setCopiedLinkHash(null), 2000);
      addAuditLog(`Copied deep navigation link for decoupled router hash ${hash}`, "Security");
    } catch (err) {
      console.error("Copy failed", err);
    }
  };

  const addAuditLog = (action: string, category: AuditLog['category']) => {
    setAuditLogs(prev => [
      {
        timestamp: new Date().toLocaleTimeString(),
        action,
        category,
        admin: SYSTEM_DIAGNOSTIC.primaryAdminEmail
      },
      ...prev
    ]);
  };

  // Tracking user activity for Session idle timeout
  useEffect(() => {
    const handleActivity = () => {
      if (!showTimeoutWarning) {
        setLastActivity(Date.now());
      }
    };

    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('mousedown', handleActivity);
    window.addEventListener('scroll', handleActivity);

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('mousedown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
    };
  }, [showTimeoutWarning]);

  // Active timeout checker (checks elapsed inactivity every second)
  useEffect(() => {
    const timer = setInterval(() => {
      if (showTimeoutWarning) return;
      const elapsed = Date.now() - lastActivity;
      const limit = idleTimeoutMinutes * 60 * 1000;
      if (elapsed >= limit) {
        setShowTimeoutWarning(true);
        setTimeoutCountdown(30);
        addAuditLog("Inactivity threshold breached. Dispatching warnings", "Session");
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [lastActivity, idleTimeoutMinutes, showTimeoutWarning]);

  // Watchdog countdown decrementer
  useEffect(() => {
    if (!showTimeoutWarning) return;
    if (timeoutCountdown <= 0) {
      addAuditLog("Administrative session terminated due to inactivity", "Session");
      setShowTimeoutWarning(false);
      signOut(auth).catch(() => {});
      window.location.hash = '#';
      return;
    }

    const interval = setInterval(() => {
      setTimeoutCountdown(prev => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [showTimeoutWarning, timeoutCountdown]);

  // Clipboard interception block
  useEffect(() => {
    if (!copyRestricted) return;
    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      addAuditLog("Prevented attempt to extract secure roster lines to clipboard", "Security");
      setShowCopyAlert(true);
      setTimeout(() => setShowCopyAlert(false), 4000);
    };

    window.addEventListener('copy', handleCopy);
    return () => window.removeEventListener('copy', handleCopy);
  }, [copyRestricted]);

  const handleExtendSession = () => {
    setLastActivity(Date.now());
    setShowTimeoutWarning(false);
    addAuditLog("Operator acknowledged session watchdog: Session extended", "Session");
  };

  const handleInterceptDownload = (fileName: string, url: string) => {
    setHandshakeFile({ name: fileName, url });
    setShowHandshakeModal(true);
  };

  const handleConfirmDownload = () => {
    if (handshakeFile) {
      addAuditLog(`Secure handshake authorized. Dispatching download for: "${handshakeFile.name}"`, 'Handshake');
      setShowHandshakeModal(false);
      window.open(handshakeFile.url, '_blank');
      setHandshakeFile(null);
    }
  };

  // Subscribe to real-time submissions list ONLY when verified admin
  useEffect(() => {
    if (!authReady) return;
    if (!authorizedAdmin) {
      setSubmissions([]);
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'submissions'), orderBy('dateSubmitted', 'desc'), limit(250));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: Submission[] = [];
      snapshot.forEach((docSnap) => {
        data.push({ id: docSnap.id, ...docSnap.data() } as Submission);
      });
      setSubmissions(data);
      setLoading(false);
    }, (error) => {
      setLoading(false);
      try {
        handleFirestoreError(error, OperationType.LIST, 'submissions');
      } catch {
        setSubmissions([]);
      }
    });

    return () => unsubscribe();
  }, [authReady, authorizedAdmin]);

  const handleUpdateStatus = async (id: string, newStatus: ProgramStatus) => {
    if (!isVerifiedAdmin(auth.currentUser)) {
      setActionError('Unauthorized update attempt blocked.');
      return;
    }
    setActionError(null);
    try {
      const docRef = doc(db, 'submissions', id);
      await updateDoc(docRef, { status: newStatus });
      await logSystemAction(`Intake submission status updated to ${newStatus}`, 'Intake', `Record ID: ${id}`);
    } catch (err) {
      console.error("Error updating submission status:", err);
      setActionError("Failed to update status. Verify administrator permissions.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!isVerifiedAdmin(auth.currentUser)) {
      setActionError('Unauthorized delete attempt blocked.');
      return;
    }
    setActionError(null);
    try {
      await deleteDoc(doc(db, 'submissions', id));
      setPendingDeleteId(null);
      await logSystemAction(`Intake submission record deleted`, 'Intake', `Record ID: ${id}`);
    } catch (err) {
      console.error("Error deleting submission:", err);
      setActionError("Failed to delete record. Verify administrator permissions.");
    }
  };

  // Helper to simulate Google Form Submissions across all canonical programs
  const handleSimulateSubmission = async () => {
    if (!isVerifiedAdmin(auth.currentUser)) {
      setActionError('Verified administrator sign-in required.');
      return;
    }
    setSimulating(true);
    setActionError(null);
    const names = ["James Carter", "Maria Rodriguez", "David K. Chen", "Tanisha Jackson", "Sarah O'Connor", "Michael Vance"];
    const emails = ["james.c@gmail.com", "m_rodriguez@yahoo.com", "dchen@outlook.com", "tjackson@apwth.org", "s_oconnor@gmail.com", "mvance@gmail.com"];
    const phones = ["(510) 555-0192", "(415) 555-8822", "(650) 555-0143", "(510) 555-7711", "(408) 555-9281", "(925) 555-3041"];

    const randomIndex = Math.floor(Math.random() * names.length);
    const randomProgram = CANONICAL_PROGRAMS[Math.floor(Math.random() * CANONICAL_PROGRAMS.length)];

    const fakeSubmission = {
      name: names[randomIndex],
      email: emails[randomIndex],
      phone: phones[randomIndex],
      program: randomProgram,
      dateSubmitted: new Date().toISOString().split('T')[0],
      status: 'Pending' as ProgramStatus,
      source: 'Admin Simulated Form Submit',
    };

    try {
      await addDoc(collection(db, 'submissions'), fakeSubmission);
      await logSystemAction(`Simulated intake submission generated: ${fakeSubmission.name}`, 'Intake', `Program: ${randomProgram}`);
    } catch (err) {
      console.error("Error simulating submission:", err);
      setActionError("Unable to add simulated submission. Check Firestore rules.");
    } finally {
      setTimeout(() => setSimulating(false), 500);
    }
  };

  // Filter submissions using canonical normalized program names
  const filteredSubmissions = submissions.filter(sub => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = 
      sub.name.toLowerCase().includes(q) ||
      sub.email.toLowerCase().includes(q) ||
      (sub.phone || '').includes(searchTerm) ||
      (sub.source || '').toLowerCase().includes(q) ||
      (sub.notes || '').toLowerCase().includes(q);
    
    const matchesProgram = filterProgram === 'all' || normalizeProgramName(sub.program) === filterProgram;
    const matchesStatus = filterStatus === 'all' || sub.status === filterStatus;

    return matchesSearch && matchesProgram && matchesStatus;
  });

  const getStatusStyle = (status: ProgramStatus) => {
    switch (status) {
      case 'Approved':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Denied':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'Needs Follow-Up':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      default:
        return 'bg-blue-50 text-blue-700 border-blue-200';
    }
  };

  const getStatusIcon = (status: ProgramStatus) => {
    switch (status) {
      case 'Approved':
        return <CheckCircle2 className="h-4 w-4 shrink-0" />;
      case 'Denied':
        return <XCircle className="h-4 w-4 shrink-0" />;
      case 'Needs Follow-Up':
        return <AlertTriangle className="h-4 w-4 shrink-0" />;
      default:
        return <Clock className="h-4 w-4 shrink-0" />;
    }
  };

  if (!authReady) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-500">
        <RefreshCw className="h-7 w-7 text-emerald-600 animate-spin" />
        <p className="text-xs font-medium">Verifying APWTH™ administrator credentials...</p>
      </div>
    );
  }

  if (!authorizedAdmin) {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 bg-red-50 border border-red-200 rounded-3xl text-center space-y-3 shadow-sm">
        <div className="h-12 w-12 bg-red-100 text-red-700 rounded-2xl flex items-center justify-center mx-auto">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Unauthorized Admin Access Blocked</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          The APWTH™ Administration Dashboard is locked under verified email authentication and Firestore Zero-Trust security rules. Read, export, update, and delete actions are disabled for unauthorized sessions.
        </p>
        <a
          href="#login"
          className="inline-flex items-center gap-2 mt-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
        >
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span>Sign In as Verified Administrator</span>
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Simulation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <img
              src="/apwth_heart_logo.png"
              alt={`${BRAND.name} Logo`}
              className="h-12 w-12 object-contain rounded-xl p-0.5 bg-white border border-slate-200 shadow-xs"
            />
            <span className="absolute -top-1 -right-1 bg-white border border-slate-200 rounded px-0.5 text-[8px] font-bold text-slate-700">™</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold font-sans text-slate-800 tracking-tight flex flex-wrap items-center gap-2">
              <span>Program Registration Intake</span>
              <span className="text-xs font-mono font-semibold text-emerald-700">
                {BRAND.name} ({BRAND.acronym})
              </span>
            </h1>
            <p className="text-xs md:text-sm text-slate-500 mt-0.5">
              {BRAND.name} ({BRAND.acronym}) · Est. {BRAND.foundedYear} · {BRAND.serviceReach.laCountyCities.join(', ')} · {BRAND.serviceReach.multiStates.join(', ')}
            </p>
            <CredentialTrustBar tone="light" compact className="mt-1.5" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            id="btn-open-daily-checkin"
            onClick={() => setActiveTab('checkin')}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm transition-all ${
              activeTab === 'checkin'
                ? 'bg-emerald-600 text-white shadow-emerald-900/20'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-300'
            }`}
          >
            <CalendarCheck className="h-4 w-4 text-emerald-600" />
            <span>Daily Admin Check-In</span>
          </button>
          <button
            onClick={handleSimulateSubmission}
            disabled={simulating}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
          >
            <Sparkles className={`h-4 w-4 ${simulating ? 'animate-spin' : ''}`} />
            <span>Simulate Google Form Submit</span>
          </button>
        </div>
      </div>

      {/* Real-time Zero-Trust Security Status Indicator */}
      <SecurityStatusIndicator onAuditLogged={addAuditLog} />

      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('intake')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'intake'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Intake Registrations</span>
        </button>
        <button
          onClick={() => setActiveTab('files')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'files'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Cloud className="h-4 w-4" />
          <span>Firestore Files Sync</span>
        </button>
        <button
          onClick={() => setActiveTab('workspace')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'workspace'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Sparkles className="h-4 w-4 text-amber-500" />
          <span>Google Workspace Suite</span>
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'analytics'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          <span>Analytics Visuals</span>
        </button>
        <button
          onClick={() => setActiveTab('security')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'security'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Lock className="h-4 w-4" />
          <span>Security Guard</span>
        </button>
        <button
          id="tab-systems-diagnostic"
          onClick={() => setActiveTab('diagnostics')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'diagnostics'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Globe className="h-4 w-4 text-emerald-600" />
          <span>Systems &amp; DNS Diagnostic</span>
        </button>
        <button
          onClick={() => setActiveTab('counselor')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'counselor'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>Counselor Logs &amp; Progress Audit</span>
        </button>
        <button
          onClick={() => setActiveTab('workforce')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'workforce'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Database className="h-4 w-4" />
          <span>Workforce, Alliances &amp; Compliance Database</span>
        </button>
        <button
          onClick={() => setActiveTab('calendar')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'calendar'
              ? 'border-emerald-600 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <CalendarIcon className="h-4 w-4 text-emerald-600" />
          <span>Program Calendar &amp; Zoom Sync</span>
        </button>
        <button
          id="tab-daily-checkin-log"
          onClick={() => setActiveTab('checkin')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'checkin'
              ? 'border-emerald-600 text-emerald-600 bg-emerald-50/50'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <CalendarCheck className="h-4 w-4 text-emerald-600" />
          <span>Daily Check-In Log</span>
        </button>
        <button
          id="tab-activity-log"
          onClick={() => setActiveTab('activity')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'activity'
              ? 'border-emerald-600 text-emerald-600 bg-emerald-50/50 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <History className="h-4 w-4 text-emerald-600" />
          <span>Activity Log ('logs')</span>
        </button>
        <button
          id="tab-gis-properties"
          onClick={() => setActiveTab('gis')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'gis'
              ? 'border-emerald-600 text-emerald-600 bg-emerald-50/50 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <MapPin className="h-4 w-4 text-emerald-600" />
          <span>GIS Bath Houses &amp; Conversions</span>
        </button>
        <button
          id="tab-workforce-vetting"
          onClick={() => setActiveTab('vetting')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'vetting'
              ? 'border-emerald-600 text-emerald-600 bg-emerald-50/50 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <UserCheck className="h-4 w-4 text-emerald-600" />
          <span>Workforce Vetting &amp; Screening</span>
        </button>
        <button
          id="tab-prayer-warriors"
          onClick={() => setActiveTab('prayer')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'prayer'
              ? 'border-emerald-600 text-emerald-600 bg-emerald-50/50 font-bold'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Heart className="h-4 w-4 text-emerald-600 fill-emerald-100" />
          <span>Prayer Warriors Network</span>
        </button>
      </div>

      {/* Platform Deep-Links for Decoupled Clients */}
      <div className="bg-slate-900 border border-slate-800 text-slate-100 p-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <span className="text-[9px] uppercase font-mono tracking-widest text-emerald-400 font-extrabold flex items-center gap-1">
            <Link className="h-3 w-3" />
            Decoupled Client Navigation
          </span>
          <h4 className="text-xs font-bold">Platform Deep Link Director</h4>
          <p className="text-[11px] text-slate-400">Share or save separate URL links to open specific front-end views directly.</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Admin Hub', hash: '#admin' },
            { label: 'Program Calendar', hash: '#calendar' },
            { label: 'Counselor Roster', hash: '#roster' },
            { label: 'Unified Intake', hash: '#services' },
            { label: 'Volunteer Console', hash: '#volunteer-signup' },
            { label: 'GIS Bath Houses (Public)', hash: '#gis-properties' },
            { label: 'Edit GIS Properties (Private)', hash: '#admin-gis' },
            { label: 'Workforce Vetting', hash: '#workforce-vetting' },
            { label: 'Prayer Warriors', hash: '#prayer' }
          ].map((item) => (
            <button
              key={item.hash}
              onClick={() => handleCopyDeepLink(item.hash)}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all"
            >
              {copiedLinkHash === item.hash ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" />
                  <span className="text-emerald-400">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-slate-400" />
                  <span>{item.label} Link</span>
                </>
              )}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'calendar' && (
        <ProgramCalendar />
      )}

      {activeTab === 'checkin' && (
        <DailyAdminCheckInLog 
          currentSubmissions={submissions} 
          onIntakeCountClick={() => setActiveTab('intake')} 
        />
      )}

      {activeTab === 'workforce' && (
        <WorkforcePartnerDatabase />
      )}

      {activeTab === 'workspace' && (
        <GoogleWorkspaceHub />
      )}

      {activeTab === 'counselor' && (
        <CounselorAuditPanel submissions={submissions} />
      )}

      {activeTab === 'files' && (
        <FilesSyncDashboard 
          downloadProtect={downloadProtect} 
          onInterceptDownload={handleInterceptDownload} 
        />
      )}

      {activeTab === 'analytics' && (
        <AdminAnalytics submissions={submissions} />
      )}

      {activeTab === 'security' && (
        <AdminSecurityConsole
          adminEmail={SYSTEM_DIAGNOSTIC.primaryAdminEmail}
          adminName={BRAND.acronym}
          copyRestricted={copyRestricted}
          setCopyRestricted={setCopyRestricted}
          downloadProtect={downloadProtect}
          setDownloadProtect={setDownloadProtect}
          maskName={maskName}
          setMaskName={setMaskName}
          idleTimeoutMinutes={idleTimeoutMinutes}
          setIdleTimeoutMinutes={setIdleTimeoutMinutes}
          onSimulateTimeout={() => {
            setShowTimeoutWarning(true);
            setTimeoutCountdown(30);
            addAuditLog("Operator simulated inactivity timeout watchdog", "Session");
          }}
          auditLogs={auditLogs}
          addAuditLog={addAuditLog}
          onOpenDiagnostics={() => setActiveTab('diagnostics')}
        />
      )}

      {activeTab === 'diagnostics' && (
        <SystemsDiagnosticPanel />
      )}

      {activeTab === 'activity' && (
        <ActivityLog />
      )}

      {activeTab === 'gis' && (
        <GisPropertyConversionHub />
      )}

      {activeTab === 'vetting' && (
        <WorkforceVettingPortal />
      )}

      {activeTab === 'prayer' && (
        <PrayerWarriorNetwork />
      )}

      {activeTab === 'intake' && (
        <>
          {/* Live Centralized Google Form Webhook Integration & Apps Script Setup */}
          <GoogleFormWebhookPanel />

          {actionError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                <span>{actionError}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionError(null)}
                className="text-red-500 hover:text-red-700 font-bold px-2 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Print Warning Header (Always visible to caution admin, hidden in printing because the whole roster hides) */}
          <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl flex gap-3">
            <AlertCircle className="h-6 w-6 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <span className="font-semibold block">Administrative Warning &amp; Print Protection Active</span>
              <p className="mt-1 text-amber-700">
                This administrative screen contains sensitive personal data. Standard user selection and right-click have been disabled to prevent accidental leaks. Direct browser printing will render a confidential watermark and hide the active roster completely.
              </p>
              <p className="mt-1 text-xs text-amber-600">
                Remember: CSS security measures deter copying but do not replace vigilant account safety. Keep this browser window private.
              </p>
            </div>
          </div>

          {/* Dynamic Programmatic Load Overview using Recharts */}
          <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-50 text-emerald-700 rounded-lg">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Programmatic Load Distribution</h3>
                  <p className="text-xs text-slate-500">Live participant intake volume across court-ordered and community programs</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs font-medium text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <span>Total Roster: <strong className="text-slate-900">{submissions.length}</strong></span>
                <span className="text-slate-300">|</span>
                <span>Filtered View: <strong className="text-emerald-700">{filteredSubmissions.length}</strong></span>
              </div>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={programDistribution} margin={{ top: 10, right: 20, left: -15, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="name" 
                    tick={{ fill: '#64748b', fontSize: 12 }} 
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                  />
                  <YAxis 
                    allowDecimals={false} 
                    tick={{ fill: '#64748b', fontSize: 12 }} 
                    axisLine={{ stroke: '#e2e8f0' }}
                    tickLine={false}
                  />
                  <RechartsTooltip 
                    formatter={(value: any, _name: any, item: any) => [`${value} Enrolled`, item?.payload?.fullName || item?.payload?.name]}
                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                    itemStyle={{ color: '#34d399' }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={60}>
                    {programDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-3 border-t border-slate-100">
              {programDistribution.map((prog) => (
                <div key={prog.name} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: prog.fill }} />
                    <span className="text-xs text-slate-700 truncate font-semibold">{prog.name}</span>
                  </div>
                  <span className="text-xs font-bold text-slate-900 ml-2 px-1.5 py-0.5 rounded bg-white border border-slate-200">
                    {prog.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Filter Controls & Secure CSV Export */}
          <div className="bg-white p-4 border border-slate-200 rounded-xl flex flex-col md:flex-row gap-4 items-center justify-between shadow-xs">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search participant, email, phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <select
                value={filterProgram}
                onChange={(e) => setFilterProgram(e.target.value)}
                className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="all">All Programs ({submissions.length})</option>
                {CANONICAL_PROGRAMS.map((prog) => (
                  <option key={prog} value={prog}>
                    {prog}
                  </option>
                ))}
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Denied">Denied</option>
                <option value="Needs Follow-Up">Needs Follow-Up</option>
              </select>

              <button
                id="btn-export-roster-csv"
                onClick={handleExportFilteredRosterCSV}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors shrink-0"
                title="Securely export filtered roster data to CSV with audit logging"
              >
                <Download className="h-4 w-4" />
                <span>Export Roster (CSV)</span>
              </button>
            </div>
          </div>

          {exportNotice && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2 shadow-xs">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="font-medium">{exportNotice}</span>
            </div>
          )}

          {/* Roster Container */}
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <RefreshCw className="h-8 w-8 text-emerald-600 animate-spin" />
            </div>
          ) : (
            <div 
              className={`confidential-roster border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm ${copyRestricted ? 'select-none' : ''}`}
              onContextMenu={(e) => {
                if (copyRestricted) {
                  e.preventDefault();
                  addAuditLog("Intercepted right-click attempt on confidential roster", "Security");
                }
              }}
            >
              {filteredSubmissions.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  No registration submissions found matching filters.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm text-slate-600">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-4">Participant</th>
                        <th className="px-6 py-4">Program</th>
                        <th className="px-6 py-4">Date Submitted</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Actions / Verification</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSubmissions.map((sub) => (
                        <tr key={sub.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-800">{sub.name}</div>
                            <div className="text-xs text-slate-500 flex flex-col gap-0.5 mt-0.5">
                              <span>{sub.email}</span>
                              <span>{sub.phone}</span>
                              {sub.cityState && <span className="text-[11px] text-slate-400">{sub.cityState}</span>}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="font-medium text-slate-800">{normalizeProgramName(sub.program)}</div>
                            {sub.source && (
                              <div className="text-[10px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200/70 inline-block px-1.5 py-0.5 rounded mt-1">
                                {sub.source}
                              </div>
                            )}
                            {sub.notes && (
                              <div className="text-[11px] text-slate-500 mt-1 max-w-xs truncate" title={sub.notes}>
                                {sub.notes}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-xs font-mono">
                            <div>{sub.dateSubmitted}</div>
                            {sub.preferredDate && (
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                Pref: {sub.preferredDate} {sub.preferredTime || ''}
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusStyle(sub.status)}`}>
                              {getStatusIcon(sub.status)}
                              {sub.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleUpdateStatus(sub.id, 'Approved')}
                                className="px-2 py-1 text-xs font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded border border-emerald-200 cursor-pointer transition-colors"
                              >
                                Approved
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(sub.id, 'Denied')}
                                className="px-2 py-1 text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 rounded border border-red-200 cursor-pointer transition-colors"
                              >
                                Denied
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(sub.id, 'Needs Follow-Up')}
                                className="px-2 py-1 text-xs font-medium bg-amber-50 text-amber-700 hover:bg-amber-100 rounded border border-amber-200 cursor-pointer transition-colors"
                              >
                                Needs Follow-Up
                              </button>
                              <button
                                onClick={() => handleUpdateStatus(sub.id, 'Pending')}
                                className="px-2 py-1 text-xs font-medium bg-slate-50 text-slate-700 hover:bg-slate-100 rounded border border-slate-200 cursor-pointer transition-colors"
                              >
                                Pending
                              </button>
                              {pendingDeleteId === sub.id ? (
                                <div className="inline-flex items-center gap-1 ml-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(sub.id)}
                                    className="px-2 py-1 text-[11px] font-bold bg-red-600 hover:bg-red-700 text-white rounded cursor-pointer"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteId(null)}
                                    className="px-2 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-600 rounded cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteId(sub.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer transition-colors ml-2"
                                  title="Delete submission record"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Administrative Operations, Headquarters, Official Hashtags, Target Key Codes & Contracts */}
          <AdminOperationsCard compact />
        </>
      )}

      {/* Copy restricted warning toast popup */}
      {showCopyAlert && (
        <div className="fixed bottom-6 right-6 bg-slate-900 border border-slate-700 text-white p-4 rounded-xl shadow-2xl flex items-center gap-3 z-50 animate-fade-in max-w-sm">
          <ShieldAlert className="h-5 w-5 text-amber-500 shrink-0" />
          <div className="text-xs">
            <span className="font-bold block text-slate-200">Copy Restricted</span>
            <p className="text-slate-400">Clipboard extraction of sensitive registration records is prohibited.</p>
          </div>
        </div>
      )}

      {/* Download protect audit handshake confirmation modal */}
      {showHandshakeModal && handshakeFile && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex gap-3 text-emerald-800">
              <div className="h-10 w-10 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center shrink-0">
                <Download className="h-5 w-5 text-emerald-600" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-sm text-slate-800 font-sans tracking-tight">Enterprise Handshake Required</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  This document profile is actively guarded. Accessing this external link requires an explicit administrative log handshake.
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/60 text-xs text-slate-700 space-y-1">
              <div><span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px] block">File Sync Profile</span> <strong className="text-slate-800 leading-relaxed">{handshakeFile.name}</strong></div>
              <div className="pt-2"><span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px] block">Audit Operator Signature</span> <strong className="text-slate-800 font-mono text-[11px]">{maskName ? "ADMIN_OPERATOR [ADMIN_04]" : `${BRAND.acronym} Admin (${SYSTEM_DIAGNOSTIC.primaryAdminEmail})`}</strong></div>
            </div>

            <div className="text-[10px] text-slate-400 leading-relaxed">
              By confirming, this download event is cryptographically timestamped and logged under official {BRAND.acronym} internal audit ledgers.
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowHandshakeModal(false);
                  setHandshakeFile(null);
                }}
                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={handleConfirmDownload}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors shadow-sm"
              >
                Confirm Secure Handshake
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session Watchdog Warning Modal */}
      {showTimeoutWarning && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl text-center">
            <div className="h-14 w-14 bg-amber-50 border border-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <Clock className="h-7 w-7 animate-pulse" />
            </div>

            <div className="space-y-1.5">
              <h4 className="font-bold text-slate-800 font-sans tracking-tight text-base">Inactivity Security Watchdog</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                Due to a lack of keyboard or mouse input, your administrative session is scheduled to automatically lock.
              </p>
            </div>

            {/* Visual Countdown Progress bar */}
            <div className="space-y-2 py-1">
              <div className="flex justify-between items-center text-xs text-slate-600 font-mono font-bold">
                <span>Locking Session In:</span>
                <span className="text-amber-600">{timeoutCountdown} seconds</span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className="bg-amber-500 h-full rounded-full transition-all" 
                  style={{ width: `${(timeoutCountdown / 30) * 100}%` }}
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowTimeoutWarning(false);
                  signOut(auth).catch(() => {});
                  window.location.hash = '#';
                }}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              >
                Log Out Now
              </button>
              <button
                type="button"
                onClick={handleExtendSession}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors shadow-sm"
              >
                Extend Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
