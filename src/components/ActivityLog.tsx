import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, onSnapshot, query, orderBy, limit, addDoc } from 'firebase/firestore';
import { SystemLog } from '../types';
import { isVerifiedAdmin, OperationType, handleFirestoreError } from '../utils/firebaseSecurity';
import { 
  History, ShieldAlert, Clock, RefreshCw, Search, Filter, 
  ArrowUpDown, ArrowUp, ArrowDown, Lock, CheckCircle2, User as UserIcon, Download, FileSpreadsheet
} from 'lucide-react';

export default function ActivityLog() {
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [simulatingLog, setSimulatingLog] = useState(false);

  const [currentUser, setCurrentUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const isApprovedAdmin = isVerifiedAdmin(currentUser);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      if (isVerifiedAdmin(fbUser)) {
        setCurrentUser(fbUser);
      } else {
        setCurrentUser(null);
        setLogs([]);
      }
      setAuthReady(true);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!isApprovedAdmin) {
      setLogs([]);
      setLoading(false);
      return;
    }

    // Real-time listener for Firestore 'logs' collection, ordered chronologically
    const logsQuery = query(
      collection(db, 'logs'),
      orderBy('timestamp', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(logsQuery, (snapshot) => {
      const fetchedLogs: SystemLog[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as Omit<SystemLog, 'id'>)
      }));
      setLogs(fetchedLogs);
      setLoading(false);
    }, (error) => {
      setLoading(false);
      try {
        handleFirestoreError(error, OperationType.LIST, 'logs');
      } catch {
        setLogs([]);
      }
    });

    return () => unsubscribe();
  }, [authReady, isApprovedAdmin]);

  const handleSimulateLog = async () => {
    if (!isVerifiedAdmin(auth.currentUser)) return;
    setSimulatingLog(true);
    try {
      const sampleEvents = [
        { action: "Admin login authenticated", category: "Auth" as const, details: "Verified administrative Google credentials" },
        { action: "Participant status updated to Approved", category: "Roster" as const, details: "Updated Prop 36 court compliance verification" },
        { action: "Counselor progress report reviewed", category: "Intake" as const, details: "Verified attendance sheets for week 8" },
        { action: "Emergency Registrant added to disaster queue", category: "Registry" as const, details: "Processed 4-week deployment availability" },
        { action: "Encrypted AES-256 client note archived", category: "Security" as const, details: "Client dossier updated with timestamp" }
      ];
      const randomEvent = sampleEvents[Math.floor(Math.random() * sampleEvents.length)];
      
      await addDoc(collection(db, 'logs'), {
        action: randomEvent.action,
        category: randomEvent.category,
        admin: currentUser?.email || 'tamispencer@apwth.org',
        timestamp: new Date().toISOString(),
        details: randomEvent.details,
        metadata: { clientIp: "Verified Internal VPN", device: "Admin Workstation" }
      });
    } catch (err) {
      console.error("Failed to add test log:", err);
    } finally {
      setSimulatingLog(false);
    }
  };

  const handleExportCSV = () => {
    if (!isVerifiedAdmin(auth.currentUser) || logs.length === 0) return;
    const headers = ["Log ID", "Timestamp", "Category", "Action", "Operator Admin", "Details"];
    const rows = filteredLogs.map(l => [
      `"${l.id}"`,
      `"${l.timestamp}"`,
      `"${l.category}"`,
      `"${l.action.replace(/"/g, '""')}"`,
      `"${l.admin}"`,
      `"${(l.details || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `APWTH_Activity_Logs_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter and sort logs
  const filteredLogs = logs
    .filter(log => {
      const matchesSearch = 
        log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.admin.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (log.details && log.details.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesCategory = categoryFilter === 'all' || log.category === categoryFilter;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      const timeA = new Date(a.timestamp).getTime();
      const timeB = new Date(b.timestamp).getTime();
      return sortOrder === 'desc' ? timeB - timeA : timeA - timeB;
    });

  const getCategoryBadge = (cat: SystemLog['category']) => {
    switch (cat) {
      case 'Auth':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Roster':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Intake':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Security':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'Registry':
        return 'bg-amber-50 text-amber-800 border-amber-300';
      case 'Session':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  if (!authReady) {
    return (
      <div className="p-12 text-center text-slate-500">
        <RefreshCw className="h-6 w-6 text-emerald-600 animate-spin mx-auto mb-2" />
        <p className="text-xs font-medium">Verifying administrative authorization...</p>
      </div>
    );
  }

  if (!isApprovedAdmin) {
    return (
      <div className="p-8 bg-red-50 border border-red-200 rounded-3xl text-center space-y-2 max-w-xl mx-auto my-8">
        <ShieldAlert className="h-8 w-8 text-red-600 mx-auto" />
        <h3 className="text-base font-bold text-slate-900">Unauthorized Audit Log Access Blocked</h3>
        <p className="text-xs text-slate-600">
          System activity logs are strictly restricted to verified APWTH™ administrators. Read and export attempts are disabled.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white rounded-3xl border border-slate-800 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
              <Lock className="h-3 w-3" /> Admin Protected
            </span>
            <span className="text-xs text-slate-400 font-mono">
              Collection: 'logs' • Firestore Realtime
            </span>
          </div>
          <h2 className="text-2xl font-bold font-sans tracking-tight flex items-center gap-2">
            <History className="h-6 w-6 text-emerald-400" />
            System Activity Log
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Chronological audit trail of all administrative actions, staff logins, participant intake updates, roster changes, and emergency readiness records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleSimulateLog}
            disabled={simulatingLog}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
            title="Generate a test action log"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${simulatingLog ? 'animate-spin' : ''}`} />
            <span>Record Test Action</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV Audit</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by action, operator, or details..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-slate-700 cursor-pointer"
          >
            <option value="all">All Categories ({logs.length})</option>
            <option value="Auth">Auth &amp; Logins</option>
            <option value="Roster">Roster Modifications</option>
            <option value="Intake">Intake Reviews</option>
            <option value="Registry">Emergency Registry</option>
            <option value="Security">Security Events</option>
            <option value="Session">Administrative Sessions</option>
          </select>

          <button
            onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
            className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Toggle chronological sort order"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>{sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}</span>
          </button>
        </div>
      </div>

      {/* Chronological Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center text-slate-500 space-y-3">
            <RefreshCw className="h-8 w-8 text-emerald-600 animate-spin mx-auto" />
            <p className="text-xs font-medium">Loading chronological system logs from Firestore...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-500 space-y-2">
            <History className="h-8 w-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">No activity logs found</p>
            <p className="text-xs text-slate-400">Actions taken in the administration dashboard are logged here automatically.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 select-none">
                <tr>
                  <th className="px-6 py-3.5">Timestamp</th>
                  <th className="px-6 py-3.5">Category</th>
                  <th className="px-6 py-3.5">Action &amp; Context</th>
                  <th className="px-6 py-3.5">Operator Admin</th>
                  <th className="px-6 py-3.5">Audit Signature</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {filteredLogs.map((log) => {
                  const dateObj = new Date(log.timestamp);
                  const formattedDate = !isNaN(dateObj.getTime())
                    ? `${dateObj.toLocaleDateString()} ${dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                    : log.timestamp;

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-mono text-slate-800 font-semibold flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          <span>{formattedDate}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase font-mono border ${getCategoryBadge(log.category)}`}>
                          {log.category}
                        </span>
                      </td>

                      <td className="px-6 py-4 max-w-md">
                        <div className="font-semibold text-slate-900 text-xs">
                          {log.action}
                        </div>
                        {log.details && (
                          <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                            {log.details}
                          </div>
                        )}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-mono text-slate-700">
                          <UserIcon className="h-3 w-3 text-emerald-600" />
                          <span>{log.admin}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="font-mono text-[10px] text-slate-400 bg-slate-100 px-2 py-1 rounded">
                          ID: {log.id.slice(0, 8)}...
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
