import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { Submission } from '../types';
import { 
  CalendarCheck, Plus, CheckCircle2, Clock, AlertCircle, Trash2, 
  Search, Filter, RefreshCw, Calendar, User, FileText, ArrowRight,
  TrendingUp, Award, Check, Sparkles, AlertTriangle, Users, ExternalLink
} from 'lucide-react';

export interface AdminDailyCheckInRecord {
  id: string;
  date: string;
  adminName: string;
  adminEmail: string;
  primaryObjective: string;
  status: 'In Progress' | 'Achieved' | 'Active' | 'Blocked';
  priority: 'Urgent' | 'High' | 'Normal';
  intakeCount: number;
  scheduledHearings: string;
  keyNotes: string;
  timestamp: string;
}

interface DailyAdminCheckInLogProps {
  currentSubmissions: Submission[];
  onIntakeCountClick?: () => void;
}

const QUICK_OBJECTIVES = [
  "Review 5 Prop 36 court attendance dockets and verify enrollments",
  "Audit Domestic Violence certified course progress records",
  "Conduct weekly case conference & update court letters",
  "Verify new volunteer intake applications and background checks",
  "Sync Program Calendar schedules and Zoom links with counseling staff",
  "Follow up on pending participant fees and sliding-scale waivers"
];

export default function DailyAdminCheckInLog({
  currentSubmissions,
  onIntakeCountClick
}: DailyAdminCheckInLogProps) {
  const [records, setRecords] = useState<AdminDailyCheckInRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form State
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [primaryObjective, setPrimaryObjective] = useState('');
  const [status, setStatus] = useState<'In Progress' | 'Achieved' | 'Active' | 'Blocked'>('In Progress');
  const [priority, setPriority] = useState<'Urgent' | 'High' | 'Normal'>('Normal');
  const [intakeCount, setIntakeCount] = useState<number>(currentSubmissions.length);
  const [scheduledHearings, setScheduledHearings] = useState('');
  const [keyNotes, setKeyNotes] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const currentUser = auth.currentUser;

  // Sync default intake count from prop
  useEffect(() => {
    if (currentSubmissions.length > 0 && intakeCount === 0) {
      setIntakeCount(currentSubmissions.length);
    }
  }, [currentSubmissions.length]);

  // Load from Firestore
  useEffect(() => {
    const q = query(collection(db, 'admin_daily_checkins'), orderBy('date', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      const items: AdminDailyCheckInRecord[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as AdminDailyCheckInRecord);
      });
      setRecords(items);
      setLoading(false);
    }, (error) => {
      console.warn('admin_daily_checkins collection error:', error);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const handleCreateCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!primaryObjective.trim()) {
      alert('Please enter the primary administrative objective.');
      return;
    }

    setSaving(true);
    try {
      await addDoc(collection(db, 'admin_daily_checkins'), {
        date,
        adminName: currentUser?.displayName || 'APWTH™ Administration',
        adminEmail: currentUser?.email || 'tamispencer@apwth.org',
        primaryObjective: primaryObjective.trim(),
        status,
        priority,
        intakeCount: intakeCount || currentSubmissions.length,
        scheduledHearings: scheduledHearings.trim(),
        keyNotes: keyNotes.trim(),
        timestamp: new Date().toISOString()
      });

      setPrimaryObjective('');
      setScheduledHearings('');
      setKeyNotes('');
      setShowNewForm(false);
    } catch (err: any) {
      alert('Error recording check-in: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: 'In Progress' | 'Achieved' | 'Active' | 'Blocked') => {
    try {
      await updateDoc(doc(db, 'admin_daily_checkins', id), {
        status: newStatus
      });
    } catch (err: any) {
      alert('Error updating status: ' + err.message);
    }
  };

  const handleDeleteRecord = async (id: string) => {
    if (!window.confirm('Delete this daily check-in log?')) return;
    try {
      await deleteDoc(doc(db, 'admin_daily_checkins', id));
    } catch (err: any) {
      alert('Error deleting log: ' + err.message);
    }
  };

  const filteredRecords = records.filter(r => {
    if (filterStatus !== 'all' && r.status !== filterStatus) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchObj = r.primaryObjective.toLowerCase().includes(term);
      const matchNotes = r.keyNotes?.toLowerCase().includes(term);
      const matchAdmin = r.adminName?.toLowerCase().includes(term);
      return matchObj || matchNotes || matchAdmin;
    }
    return true;
  });

  const achievedCount = records.filter(r => r.status === 'Achieved').length;
  const inProgressCount = records.filter(r => r.status === 'In Progress' || r.status === 'Active').length;

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white rounded-2xl p-6 shadow-xl border border-emerald-800/40">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1 font-mono">
                <CalendarCheck className="h-3 w-3" /> Executive Oversight
              </span>
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-teal-500/20 text-teal-300 border border-teal-500/30">
                Daily Operations
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              Daily Administrative Check-In Log
            </h2>
            <p className="text-xs md:text-sm text-emerald-100/90 max-w-2xl leading-relaxed">
              Track daily administrative focus, docket reviews, program coordination, and intake synchronization for A Place Where There's Hope leadership.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-stretch md:self-auto">
            <button
              id="btn-toggle-new-checkin"
              onClick={() => setShowNewForm(!showNewForm)}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{showNewForm ? 'Close Form' : 'Log Today’s Check-In'}</span>
            </button>
          </div>
        </div>

        {/* Live Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-emerald-800/60">
          <div className="bg-emerald-950/50 rounded-xl p-3 border border-emerald-800/50">
            <span className="text-[11px] text-emerald-300 font-medium block">Total Check-Ins Logged</span>
            <span className="text-xl font-extrabold text-white">{records.length}</span>
          </div>

          <div className="bg-emerald-950/50 rounded-xl p-3 border border-emerald-800/50">
            <span className="text-[11px] text-emerald-300 font-medium block">Achieved Objectives</span>
            <span className="text-xl font-extrabold text-emerald-400">{achievedCount}</span>
          </div>

          <div className="bg-emerald-950/50 rounded-xl p-3 border border-emerald-800/50">
            <span className="text-[11px] text-emerald-300 font-medium block">Active / In Progress</span>
            <span className="text-xl font-extrabold text-amber-300">{inProgressCount}</span>
          </div>

          <div 
            onClick={onIntakeCountClick}
            className="bg-emerald-950/50 rounded-xl p-3 border border-emerald-800/50 hover:bg-emerald-900/60 cursor-pointer transition-colors group"
            title="Click to view all intake submissions"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-emerald-300 font-medium">Live Active Intakes</span>
              <ExternalLink className="h-3 w-3 text-emerald-400 opacity-60 group-hover:opacity-100" />
            </div>
            <span className="text-xl font-extrabold text-white flex items-center gap-1.5">
              {currentSubmissions.length}
              <span className="text-[10px] text-emerald-400 font-normal underline">View</span>
            </span>
          </div>
        </div>
      </div>

      {/* New Check-In Modal / Drawer */}
      {showNewForm && (
        <div className="bg-white rounded-2xl p-6 border border-emerald-200 shadow-md animate-fade-in space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2 text-emerald-700">
              <CalendarCheck className="h-5 w-5" />
              <h3 className="font-bold text-base text-slate-800">Record Today's Administrative Check-In</h3>
            </div>
            <span className="text-xs text-slate-500 font-mono">
              Admin: {currentUser?.displayName || 'APWTH™ Administration'}
            </span>
          </div>

          {/* Quick Objective Pills */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
              <span>Quick Objective Templates (Click to fill):</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_OBJECTIVES.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPrimaryObjective(q)}
                  className="px-2.5 py-1 text-[11px] bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg border border-emerald-200 text-left transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateCheckIn} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Log Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="In Progress">In Progress</option>
                  <option value="Active">Active</option>
                  <option value="Achieved">Achieved</option>
                  <option value="Blocked">Blocked / Waiting on Partner</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="Normal">Normal</option>
                  <option value="High">High</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Primary Objective &amp; Target Task
              </label>
              <input
                type="text"
                value={primaryObjective}
                onChange={(e) => setPrimaryObjective(e.target.value)}
                placeholder="e.g. Audit 8 Prop 36 court attendance slips & approve new client intakes"
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Scheduled Hearings / Zoom Sessions
                </label>
                <input
                  type="text"
                  value={scheduledHearings}
                  onChange={(e) => setScheduledHearings(e.target.value)}
                  placeholder="e.g. Dept 14 court appearances (2pm), Parenting Zoom (6pm)"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Live Intake Tally Snapshot
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={intakeCount}
                    onChange={(e) => setIntakeCount(parseInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setIntakeCount(currentSubmissions.length)}
                    className="px-2.5 py-2 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-300 whitespace-nowrap cursor-pointer"
                    title="Reset to current live submission count"
                  >
                    Sync ({currentSubmissions.length})
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Administrative Notes &amp; Action Items
              </label>
              <textarea
                value={keyNotes}
                onChange={(e) => setKeyNotes(e.target.value)}
                rows={3}
                placeholder="Important updates, notes for volunteers, or follow-ups with probation officers..."
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewForm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="h-4 w-4" />
                <span>{saving ? 'Saving...' : 'Save Check-In'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Check-In History List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Filter bar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search check-in objectives, notes, or staff..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="In Progress">In Progress</option>
              <option value="Active">Active</option>
              <option value="Achieved">Achieved</option>
              <option value="Blocked">Blocked</option>
            </select>
          </div>

          <div className="text-xs text-slate-500">
            Showing <span className="font-semibold text-slate-700">{filteredRecords.length}</span> check-in logs
          </div>
        </div>

        {/* List of check-ins */}
        <div className="divide-y divide-slate-100">
          {loading ? (
            <div className="p-8 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin text-emerald-600" />
              <span>Loading check-in logs...</span>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <CalendarCheck className="h-10 w-10 mx-auto text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">No check-in logs found</p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                No daily check-ins recorded yet. Click "Log Today’s Check-In" to establish today's administrative goals.
              </p>
            </div>
          ) : (
            filteredRecords.map((r) => {
              const statusBadge = 
                r.status === 'Achieved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                r.status === 'Blocked' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                'bg-amber-50 text-amber-800 border-amber-200';

              const priorityBadge = 
                r.priority === 'Urgent' ? 'bg-rose-100 text-rose-800 font-bold' :
                r.priority === 'High' ? 'bg-orange-100 text-orange-800 font-semibold' :
                'bg-slate-100 text-slate-600';

              return (
                <div key={r.id} className="p-5 hover:bg-slate-50/70 transition-colors space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5 font-mono">
                        <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                        {r.date}
                      </span>
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold border ${statusBadge}`}>
                        {r.status}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded uppercase tracking-wider ${priorityBadge}`}>
                        {r.priority} Priority
                      </span>
                      <span className="text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded flex items-center gap-1">
                        <Users className="h-3 w-3 text-slate-400" />
                        Intake Snapshot: {r.intakeCount}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400">By {r.adminName}</span>
                      {r.status !== 'Achieved' && (
                        <button
                          onClick={() => handleUpdateStatus(r.id, 'Achieved')}
                          className="px-2 py-1 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded border border-emerald-200 transition-colors cursor-pointer flex items-center gap-1"
                          title="Mark objective as achieved"
                        >
                          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                          <span>Mark Achieved</span>
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteRecord(r.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Delete record"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80 space-y-1.5">
                    <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <Award className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{r.primaryObjective}</span>
                    </div>

                    {r.scheduledHearings && (
                      <div className="text-xs text-slate-600 flex items-center gap-1.5 pt-1">
                        <Clock className="h-3 w-3 text-indigo-500 shrink-0" />
                        <span className="font-semibold text-slate-700">Hearings / Sessions:</span>
                        <span>{r.scheduledHearings}</span>
                      </div>
                    )}

                    {r.keyNotes && (
                      <div className="text-xs text-slate-600 pt-1 font-sans whitespace-pre-wrap">
                        <span className="font-semibold text-slate-700 block">Notes &amp; Outcomes:</span>
                        {r.keyNotes}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
