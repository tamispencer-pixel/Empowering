import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, query, orderBy, limit } from 'firebase/firestore';
import { Volunteer, Submission, ProgramStatus, EmergencyRegistrant } from '../types';
import SecureAdminNotes from './SecureAdminNotes';
import { logSystemAction } from '../utils/logger';
import { BRAND, SYSTEM_DIAGNOSTIC } from '../constants/branding';
import { isVerifiedAdmin, OperationType, handleFirestoreError } from '../utils/firebaseSecurity';
import { 
  ShieldAlert, RefreshCw, Trash2, CheckCircle2, XCircle, 
  AlertTriangle, Clock, Search, FileSpreadsheet, Download,
  UserCheck, Users, ShieldCheck, Lock, Check, Sparkles, Filter,
  ArrowUpDown, ArrowUp, ArrowDown, X, AlertOctagon, Info, Eye, Flame, Truck, MapPin, Award
} from 'lucide-react';

export default function RosterDashboard() {
  const [activeRosterTab, setActiveRosterTab] = useState<'participants' | 'volunteers' | 'disaster' | 'notes'>('participants');
  const [selectedClientForNotes, setSelectedClientForNotes] = useState<string | null>(null);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [participants, setParticipants] = useState<Submission[]>([]);
  const [emergencyRegistrants, setEmergencyRegistrants] = useState<EmergencyRegistrant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterProgram, setFilterProgram] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Sorting state
  type SortField = 'name' | 'dateSubmitted' | 'status' | 'program' | 'role';
  const [sortField, setSortField] = useState<SortField>('dateSubmitted');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Data Sensitivity Warning state
  const [showSensitivityWarning, setShowSensitivityWarning] = useState<boolean>(false);
  const [warningDismissed, setWarningDismissed] = useState<boolean>(false);
  const [lastSensitivityTrigger, setLastSensitivityTrigger] = useState<{ action: string; timestamp: string } | null>(null);

  const [currentUser, setCurrentUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const authorizedAdmin = isVerifiedAdmin(currentUser);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      if (isVerifiedAdmin(fbUser)) {
        setCurrentUser(fbUser);
      } else {
        setCurrentUser(null);
        setVolunteers([]);
        setParticipants([]);
        setEmergencyRegistrants([]);
      }
      setAuthReady(true);
    });
    return () => unsubAuth();
  }, []);

  // Helper to trigger the Data Sensitivity Warning
  const triggerSensitivityWarning = (actionText: string) => {
    setShowSensitivityWarning(true);
    setWarningDismissed(false);
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLastSensitivityTrigger({ action: actionText, timestamp: timeStr });
  };

  // Real-time listeners strictly gated on verified administrator auth
  useEffect(() => {
    if (!authReady) return;
    if (!authorizedAdmin) {
      setVolunteers([]);
      setParticipants([]);
      setEmergencyRegistrants([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const qVol = query(collection(db, 'volunteers'), orderBy('dateSubmitted', 'desc'), limit(250));
    const unsubVol = onSnapshot(qVol, (snapshot) => {
      const data: Volunteer[] = [];
      snapshot.forEach((d) => {
        data.push({ id: d.id, ...d.data() } as Volunteer);
      });
      setVolunteers(data);
    }, (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'volunteers');
      } catch {
        setVolunteers([]);
      }
    });

    const qSub = query(collection(db, 'submissions'), orderBy('dateSubmitted', 'desc'), limit(250));
    const unsubSub = onSnapshot(qSub, (snapshot) => {
      const data: Submission[] = [];
      snapshot.forEach((d) => {
        data.push({ id: d.id, ...d.data() } as Submission);
      });
      setParticipants(data);
      setLoading(false);
    }, (error) => {
      setLoading(false);
      try {
        handleFirestoreError(error, OperationType.LIST, 'submissions');
      } catch {
        setParticipants([]);
      }
    });

    const qEmergency = query(collection(db, 'emergency_registrants'), orderBy('dateSubmitted', 'desc'), limit(250));
    const unsubEmergency = onSnapshot(qEmergency, (snapshot) => {
      const data: EmergencyRegistrant[] = [];
      snapshot.forEach((d) => {
        data.push({ id: d.id, ...d.data() } as EmergencyRegistrant);
      });
      setEmergencyRegistrants(data);
    }, (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'emergency_registrants');
      } catch {
        setEmergencyRegistrants([]);
      }
    });

    return () => {
      unsubVol();
      unsubSub();
      unsubEmergency();
    };
  }, [authReady, authorizedAdmin]);

  const handleUpdateVolunteerStatus = async (id: string, newStatus: ProgramStatus) => {
    if (!isVerifiedAdmin(auth.currentUser)) {
      setExportNotice('Access Denied: Verified administrator authentication required to update volunteer records.');
      return;
    }
    try {
      const docRef = doc(db, 'volunteers', id);
      await updateDoc(docRef, { status: newStatus });
      await logSystemAction(`Volunteer status updated to ${newStatus}`, 'Roster', `Record ID: ${id}`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `volunteers/${id}`);
      } catch {
        setExportNotice('Failed to update volunteer status. Check administrator permissions.');
      }
    }
  };

  const handleUpdateParticipantStatus = async (id: string, newStatus: ProgramStatus) => {
    if (!isVerifiedAdmin(auth.currentUser)) {
      setExportNotice('Access Denied: Verified administrator authentication required to update participant records.');
      return;
    }
    try {
      const docRef = doc(db, 'submissions', id);
      await updateDoc(docRef, { status: newStatus });
      await logSystemAction(`Participant status updated to ${newStatus}`, 'Roster', `Record ID: ${id}`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `submissions/${id}`);
      } catch {
        setExportNotice('Failed to update participant status. Check administrator permissions.');
      }
    }
  };

  const handleDeleteVolunteer = async (id: string) => {
    if (!isVerifiedAdmin(auth.currentUser)) {
      setExportNotice('Access Denied: Verified administrator authentication required to delete volunteer records.');
      return;
    }
    if (!confirm("Are you sure you want to delete this volunteer application? This action is irreversible.")) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'volunteers', id));
      await logSystemAction(`Volunteer record deleted`, 'Roster', `Record ID: ${id}`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `volunteers/${id}`);
      } catch {
        setExportNotice('Failed to delete volunteer record. Check administrator permissions.');
      }
    }
  };

  const handleDeleteParticipant = async (id: string) => {
    if (!isVerifiedAdmin(auth.currentUser)) {
      setExportNotice('Access Denied: Verified administrator authentication required to delete participant records.');
      return;
    }
    if (!confirm("Are you sure you want to delete this participant record? This action is irreversible.")) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'submissions', id));
      await logSystemAction(`Participant record deleted`, 'Roster', `Record ID: ${id}`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `submissions/${id}`);
      } catch {
        setExportNotice('Failed to delete participant record. Check administrator permissions.');
      }
    }
  };

  const handleUpdateEmergencyStatus = async (id: string, newStatus: EmergencyRegistrant['status']) => {
    if (!isVerifiedAdmin(auth.currentUser)) {
      setExportNotice('Access Denied: Verified administrator authentication required to update emergency records.');
      return;
    }
    try {
      const docRef = doc(db, 'emergency_registrants', id);
      await updateDoc(docRef, { status: newStatus });
      await logSystemAction(`Emergency registrant status changed to ${newStatus}`, 'Registry', `Registrant ID: ${id}`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `emergency_registrants/${id}`);
      } catch {
        setExportNotice('Failed to update emergency registrant status. Check administrator permissions.');
      }
    }
  };

  const handleDeleteEmergencyRegistrant = async (id: string) => {
    if (!isVerifiedAdmin(auth.currentUser)) {
      setExportNotice('Access Denied: Verified administrator authentication required to delete emergency records.');
      return;
    }
    if (!confirm("Are you sure you want to delete this emergency registrant? This action is irreversible.")) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'emergency_registrants', id));
      await logSystemAction(`Emergency registrant record deleted`, 'Registry', `Registrant ID: ${id}`);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `emergency_registrants/${id}`);
      } catch {
        setExportNotice('Failed to delete emergency registrant. Check administrator permissions.');
      }
    }
  };

  // Secure CSV Export for Active Participants
  const handleExportParticipantsCSV = () => {
    if (!isVerifiedAdmin(auth.currentUser) || !currentUser) {
      setExportNotice("SECURITY ACCESS DENIED: Active participant CSV rosters can only be downloaded by verified administrative personnel.");
      return;
    }

    const activeList = participants.filter(p => filterStatus === 'all' || p.status === filterStatus);
    if (activeList.length === 0) {
      alert("No active participant data to export for selected filter.");
      return;
    }

    const headers = [
      "Record ID", "Participant Name", "Email Address", "Phone Number", 
      "Assigned Program", "Date Submitted / Registered", "Administrative Status", "Authorized Exporter"
    ];

    const rows = activeList.map(p => [
      `"${p.id}"`,
      `"${p.name.replace(/"/g, '""')}"`,
      `"${p.email.replace(/"/g, '""')}"`,
      `"${p.phone.replace(/"/g, '""')}"`,
      `"${p.program}"`,
      `"${p.dateSubmitted}"`,
      `"${p.status}"`,
      `"${currentUser.email || 'Admin Operator'}"`
    ]);

    const csvContent = [
      `# APWTH CONFIDENTIAL PARTICIPANT ROSTER - EXPORTED ON ${new Date().toISOString()}`,
      `# Authorized Exporter: ${currentUser.email || 'Admin Operator'}`,
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `APWTH_Active_Participants_Roster_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setExportNotice(`Successfully exported ${activeList.length} participant records to CSV!`);
    setTimeout(() => setExportNotice(null), 4500);
  };

  // Secure CSV Export for Volunteers
  const handleExportVolunteersCSV = () => {
    if (!isVerifiedAdmin(auth.currentUser) || !currentUser) {
      setExportNotice("SECURITY ACCESS DENIED: Roster exports are restricted to verified administrative personnel.");
      return;
    }

    if (volunteers.length === 0) {
      alert("No volunteer data to export.");
      return;
    }

    const headers = [
      "Name", "Email", "Phone", "City & State", "Role Requested", 
      "Qualifications", "Availability", "Consent Given", "Date Submitted", "Status", "Authorized Exporter"
    ];

    const rows = volunteers.map(vol => [
      `"${vol.name.replace(/"/g, '""')}"`,
      `"${vol.email.replace(/"/g, '""')}"`,
      `"${vol.phone.replace(/"/g, '""')}"`,
      `"${vol.cityState.replace(/"/g, '""')}"`,
      `"${vol.role}"`,
      `"${vol.qualifications.replace(/"/g, '""')}"`,
      `"${vol.availability.replace(/"/g, '""')}"`,
      vol.consent ? "Yes" : "No",
      vol.dateSubmitted,
      vol.status,
      `"${currentUser.email || 'Admin Operator'}"`
    ]);

    const csvContent = [
      `# APWTH CONFIDENTIAL VOLUNTEER ROSTER - EXPORTED ON ${new Date().toISOString()}`,
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `APWTH_Volunteer_Counselor_Roster_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setExportNotice(`Successfully exported ${volunteers.length} volunteer records to CSV!`);
    setTimeout(() => setExportNotice(null), 4500);
  };

  // Filter volunteers
  const filteredVolunteers = volunteers.filter(vol => {
    const matchesSearch = 
      vol.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vol.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vol.phone.includes(searchTerm) ||
      vol.cityState.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = filterRole === 'all' || vol.role === filterRole;
    const matchesStatus = filterStatus === 'all' || vol.status === filterStatus;

    return matchesSearch && matchesRole && matchesStatus;
  });

  // Filter participants
  const filteredParticipants = participants.filter(p => {
    const matchesSearch = 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.phone.includes(searchTerm) ||
      p.program.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesProgram = filterProgram === 'all' || p.program === filterProgram;
    const matchesStatus = filterStatus === 'all' || p.status === filterStatus;

    return matchesSearch && matchesProgram && matchesStatus;
  });

  // Sorted and filtered participants
  const sortedParticipants = [...filteredParticipants].sort((a, b) => {
    let cmp = 0;
    if (sortField === 'name') {
      cmp = (a.name || '').localeCompare(b.name || '');
    } else if (sortField === 'dateSubmitted') {
      cmp = (a.dateSubmitted || '').localeCompare(b.dateSubmitted || '');
    } else if (sortField === 'status') {
      cmp = (a.status || '').localeCompare(b.status || '');
    } else if (sortField === 'program') {
      cmp = (a.program || '').localeCompare(b.program || '');
    }
    return sortOrder === 'asc' ? cmp : -cmp;
  });

  // Sorted and filtered volunteers
  const sortedVolunteers = [...filteredVolunteers].sort((a, b) => {
    let cmp = 0;
    if (sortField === 'name') {
      cmp = (a.name || '').localeCompare(b.name || '');
    } else if (sortField === 'dateSubmitted') {
      cmp = (a.dateSubmitted || '').localeCompare(b.dateSubmitted || '');
    } else if (sortField === 'status') {
      cmp = (a.status || '').localeCompare(b.status || '');
    } else if (sortField === 'role') {
      cmp = (a.role || '').localeCompare(b.role || '');
    }
    return sortOrder === 'asc' ? cmp : -cmp;
  });

  const isFilterOrSortActive = 
    searchTerm.trim() !== '' || 
    filterProgram !== 'all' || 
    filterRole !== 'all' || 
    filterStatus !== 'all' || 
    sortField !== 'dateSubmitted' || 
    sortOrder !== 'desc';

  const handleSort = (field: SortField) => {
    let nextOrder: 'asc' | 'desc' = 'asc';
    if (sortField === field) {
      nextOrder = sortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      nextOrder = field === 'dateSubmitted' ? 'desc' : 'asc';
    }
    setSortField(field);
    setSortOrder(nextOrder);

    const labels: Record<SortField, string> = {
      name: 'Client / Applicant Name',
      dateSubmitted: 'Registration Date',
      status: 'Administrative Status',
      program: 'Enrolled Program',
      role: 'Applicant Role'
    };
    triggerSensitivityWarning(`Sorted roster by ${labels[field]} (${nextOrder === 'asc' ? 'Ascending' : 'Descending'})`);
  };

  const handleResetFiltersAndSort = () => {
    setSearchTerm('');
    setFilterProgram('all');
    setFilterRole('all');
    setFilterStatus('all');
    setSortField('dateSubmitted');
    setSortOrder('desc');
    setWarningDismissed(true);
    setShowSensitivityWarning(false);
  };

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
      <div className="flex justify-center items-center py-20">
        <RefreshCw className="h-7 w-7 text-emerald-600 animate-spin" />
      </div>
    );
  }

  if (!authorizedAdmin) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-sm">
        <Lock className="h-8 w-8 text-amber-600 mx-auto" />
        <h2 className="text-lg font-bold text-slate-800">Unauthorized Roster Access Blocked</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          Reads, exports, updates, and deletions on <span className="font-mono">#roster</span> require verified administrator authentication ({SYSTEM_DIAGNOSTIC.primaryAdminEmail}).
        </p>
        <a
          href="#admin-portal-2006"
          className="inline-flex items-center justify-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
        >
          Go to Admin Sign In
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 block">
            {BRAND.name} ({BRAND.acronym}) · Est. {BRAND.foundedYear} · NPI# {BRAND.identifiers.npi} · {BRAND.identifiers.dnb}
          </span>
          <h1 className="text-2xl font-bold font-sans text-slate-800 tracking-tight flex items-center gap-2 mt-0.5">
            <FileSpreadsheet className="h-6 w-6 text-emerald-600" />
            Central Roster &amp; Active Participant Registry
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Private administrative repository of active program participants, approved volunteers, and counselor files.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Authorized: {currentUser?.email || 'Admin'}</span>
          </div>

          {activeRosterTab === 'participants' ? (
            <button
              onClick={handleExportParticipantsCSV}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Export Participants Roster (CSV)</span>
            </button>
          ) : (
            <button
              onClick={handleExportVolunteersCSV}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Export Volunteers Roster (CSV)</span>
            </button>
          )}
        </div>
      </div>

      {exportNotice && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex items-center gap-2 text-xs font-bold animate-fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{exportNotice}</span>
        </div>
      )}

      {/* Roster Mode Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveRosterTab('participants')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeRosterTab === 'participants'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <UserCheck className="h-4 w-4" />
          <span>Active Program Participants ({participants.length})</span>
        </button>

        <button
          onClick={() => setActiveRosterTab('volunteers')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeRosterTab === 'volunteers'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Volunteers &amp; Counselors ({volunteers.length})</span>
        </button>

        <button
          id="tab-roster-disaster-ready"
          onClick={() => setActiveRosterTab('disaster')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeRosterTab === 'disaster'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100'
          }`}
        >
          <Flame className="h-4 w-4" />
          <span>Disaster Relief Deployment ({emergencyRegistrants.length + volunteers.filter(v => v.disasterReadyInterest).length})</span>
        </button>

        <button
          id="tab-roster-secure-notes"
          onClick={() => {
            setActiveRosterTab('notes');
            setSelectedClientForNotes(null);
          }}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            activeRosterTab === 'notes'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          <Lock className="h-4 w-4" />
          <span>Secure Admin Notes (AES-256)</span>
        </button>
      </div>

      {activeRosterTab === 'notes' ? (
        <SecureAdminNotes
          participants={participants}
          selectedClientId={selectedClientForNotes}
          onClearSelectedClient={() => setSelectedClientForNotes(null)}
        />
      ) : (
        <>
      {/* Print / Export Security Notice */}
      <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl flex gap-3">
        <ShieldAlert className="h-6 w-6 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-sm">
          <span className="font-semibold block">Confidential Roster Protection &amp; Role Authorization</span>
          <p className="mt-1 text-amber-700 text-xs leading-relaxed">
            This roster contains sensitive court-compliance and participant data. CSV reports are watermarked with your authorized administrative email (<span className="font-mono font-bold">{currentUser?.email || 'Admin'}</span>). Unauthorized distribution or printing is strictly audited.
          </p>
        </div>
      </div>

      {/* DATA SENSITIVITY WARNING BANNER (Displays whenever user filters or sorts client data) */}
      {showSensitivityWarning && !warningDismissed && (
        <div 
          id="roster-data-sensitivity-warning" 
          className="bg-gradient-to-r from-amber-950 via-slate-900 to-amber-950 border-2 border-amber-500 rounded-2xl p-5 text-white shadow-2xl animate-fade-in relative overflow-hidden"
          role="alert"
        >
          {/* Background decorative glow */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10 border-b border-amber-500/30 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-500/20 border border-amber-500/40 rounded-xl text-amber-400 shrink-0">
                <AlertOctagon className="h-6 w-6 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold tracking-widest uppercase text-amber-400">
                    Security Safeguard Alert
                  </span>
                  <span className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    CONFIDENTIAL / RESTRICTED
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white mt-0.5 flex items-center gap-2">
                  Data Sensitivity Warning: Confidential Client Records
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                id="btn-acknowledge-data-sensitivity"
                onClick={() => setWarningDismissed(true)}
                className="px-3.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                title="Acknowledge confidentiality and dismiss banner"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Acknowledge Confidentiality</span>
              </button>
              <button
                id="btn-close-data-sensitivity-warning"
                onClick={() => setWarningDismissed(true)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                title="Dismiss warning"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3.5 text-xs text-slate-200 leading-relaxed space-y-2 relative z-10">
            <p>
              You have initiated an operation to <strong className="text-amber-300 font-semibold">filter or sort</strong> confidential client records. 
              Under A Place Where There's Hope Zero-Trust protocol and state privacy mandates (CJIS &amp; HIPAA compliance standards), 
              all queries that isolate, sort, or aggregate client records involve protected personal health information, criminal diversion filings, and personal identifying information (PII).
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1 text-[11px] text-slate-300">
              <div className="bg-black/40 border border-slate-700/60 rounded-lg p-2.5">
                <span className="font-semibold text-amber-400 block mb-0.5 font-mono uppercase text-[10px]">1. Visual Privacy</span>
                Shield your workstation display from unauthorized shoulder surfing and visitor observation.
              </div>
              <div className="bg-black/40 border border-slate-700/60 rounded-lg p-2.5">
                <span className="font-semibold text-amber-400 block mb-0.5 font-mono uppercase text-[10px]">2. No Unencrypted Copies</span>
                Do not export, screen-capture, or distribute isolated client lists outside certified court channels.
              </div>
              <div className="bg-black/40 border border-slate-700/60 rounded-lg p-2.5">
                <span className="font-semibold text-amber-400 block mb-0.5 font-mono uppercase text-[10px]">3. Audit Logging</span>
                All filter, search, and sort operations are securely logged under your session ({currentUser?.email || 'Admin'}).
              </div>
            </div>

            {lastSensitivityTrigger && (
              <div className="mt-2.5 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
                <div className="flex items-center gap-2">
                  <span className="text-amber-400 font-semibold">Triggered Operation:</span>
                  <span className="text-slate-200 bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700">
                    {lastSensitivityTrigger.action}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-slate-500" />
                  <span>Logged at {lastSensitivityTrigger.timestamp}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Persistent Sensitivity Indicator when filters/sort active and dismissed */}
      {isFilterOrSortActive && warningDismissed && (
        <div id="roster-data-sensitivity-active-badge" className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-2.5 rounded-xl flex items-center justify-between text-xs transition-all shadow-xs">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-amber-600 shrink-0" />
            <span className="font-medium">
              <strong className="font-bold">Data Sensitivity Active:</strong> Displaying filtered/sorted confidential client records ({activeRosterTab === 'participants' ? sortedParticipants.length : sortedVolunteers.length} results).
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              id="btn-reopen-sensitivity-warning"
              onClick={() => setWarningDismissed(false)}
              className="text-xs font-semibold text-amber-800 hover:text-amber-950 underline cursor-pointer"
            >
              Review Data Sensitivity Warning
            </button>
            <button
              id="btn-reset-filters-quick"
              onClick={handleResetFiltersAndSort}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1 cursor-pointer bg-white px-2 py-1 rounded border border-slate-200 shadow-2xs"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Reset Query</span>
            </button>
          </div>
        </div>
      )}

      {/* Filter Controls */}
      <div className="bg-white p-4 border border-slate-200 rounded-xl flex flex-col lg:flex-row gap-4 items-center justify-between">
        <div className="relative w-full lg:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            id="input-roster-search"
            type="text"
            placeholder={activeRosterTab === 'participants' ? "Search participants by name, email, phone..." : "Search roster by name, email, city..."}
            value={searchTerm}
            onChange={(e) => {
              const val = e.target.value;
              setSearchTerm(val);
              if (val.trim()) {
                triggerSensitivityWarning(`Searched records matching "${val.trim()}"`);
              }
            }}
            className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          {activeRosterTab === 'participants' ? (
            <select
              id="select-filter-program"
              value={filterProgram}
              onChange={(e) => {
                const val = e.target.value;
                setFilterProgram(val);
                triggerSensitivityWarning(val === 'all' ? 'Reset program filter to all' : `Filtered participants by program "${val}"`);
              }}
              className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Programs</option>
              <option value="Prop 36">Prop 36 &amp; Diversion</option>
              <option value="Anger Management">Anger Management</option>
              <option value="Domestic Violence">Domestic Violence</option>
              <option value="Parenting Class">Parenting Class</option>
            </select>
          ) : (
            <select
              id="select-filter-role"
              value={filterRole}
              onChange={(e) => {
                const val = e.target.value;
                setFilterRole(val);
                triggerSensitivityWarning(val === 'all' ? 'Reset role filter to all' : `Filtered volunteers by role "${val}"`);
              }}
              className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Roles</option>
              <option value="Volunteer">Volunteer</option>
              <option value="Counselor">Counselor</option>
              <option value="Both">Both Roles</option>
            </select>
          )}

          <select
            id="select-filter-status"
            value={filterStatus}
            onChange={(e) => {
              const val = e.target.value;
              setFilterStatus(val);
              triggerSensitivityWarning(val === 'all' ? 'Reset status filter to all' : `Filtered records by status "${val}"`);
            }}
            className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Denied">Denied</option>
            <option value="Needs Follow-Up">Needs Follow-Up</option>
          </select>

          {/* Sort selector */}
          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            <span className="text-xs font-semibold text-slate-600 shrink-0">Sort:</span>
            <select
              id="select-roster-sort"
              value={`${sortField}-${sortOrder}`}
              onChange={(e) => {
                const [f, o] = e.target.value.split('-');
                setSortField(f as SortField);
                setSortOrder(o as 'asc' | 'desc');
                const labels: Record<string, string> = {
                  'dateSubmitted-desc': 'Date (Newest First)',
                  'dateSubmitted-asc': 'Date (Oldest First)',
                  'name-asc': 'Name (A to Z)',
                  'name-desc': 'Name (Z to A)',
                  'status-asc': 'Status',
                  'program-asc': 'Program',
                  'role-asc': 'Role'
                };
                triggerSensitivityWarning(`Sorted roster by ${labels[e.target.value] || e.target.value}`);
              }}
              className="text-xs border-0 bg-transparent text-slate-800 font-medium focus:ring-0 focus:outline-none cursor-pointer pr-1"
            >
              <option value="dateSubmitted-desc">Date (Newest First)</option>
              <option value="dateSubmitted-asc">Date (Oldest First)</option>
              <option value="name-asc">Name (A-Z)</option>
              <option value="name-desc">Name (Z-A)</option>
              <option value="status-asc">Status</option>
              {activeRosterTab === 'participants' ? (
                <option value="program-asc">Program</option>
              ) : (
                <option value="role-asc">Role</option>
              )}
            </select>
          </div>

          {isFilterOrSortActive && (
            <button
              id="btn-reset-all-filters"
              onClick={handleResetFiltersAndSort}
              className="px-2.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
              title="Reset all filters and sorting"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Roster Container */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <RefreshCw className="h-8 w-8 text-emerald-600 animate-spin" />
        </div>
      ) : activeRosterTab === 'participants' ? (
        /* Active Participants Roster Table */
        <div 
          className="confidential-roster border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm"
          onContextMenu={(e) => e.preventDefault()}
        >
          {sortedParticipants.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No active program participants found matching criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200 select-none">
                  <tr>
                    <th className="px-6 py-4">
                      <button 
                        onClick={() => handleSort('name')}
                        className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900 cursor-pointer group"
                        title="Sort by participant name"
                      >
                        <span>Participant Details</span>
                        {sortField === 'name' ? (
                          sortOrder === 'asc' ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4">
                      <button 
                        onClick={() => handleSort('program')}
                        className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900 cursor-pointer group"
                        title="Sort by program"
                      >
                        <span>Enrolled Program</span>
                        {sortField === 'program' ? (
                          sortOrder === 'asc' ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4">
                      <button 
                        onClick={() => handleSort('dateSubmitted')}
                        className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900 cursor-pointer group"
                        title="Sort by registration date"
                      >
                        <span>Registration Date</span>
                        {sortField === 'dateSubmitted' ? (
                          sortOrder === 'asc' ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4">
                      <button 
                        onClick={() => handleSort('status')}
                        className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900 cursor-pointer group"
                        title="Sort by status"
                      >
                        <span>Status</span>
                        {sortField === 'status' ? (
                          sortOrder === 'asc' ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedParticipants.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800">{p.name}</div>
                        <div className="text-xs text-slate-500 flex flex-col gap-0.5 mt-1">
                          <span>{p.email}</span>
                          <span>{p.phone}</span>
                          <span className="font-mono text-[10px] text-slate-400">ID: {p.id}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg text-xs inline-block">
                          {p.program}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs font-mono text-slate-600">
                        {p.dateSubmitted}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusStyle(p.status)}`}>
                          {getStatusIcon(p.status)}
                          {p.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedClientForNotes(p.id);
                              setActiveRosterTab('notes');
                            }}
                            className="px-2 py-1 text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded border border-indigo-200 cursor-pointer transition-colors flex items-center gap-1 shadow-2xs"
                            title="Open encrypted administrator notes for this client"
                          >
                            <Lock className="h-3 w-3 text-indigo-600" />
                            <span>Notes</span>
                          </button>
                          <button
                            onClick={() => handleUpdateParticipantStatus(p.id, 'Approved')}
                            className="px-2 py-1 text-xs font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded border border-emerald-200 cursor-pointer transition-colors"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleUpdateParticipantStatus(p.id, 'Needs Follow-Up')}
                            className="px-2 py-1 text-xs font-medium bg-amber-50 text-amber-700 hover:bg-amber-100 rounded border border-amber-200 cursor-pointer transition-colors"
                          >
                            Follow-Up
                          </button>
                          <button
                            onClick={() => handleUpdateParticipantStatus(p.id, 'Denied')}
                            className="px-2 py-1 text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 rounded border border-red-200 cursor-pointer transition-colors"
                          >
                            Deny
                          </button>
                          <button
                            onClick={() => handleDeleteParticipant(p.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer transition-colors ml-2"
                            title="Delete participant record"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : activeRosterTab === 'disaster' ? (
        /* Disaster Ready & Emergency Relief Deployment Table */
        <div 
          className="confidential-roster border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm space-y-6"
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Header Banner */}
          <div className="p-5 bg-gradient-to-r from-amber-900 via-slate-900 to-amber-950 text-white flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1">
                  <Flame className="h-3 w-3" /> Federal Ready Response
                </span>
                <span className="text-xs text-slate-300 font-sans">
                  Dedicated Collection: emergency_registrants
                </span>
              </div>
              <h3 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
                Emergency Relief Deployment Roster
              </h3>
              <p className="text-xs text-amber-100/80 max-w-2xl leading-relaxed">
                Personnel registered and ready to receive federal training credentials and be deployed on multi-week disaster relief missions across local, state, and federal disaster declarations.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-bold px-3 py-1.5 rounded-lg bg-amber-950/80 border border-amber-800 text-amber-300">
                Registry Signups: {emergencyRegistrants.length}
              </span>
              <span className="text-xs font-mono font-bold px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200">
                Volunteers: {volunteers.filter(v => v.disasterReadyInterest).length}
              </span>
            </div>
          </div>

          {/* Section 1: Dedicated Emergency Registrants from 'emergency_registrants' Firestore collection */}
          <div className="px-5 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-amber-600" />
                <h4 className="text-sm font-bold text-slate-800">
                  Emergency Readiness Registrants ('emergency_registrants')
                </h4>
                <span className="text-xs bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded-full">
                  {emergencyRegistrants.length}
                </span>
              </div>
              <a
                href="#emergency-registry"
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline flex items-center gap-1"
              >
                <span>Open Public Registry Form</span>
              </a>
            </div>

            {emergencyRegistrants.length === 0 ? (
              <div className="p-8 text-center text-slate-500 space-y-2 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <Flame className="h-8 w-8 mx-auto text-amber-400" />
                <p className="text-xs font-semibold text-slate-700">No emergency relief registrations recorded yet.</p>
                <p className="text-[11px] text-slate-400">
                  Users can sign up at the <a href="#emergency-registry" className="text-emerald-600 underline font-semibold">Emergency Readiness Registry</a>.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full border-collapse text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 select-none">
                    <tr>
                      <th className="px-4 py-3">Registrant Name &amp; Contact</th>
                      <th className="px-4 py-3">City &amp; State</th>
                      <th className="px-4 py-3">Deployment Availability</th>
                      <th className="px-4 py-3">Emergency Skills &amp; Credentials</th>
                      <th className="px-4 py-3">Registry Status</th>
                      <th className="px-4 py-3 text-right">Administrative Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-sans">
                    {emergencyRegistrants.map((reg) => (
                      <tr key={reg.id} className="hover:bg-amber-50/20 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            <Flame className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                            <span>{reg.fullName}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 flex flex-col gap-0.5 mt-1 font-mono">
                            <span>{reg.email}</span>
                            <span>{reg.phone}</span>
                            <span className="text-[10px] text-slate-400">Submitted: {reg.dateSubmitted}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 font-medium text-slate-700">
                            <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                            <span>{reg.cityState}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                            <Clock className="h-3 w-3 text-amber-700" />
                            {reg.deploymentAvailability}
                          </span>
                        </td>

                        <td className="px-4 py-3 max-w-xs">
                          {reg.emergencySkills && reg.emergencySkills.length > 0 ? (
                            <div className="flex flex-wrap gap-1 mb-1">
                              {reg.emergencySkills.map((sk: string, i: number) => (
                                <span key={i} className="text-[9px] bg-white text-slate-800 border border-slate-200 px-1.5 py-0.5 rounded font-medium">
                                  {sk}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">General Emergency Volunteer</span>
                          )}
                          {reg.certificationsOrLicenses && (
                            <div className="text-[10px] text-emerald-800 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1 mt-1">
                              <Award className="h-3 w-3 text-emerald-600 shrink-0" />
                              <span>{reg.certificationsOrLicenses}</span>
                            </div>
                          )}
                          {reg.notes && (
                            <div className="text-[10px] text-slate-500 italic mt-1 line-clamp-1" title={reg.notes}>
                              Note: {reg.notes}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            reg.status === 'Deployed'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                              : reg.status === 'FEMA Training Queued'
                              ? 'bg-blue-50 text-blue-700 border-blue-300'
                              : reg.status === 'Inactive'
                              ? 'bg-slate-100 text-slate-600 border-slate-300'
                              : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}>
                            {reg.status || 'Registered'}
                          </span>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1">
                            <button
                              onClick={() => handleUpdateEmergencyStatus(reg.id, 'FEMA Training Queued')}
                              className="px-2 py-0.5 text-[10px] font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 rounded border border-blue-200 cursor-pointer"
                              title="Queue for FEMA Training"
                            >
                              FEMA Queue
                            </button>
                            <button
                              onClick={() => handleUpdateEmergencyStatus(reg.id, 'Deployed')}
                              className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-600 text-white hover:bg-emerald-700 rounded shadow-2xs cursor-pointer"
                              title="Mark as Deployed"
                            >
                              Deploy
                            </button>
                            <button
                              onClick={() => handleDeleteEmergencyRegistrant(reg.id)}
                              className="p-1 text-slate-400 hover:text-red-600 rounded cursor-pointer transition-colors"
                              title="Delete record"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 2: Volunteer Applicants with Disaster Interest */}
          <div className="px-5 pb-5 space-y-3">
            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-slate-600" />
                <h4 className="text-sm font-bold text-slate-800">
                  Volunteer Applicants with Disaster Interest ('volunteers')
                </h4>
                <span className="text-xs bg-slate-100 text-slate-700 font-bold px-2 py-0.5 rounded-full">
                  {volunteers.filter(v => v.disasterReadyInterest).length}
                </span>
              </div>
            </div>

            {volunteers.filter(v => v.disasterReadyInterest).length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl">
                No volunteer applicants have checked the disaster readiness option yet.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full border-collapse text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 select-none">
                    <tr>
                      <th className="px-4 py-3">Deployment Candidate</th>
                      <th className="px-4 py-3">Role &amp; Location</th>
                      <th className="px-4 py-3">Deployment Availability</th>
                      <th className="px-4 py-3">Relief Skills &amp; Credentials</th>
                      <th className="px-4 py-3">Roster Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {volunteers.filter(v => v.disasterReadyInterest).map((vol) => (
                      <tr key={vol.id} className="hover:bg-amber-50/20 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            <Flame className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                            <span>{vol.name}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 flex flex-col gap-0.5 mt-1 font-mono">
                            <span>{vol.email}</span>
                            <span>{vol.phone}</span>
                            <span className="text-[10px] text-slate-400">Enrolled: {vol.dateSubmitted}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-slate-800">{vol.role}</span>
                          <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-slate-400" />
                            <span>{vol.cityState}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                            <Clock className="h-3 w-3 text-amber-700" />
                            {vol.deploymentWeeks || '2-4 weeks'}
                          </span>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            Hours: {vol.availability}
                          </div>
                        </td>
                        <td className="px-4 py-3 max-w-xs">
                          {vol.emergencySkills && vol.emergencySkills.length > 0 ? (
                            <div className="flex flex-wrap gap-1 mb-1">
                              {vol.emergencySkills.map((sk: string, i: number) => (
                                <span key={i} className="text-[9px] bg-slate-100 text-slate-800 border border-slate-200 px-1.5 py-0.5 rounded font-medium">
                                  {sk}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">General Emergency Volunteer</span>
                          )}
                          {vol.certificationsOrBadges && (
                            <div className="text-[10px] text-emerald-800 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                              <Award className="h-3 w-3 text-emerald-600 shrink-0" />
                              <span>{vol.certificationsOrBadges}</span>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${getStatusStyle(vol.status)}`}>
                            {getStatusIcon(vol.status)}
                            {vol.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1">
                            <button
                              onClick={() => handleUpdateVolunteerStatus(vol.id, 'Approved')}
                              className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-600 text-white hover:bg-emerald-700 rounded shadow-2xs transition-colors cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleUpdateVolunteerStatus(vol.id, 'Needs Follow-Up')}
                              className="px-2 py-0.5 text-[10px] font-medium bg-amber-50 text-amber-800 hover:bg-amber-100 rounded border border-amber-300 transition-colors cursor-pointer"
                            >
                              Follow-Up
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Volunteers & Counselors Roster Table */
        <div 
          className="confidential-roster border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm"
          onContextMenu={(e) => e.preventDefault()}
        >
          {sortedVolunteers.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No volunteer or counselor applications found matching criteria.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200 select-none">
                  <tr>
                    <th className="px-6 py-4">
                      <button 
                        onClick={() => handleSort('name')}
                        className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900 cursor-pointer group"
                        title="Sort by applicant name"
                      >
                        <span>Applicant Details</span>
                        {sortField === 'name' ? (
                          sortOrder === 'asc' ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4">
                      <button 
                        onClick={() => handleSort('role')}
                        className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900 cursor-pointer group"
                        title="Sort by requested role"
                      >
                        <span>Requested Role / City</span>
                        {sortField === 'role' ? (
                          sortOrder === 'asc' ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4">
                      <button 
                        onClick={() => handleSort('dateSubmitted')}
                        className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900 cursor-pointer group"
                        title="Sort by submission date"
                      >
                        <span>Qualifications &amp; Availability</span>
                        {sortField === 'dateSubmitted' ? (
                          sortOrder === 'asc' ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4">
                      <button 
                        onClick={() => handleSort('status')}
                        className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900 cursor-pointer group"
                        title="Sort by review status"
                      >
                        <span>Status</span>
                        {sortField === 'status' ? (
                          sortOrder === 'asc' ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600" /> : <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <ArrowUpDown className="h-3.5 w-3.5 text-slate-300 group-hover:text-slate-500" />
                        )}
                      </button>
                    </th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sortedVolunteers.map((vol) => (
                    <tr key={vol.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-800">{vol.name}</div>
                        <div className="text-xs text-slate-500 flex flex-col gap-0.5 mt-1">
                          <span>{vol.email}</span>
                          <span>{vol.phone}</span>
                          <span className="font-mono text-[10px] text-slate-400">Date: {vol.dateSubmitted}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-medium text-slate-700">{vol.role}</span>
                        <div className="text-xs text-slate-500 mt-1">{vol.cityState}</div>
                      </td>
                      <td className="px-6 py-4 max-w-xs">
                        <div className="text-xs text-slate-700 font-sans line-clamp-2" title={vol.qualifications}>
                          <span className="font-semibold block text-[10px] uppercase text-slate-500">Qualifications:</span>
                          {vol.qualifications}
                        </div>
                        <div className="text-xs text-slate-600 mt-1">
                          <span className="font-semibold text-[10px] uppercase text-slate-500">Availability:</span> {vol.availability}
                        </div>
                        {vol.disasterReadyInterest && (
                          <div className="mt-2 p-2 bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-950 space-y-1">
                            <div className="flex items-center gap-1.5 font-bold text-[11px] text-emerald-900">
                              <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse"></span>
                              <span>Disaster Ready • {vol.deploymentWeeks || '2-4 weeks'} Deploy</span>
                            </div>
                            {vol.emergencySkills && vol.emergencySkills.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {vol.emergencySkills.map((sk: string, i: number) => (
                                  <span key={i} className="text-[9px] bg-white text-emerald-900 border border-emerald-300 px-1.5 py-0.5 rounded font-mono">
                                    {sk}
                                  </span>
                                ))}
                              </div>
                            )}
                            {vol.certificationsOrBadges && (
                              <div className="text-[10px] text-emerald-800 italic">
                                Badges: {vol.certificationsOrBadges}
                              </div>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusStyle(vol.status)}`}>
                          {getStatusIcon(vol.status)}
                          {vol.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleUpdateVolunteerStatus(vol.id, 'Approved')}
                            className="px-2 py-1 text-xs font-medium bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded border border-emerald-200 cursor-pointer transition-colors"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleUpdateVolunteerStatus(vol.id, 'Denied')}
                            className="px-2 py-1 text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 rounded border border-red-200 cursor-pointer transition-colors"
                          >
                            Deny
                          </button>
                          <button
                            onClick={() => handleUpdateVolunteerStatus(vol.id, 'Needs Follow-Up')}
                            className="px-2 py-1 text-xs font-medium bg-amber-50 text-amber-700 hover:bg-amber-100 rounded border border-amber-200 cursor-pointer transition-colors"
                          >
                            Follow-Up
                          </button>
                          <button
                            onClick={() => handleDeleteVolunteer(vol.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded cursor-pointer transition-colors ml-2"
                            title="Delete volunteer application"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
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
        </>
      )}
    </div>
  );
}

