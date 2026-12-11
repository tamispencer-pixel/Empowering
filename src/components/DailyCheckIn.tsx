import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, doc, query, where, orderBy } from 'firebase/firestore';
import { 
  CheckCircle2, Heart, Smile, Meh, Frown, Sparkles, Clock, 
  Calendar, AlertCircle, MessageSquare, ShieldAlert, Check, UserCheck, Search, Filter, ShieldCheck
} from 'lucide-react';

interface DailyCheckInItem {
  id: string;
  participantId: string;
  participantName: string;
  date: string;
  timestamp: string;
  status: string; // "On Track", "Facing Challenges", "Needs Counselor Support", "Milestone"
  mood: string; // "Hopeful", "Calm", "Anxious", "Determined", "Grateful", "Stressed"
  attendanceLog: string; // e.g. "Attended Prop 36 Group", "Completed Daily Journal", "Job Search Active"
  reflections: string;
  sobrietyDayCount?: number;
  needsFollowUp: boolean;
  adminReviewStatus?: 'Pending Review' | 'Reviewed' | 'Acknowledged';
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
}

interface DailyCheckInProps {
  participantEmail: string;
  participantName: string;
}

const MOOD_OPTIONS = [
  { label: 'Hopeful', emoji: '🌟', color: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { label: 'Calm', emoji: '😌', color: 'bg-sky-50 text-sky-800 border-sky-200' },
  { label: 'Grateful', emoji: '🙏', color: 'bg-amber-50 text-amber-800 border-amber-200' },
  { label: 'Determined', emoji: '💪', color: 'bg-indigo-50 text-indigo-800 border-indigo-200' },
  { label: 'Anxious', emoji: '😰', color: 'bg-rose-50 text-rose-800 border-rose-200' },
  { label: 'Stressed', emoji: '😫', color: 'bg-orange-50 text-orange-800 border-orange-200' }
];

const STATUS_OPTIONS = [
  'On Track & Safe',
  'Facing Challenges',
  'Request Counselor Contact',
  'Celebrating Sobriety/Class Milestone'
];

export default function DailyCheckIn({ participantEmail, participantName }: DailyCheckInProps) {
  const [checkIns, setCheckIns] = useState<DailyCheckInItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [status, setStatus] = useState(STATUS_OPTIONS[0]);
  const [mood, setMood] = useState(MOOD_OPTIONS[0].label);
  const [attendanceLog, setAttendanceLog] = useState('Attended Assigned Class / Class Reflection Completed');
  const [reflections, setReflections] = useState('');
  const [sobrietyDayCount, setSobrietyDayCount] = useState<number | ''>('');
  const [needsFollowUp, setNeedsFollowUp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filter
  const [searchTerm, setSearchTerm] = useState('');

  // Firestore Realtime Subscription
  useEffect(() => {
    if (!participantEmail) return;

    const q = query(
      collection(db, 'daily_checkins'),
      where('participantId', '==', participantEmail)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: DailyCheckInItem[] = [];
      snapshot.forEach((d) => {
        items.push({ id: d.id, ...d.data() } as DailyCheckInItem);
      });
      // Sort in memory by timestamp descending
      items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setCheckIns(items);
      setLoading(false);
    }, (err) => {
      console.error("Daily check-ins fetch error:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [participantEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reflections.trim()) {
      alert("Please enter brief reflection notes for today's check-in.");
      return;
    }

    setIsSubmitting(true);
    const nowIso = new Date().toISOString();

    try {
      await addDoc(collection(db, 'daily_checkins'), {
        participantId: participantEmail,
        participantName,
        date,
        timestamp: nowIso,
        status,
        mood,
        attendanceLog,
        reflections: reflections.trim(),
        sobrietyDayCount: sobrietyDayCount !== '' ? Number(sobrietyDayCount) : null,
        needsFollowUp,
        adminReviewStatus: 'Pending Review'
      });

      setSuccessMessage("Your daily check-in has been submitted and transmitted for counselor review!");
      setReflections('');
      setNeedsFollowUp(false);
      setTimeout(() => setSuccessMessage(null), 4000);
    } catch (err: any) {
      console.error("Submit check-in error:", err);
      alert("Failed to submit daily check-in: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredCheckIns = checkIns.filter(item => 
    item.status.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.mood.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.reflections.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 font-sans text-slate-800">
      
      {/* Header Banner */}
      <div className="bg-emerald-950 text-white rounded-2xl p-5 border border-emerald-800/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-extrabold tracking-tight uppercase">Daily Participant Status Check-In</h2>
            <span className="text-[9px] bg-emerald-900/80 text-emerald-300 border border-emerald-700 px-2 py-0.5 rounded-full font-mono uppercase">
              Realtime Administrative Sync
            </span>
          </div>
          <p className="text-xs text-emerald-200/80 max-w-2xl leading-relaxed">
            Record your daily status, mood, and attendance notes. Counselors review these submissions daily to track progress, verify court compliance, and provide support.
          </p>
        </div>

        <div className="bg-emerald-900/60 border border-emerald-700/80 px-3.5 py-2 rounded-xl text-right shrink-0">
          <span className="block text-[9px] text-emerald-300/70 uppercase font-bold">Logged Participant</span>
          <span className="text-xs font-bold text-white">{participantName}</span>
        </div>
      </div>

      {successMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-bold">{successMessage}</span>
          </div>
        </div>
      )}

      {/* Submission Form */}
      <form onSubmit={handleSubmit} className="bg-slate-50/80 border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            Submit Today's Check-in Entry
          </h3>
          <span className="text-[10px] text-slate-400 font-mono">
            Date: {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Check-in Date */}
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Check-in Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
              required
            />
          </div>

          {/* Status Select */}
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Overall Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
            >
              {STATUS_OPTIONS.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Attendance Activity */}
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Today's Class / Action</label>
            <select
              value={attendanceLog}
              onChange={(e) => setAttendanceLog(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
            >
              <option value="Attended Assigned Class / Class Reflection Completed">Attended Assigned Class / Class Reflection</option>
              <option value="Completed Self-Study Module">Completed Self-Study Module</option>
              <option value="Attended 1-on-1 Counselor Session">Attended 1-on-1 Counselor Session</option>
              <option value="Job Search & Resume Work Active">Job Search &amp; Resume Work</option>
              <option value="Re-entry Housing Check-in Done">Re-entry Housing Check-in</option>
              <option value="Rest & Wellness Day Logged">Rest &amp; Wellness Day</option>
            </select>
          </div>

          {/* Optional Sobriety Days */}
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Sobriety / Progress Days (Optional)</label>
            <input
              type="number"
              min="0"
              placeholder="e.g. 45"
              value={sobrietyDayCount}
              onChange={(e) => setSobrietyDayCount(e.target.value ? Number(e.target.value) : '')}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
            />
          </div>
        </div>

        {/* Mood Selection */}
        <div className="space-y-1.5">
          <label className="block text-[10px] font-bold uppercase text-slate-500">How are you feeling today? (Mood Indicator)</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {MOOD_OPTIONS.map((m) => (
              <button
                key={m.label}
                type="button"
                onClick={() => setMood(m.label)}
                className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  mood === m.label 
                    ? `${m.color} ring-2 ring-emerald-500 shadow-xs scale-[1.02]` 
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="text-sm">{m.emoji}</span>
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Reflections / Notes Text Area */}
        <div className="space-y-1.5">
          <label className="block text-[10px] font-bold uppercase text-slate-500">
            Daily Reflections &amp; Progress Notes
          </label>
          <textarea
            rows={3}
            placeholder="Share how your day went, any challenges overcome, goals for tomorrow, or questions for your counselor..."
            value={reflections}
            onChange={(e) => setReflections(e.target.value)}
            className="w-full text-xs p-3 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 leading-relaxed"
            required
          />
        </div>

        {/* Counselor Alert Checkbox & Submit */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 border-t border-slate-200/80">
          <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-2 border border-slate-200 rounded-xl">
            <input
              type="checkbox"
              checked={needsFollowUp}
              onChange={(e) => setNeedsFollowUp(e.target.checked)}
              className="rounded border-rose-300 text-rose-600 focus:ring-rose-500"
            />
            <ShieldAlert className="h-4 w-4 text-rose-500" />
            <span className="text-xs font-bold text-slate-700">Request urgent counselor follow-up on this entry</span>
          </label>

          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-2"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{isSubmitting ? 'Submitting Check-in...' : 'Submit Daily Check-in'}</span>
          </button>
        </div>
      </form>

      {/* Check-In History Ledger */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Previous Daily Check-In Submissions ({filteredCheckIns.length})
            </h3>
          </div>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search check-ins..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white w-48 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading daily check-ins...</div>
        ) : filteredCheckIns.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCheckIns.map((item) => {
              const moodObj = MOOD_OPTIONS.find(m => m.label === item.mood) || MOOD_OPTIONS[0];
              return (
                <div key={item.id} className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-3 relative hover:border-slate-300 transition-all">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${moodObj.color} flex items-center gap-1`}>
                          <span>{moodObj.emoji}</span>
                          <span>{item.mood}</span>
                        </span>
                        <span className="text-[10px] font-extrabold uppercase bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                          {item.status}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-slate-500 block pt-0.5">
                        📅 {item.date}
                      </span>
                    </div>

                    {/* Review Badge */}
                    <div className="text-right">
                      {item.adminReviewStatus === 'Reviewed' ? (
                        <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                          <ShieldCheck className="h-3 w-3 text-emerald-600" /> Reviewed
                        </span>
                      ) : (
                        <span className="text-[9px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                          Pending Counselor Review
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Attendance Log */}
                  <div className="text-xs font-semibold text-slate-700 bg-slate-50 p-2 rounded-xl border border-slate-100 flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>{item.attendanceLog}</span>
                    {item.sobrietyDayCount !== null && item.sobrietyDayCount !== undefined && (
                      <span className="ml-auto text-[10px] font-bold bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                        Day {item.sobrietyDayCount}
                      </span>
                    )}
                  </div>

                  {/* Reflections */}
                  <p className="text-xs text-slate-600 leading-relaxed italic bg-white p-1">
                    "{item.reflections}"
                  </p>

                  {item.needsFollowUp && (
                    <div className="p-2 bg-rose-50 border border-rose-200 rounded-xl text-[10px] font-bold text-rose-700 flex items-center gap-1.5">
                      <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                      <span>Counselor follow-up requested for this date.</span>
                    </div>
                  )}

                  {item.reviewedBy && (
                    <div className="pt-2 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between">
                      <span>Reviewed by: {item.reviewedBy}</span>
                      {item.reviewNotes && <span className="text-slate-600 font-semibold">{item.reviewNotes}</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-2">
            <UserCheck className="h-8 w-8 text-slate-300 mx-auto" />
            <h4 className="text-xs font-bold text-slate-600">No Daily Check-ins Recorded Yet</h4>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              Complete your first daily check-in above to log mood, attendance, and reflections.
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
