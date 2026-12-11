import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { 
  collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc, query, orderBy 
} from 'firebase/firestore';
import { 
  FileSpreadsheet, Clipboard, CheckCircle2, User, Clock, Heart, 
  Home, ShieldCheck, ChevronRight, Download, Plus, Trash2, 
  DollarSign, Activity, AlertCircle, FileText, Printer, Check, Search
} from 'lucide-react';
import { motion } from 'motion/react';

interface CounselorAuditPanelProps {
  submissions: any[];
}

export default function CounselorAuditPanel({ submissions }: CounselorAuditPanelProps) {
  // Database States
  const [counselorLogs, setCounselorLogs] = useState<any[]>([]);
  const [chores, setChores] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [placements, setPlacements] = useState<any[]>([]);
  const [dailyCheckIns, setDailyCheckIns] = useState<any[]>([]);
  const [resourceSchedules, setResourceSchedules] = useState<any[]>([]);

  // Selected participant for full detail audit
  const [selectedEmail, setSelectedEmail] = useState<string>('');
  
  // Counselor Session Log Form State
  const [logCounselor, setLogCounselor] = useState('APWTH™ Counselor');
  const [logProgram, setLogProgram] = useState('Prop 36');
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [logHours, setLogHours] = useState(2);
  const [logTopic, setLogTopic] = useState('');
  const [logNotes, setLogNotes] = useState('');
  const [selectedAttendees, setSelectedAttendees] = useState<string[]>([]);
  const [isCertified, setIsCertified] = useState(true);
  const [logSearchText, setLogSearchText] = useState('');

  // Client-side filtration for court counselor logs
  const filteredCounselorLogs = counselorLogs.filter(log => {
    const searchLower = logSearchText.toLowerCase();
    const matchesTopic = log.topic?.toLowerCase().includes(searchLower);
    const matchesCounselor = log.counselorName?.toLowerCase().includes(searchLower);
    const matchesProgram = log.programType?.toLowerCase().includes(searchLower);
    const matchesNotes = log.notesToJudge?.toLowerCase().includes(searchLower);
    const matchesAttendees = log.enrolledParticipants?.some((p: string) => p.toLowerCase().includes(searchLower));
    return matchesTopic || matchesCounselor || matchesProgram || matchesNotes || matchesAttendees;
  });

  // Pay/Tuition Rates State (No more Mailchimp or Synthesia!)
  const [rates, setRates] = useState<any[]>([
    { id: 'prop36', name: 'Prop 36 Diversion Program', weeks: 12, tuition: 300, link: 'https://pay.apwth.org/checkout/prop36' },
    { id: 'anger', name: 'Certified Anger Management', weeks: 10, tuition: 250, link: 'https://pay.apwth.org/checkout/anger-management' },
    { id: 'dv', name: 'Domestic Violence Intervention', weeks: 16, tuition: 400, link: 'https://pay.apwth.org/checkout/domestic-violence' },
    { id: 'parenting', name: '12-Week Structured Parenting', weeks: 12, tuition: 240, link: 'https://pay.apwth.org/checkout/parenting' }
  ]);
  const [editingRateId, setEditingRateId] = useState<string | null>(null);
  const [rateWeeks, setRateWeeks] = useState(12);
  const [rateTuition, setRateTuition] = useState(300);
  const [rateLink, setRateLink] = useState('');

  // Active Receipt / Certificate state for popups
  const [activeReceipt, setActiveReceipt] = useState<any | null>(null);

  // Load Firestore Data
  useEffect(() => {
    // 1. Logs
    const qLogs = query(collection(db, 'counselor_logs'), orderBy('classDate', 'desc'));
    const unsubLogs = onSnapshot(qLogs, (snap) => {
      const data: any[] = [];
      snap.forEach(d => data.push({ id: d.id, ...d.data() }));
      setCounselorLogs(data);
    });

    // 2. Chores
    const unsubChores = onSnapshot(collection(db, 'chores'), (snap) => {
      const data: any[] = [];
      snap.forEach(d => data.push({ id: d.id, ...d.data() }));
      setChores(data);
    });

    // 3. Appointments
    const unsubAppts = onSnapshot(collection(db, 'appointments'), (snap) => {
      const data: any[] = [];
      snap.forEach(d => data.push({ id: d.id, ...d.data() }));
      setAppointments(data);
    });

    // 4. Placements
    const unsubPlacements = onSnapshot(collection(db, 'rental_placements'), (snap) => {
      const data: any[] = [];
      snap.forEach(d => data.push({ id: d.id, ...d.data() }));
      setPlacements(data);
    });

    // 5. Daily Check-ins
    const unsubCheckIns = onSnapshot(collection(db, 'daily_checkins'), (snap) => {
      const data: any[] = [];
      snap.forEach(d => data.push({ id: d.id, ...d.data() }));
      setDailyCheckIns(data);
    });

    // 6. Resource Schedules
    const unsubResources = onSnapshot(collection(db, 'resource_schedules'), (snap) => {
      const data: any[] = [];
      snap.forEach(d => data.push({ id: d.id, ...d.data() }));
      setResourceSchedules(data);
    });

    // Load custom rates if any from localStorage
    const savedRates = localStorage.getItem('apwth_class_rates');
    if (savedRates) {
      setRates(JSON.parse(savedRates));
    }

    return () => {
      unsubLogs();
      unsubChores();
      unsubAppts();
      unsubPlacements();
      unsubCheckIns();
      unsubResources();
    };
  }, []);

  // Update localStorage when rates change
  const saveRatesToStorage = (newRates: any[]) => {
    setRates(newRates);
    localStorage.setItem('apwth_class_rates', JSON.stringify(newRates));
  };

  const handleReviewCheckIn = async (checkInId: string) => {
    try {
      await updateDoc(doc(db, 'daily_checkins', checkInId), {
        adminReviewStatus: 'Reviewed',
        reviewedBy: 'APWTH™ Administration',
        reviewedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error(err);
      alert("Failed to review check-in.");
    }
  };

  // Add attendee to log list
  const toggleAttendeeSelection = (email: string) => {
    setSelectedAttendees(prev => 
      prev.includes(email) ? prev.filter(e => e !== email) : [...prev, email]
    );
  };

  // Create counselor session log
  const handleCreateLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTopic.trim() || selectedAttendees.length === 0) {
      alert("Please enter a topic and select at least one attendee.");
      return;
    }

    try {
      const payload = {
        counselorName: logCounselor,
        counselorEmail: "tamispencer@apwth.org",
        programType: logProgram,
        classDate: logDate,
        hours: Number(logHours),
        topic: logTopic.trim(),
        notesToJudge: logNotes.trim(),
        enrolledParticipants: selectedAttendees,
        isCertifiedForCourt: isCertified
      };

      await addDoc(collection(db, 'counselor_logs'), payload);
      setLogTopic('');
      setLogNotes('');
      setSelectedAttendees([]);
      alert("Counselor Session Log and attendance sheet submitted successfully!");
    } catch (err) {
      console.error(err);
      alert("Error adding counselor log.");
    }
  };

  // Delete counselor log
  const handleDeleteLog = async (id: string) => {
    if (confirm("Delete this session log and revoke certified hours?")) {
      try {
        await deleteDoc(doc(db, 'counselor_logs', id));
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Edit Rate parameters
  const handleStartEditRate = (rate: any) => {
    setEditingRateId(rate.id);
    setRateWeeks(rate.weeks);
    setRateTuition(rate.tuition);
    setRateLink(rate.link);
  };

  const handleSaveRate = () => {
    const updated = rates.map(r => {
      if (r.id === editingRateId) {
        return { ...r, weeks: Number(rateWeeks), tuition: Number(rateTuition), link: rateLink };
      }
      return r;
    });
    saveRatesToStorage(updated);
    setEditingRateId(null);
  };

  // Calculate stats for selected participant
  const selectedParticipant = submissions.find(s => s.email === selectedEmail) || submissions[0];

  const getCumulativeHours = (email: string) => {
    return counselorLogs
      .filter(log => log.enrolledParticipants?.includes(email))
      .reduce((sum, log) => sum + Number(log.hours), 0);
  };

  const getCompletedChoresCount = (email: string) => {
    return chores.filter(c => c.participantId === email && c.completed).length;
  };

  const getTotalChoresCount = (email: string) => {
    return chores.filter(c => c.participantId === email).length;
  };

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* 1. Header Explanation */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 border border-slate-700 shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-emerald-600/20 text-emerald-400 border border-emerald-500/20 rounded-xl">
            <FileSpreadsheet className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold font-sans tracking-tight">Counselor Judicial Ledger &amp; Attendance Audit</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Input and certify class sign-in sheets directly to the judge, audit participant compliance, and manage tuition checkout parameters.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: Create Counselor Log (Sign-In Sheet) */}
        <div className="lg:col-span-1 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Plus className="h-4 w-4 text-emerald-600" />
              Log Certified Activity
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">Create court-approved attendance logs</p>
          </div>

          <form onSubmit={handleCreateLog} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Assigned Counselor</label>
              <input
                type="text"
                value={logCounselor}
                onChange={(e) => setLogCounselor(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-slate-50"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Program Type</label>
                <select
                  value={logProgram}
                  onChange={(e) => setLogProgram(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                >
                  <option value="Prop 36">Prop 36</option>
                  <option value="Anger Management">Anger Management</option>
                  <option value="Domestic Violence">Domestic Violence</option>
                  <option value="Parenting Class">Parenting Class</option>
                  <option value="Housing Re-entry">Housing Re-entry</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Session Hours</label>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={logHours}
                  onChange={(e) => setLogHours(Number(e.target.value))}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Session Date</label>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Curriculum Topic / Activity</label>
              <input
                type="text"
                placeholder="e.g. Cognitive restructuring workshop module 4"
                value={logTopic}
                onChange={(e) => setLogTopic(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Certified Notes to the Judge</label>
              <textarea
                placeholder="e.g. Participant has demonstrated proof of sign-in, showed full engagement with CBT models."
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
                rows={3}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white resize-none"
              />
            </div>

            {/* Attendance checklist */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase text-slate-500">Attendee Sign-In sheet</label>
              <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg p-2 bg-slate-50 space-y-1.5">
                {submissions.length === 0 ? (
                  <span className="text-[10px] text-slate-400 italic">No registered participant intake records found</span>
                ) : (
                  submissions.map((sub) => (
                    <label key={sub.id} className="flex items-center gap-2 cursor-pointer p-1 rounded hover:bg-white text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={selectedAttendees.includes(sub.email)}
                        onChange={() => toggleAttendeeSelection(sub.email)}
                        className="h-3.5 w-3.5 text-emerald-600 rounded focus:ring-0 cursor-pointer"
                      />
                      <span>{sub.name} <span className="text-[10px] text-slate-400">({sub.email})</span></span>
                    </label>
                  ))
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <input
                type="checkbox"
                id="certified-check"
                checked={isCertified}
                onChange={(e) => setIsCertified(e.target.checked)}
                className="h-4 w-4 text-emerald-600 rounded focus:ring-0 cursor-pointer"
              />
              <label htmlFor="certified-check" className="text-xs text-slate-600 font-semibold cursor-pointer">
                Certify under penalty of perjury
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm cursor-pointer"
            >
              Sign and Submit Certified Log
            </button>
          </form>
        </div>

        {/* MIDDLE COLUMN: Logs ledger & receipt prints */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Active ledger of submitted counselor sessions */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Submitted Session Ledger</h3>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search logs by topic, counselor, attendee..."
                  value={logSearchText}
                  onChange={(e) => setLogSearchText(e.target.value)}
                  className="w-full text-[11px] pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white text-slate-700"
                />
              </div>
            </div>

            {filteredCounselorLogs.length === 0 ? (
              <div className="p-12 border border-dashed border-slate-200 rounded-xl text-center text-slate-400 text-xs">
                No matching session logs found. Try another search terms or log a new session.
              </div>
            ) : (
              <div className="space-y-3 max-h-[420px] overflow-y-auto">
                {filteredCounselorLogs.map((log) => (
                  <div 
                    key={log.id}
                    className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-4"
                  >
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-800">{log.topic}</span>
                        {log.isCertifiedForCourt && (
                          <span className="text-[9px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded font-mono">
                            COURT CERTIFIED
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono space-x-3">
                        <span>Date: <strong>{log.classDate}</strong></span>
                        <span>Hours: <strong>{log.hours}</strong></span>
                        <span>Counselor: <strong>{log.counselorName}</strong></span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-semibold">
                        Attendees: <strong className="text-slate-600">{log.enrolledParticipants?.join(', ')}</strong>
                      </div>
                    </div>

                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => {
                          // Compile receipt
                          setActiveReceipt({
                            counselor: log.counselorName,
                            topic: log.topic,
                            date: log.classDate,
                            hours: log.hours,
                            notes: log.notesToJudge,
                            attendees: log.enrolledParticipants,
                            program: log.programType
                          });
                        }}
                        className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded text-[10px] font-bold cursor-pointer transition-colors flex items-center gap-1"
                      >
                        <Printer className="h-3 w-3 text-emerald-600" />
                        <span>Judicial Receipt</span>
                      </button>

                      <button
                        onClick={() => handleDeleteLog(log.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 rounded cursor-pointer transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment & Class Rates Configuration */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="border-b border-slate-100 pb-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <DollarSign className="h-4 w-4 text-emerald-600" />
                Tuition Rates &amp; Payment configuration
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Configure court-mandated tuition parameters and direct payment links.</p>
            </div>

            <div className="space-y-3">
              {rates.map((rate) => (
                <div 
                  key={rate.id}
                  className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl flex items-center justify-between gap-4"
                >
                  <div className="text-xs">
                    <span className="font-bold text-slate-800 block">{rate.name}</span>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5 space-x-3">
                      <span>Term: <strong>{rate.weeks} Weeks</strong></span>
                      <span>Total Tuition: <strong>${rate.tuition}</strong></span>
                      <span className="truncate max-w-[200px] inline-block">Checkout: <strong className="text-emerald-600">{rate.link}</strong></span>
                    </div>
                  </div>

                  {editingRateId === rate.id ? (
                    <div className="flex gap-2 items-center">
                      <input
                        type="number"
                        placeholder="Weeks"
                        value={rateWeeks}
                        onChange={(e) => setRateWeeks(Number(e.target.value))}
                        className="w-14 px-2 py-1 text-xs border rounded bg-white font-mono"
                      />
                      <input
                        type="number"
                        placeholder="Price"
                        value={rateTuition}
                        onChange={(e) => setRateTuition(Number(e.target.value))}
                        className="w-16 px-2 py-1 text-xs border rounded bg-white font-mono"
                      />
                      <input
                        type="text"
                        placeholder="Checkout link"
                        value={rateLink}
                        onChange={(e) => setRateLink(e.target.value)}
                        className="w-32 px-2 py-1 text-xs border rounded bg-white"
                      />
                      <button
                        onClick={handleSaveRate}
                        className="p-1 bg-emerald-600 text-white rounded cursor-pointer hover:bg-emerald-700"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleStartEditRate(rate)}
                      className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded text-[10px] font-bold cursor-pointer"
                    >
                      Update Rates
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* 2. Participant Comprehensive Monitor Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
        <div className="border-b border-slate-100 pb-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <Activity className="h-4.5 w-4.5 text-emerald-600" />
              Participant Compliance &amp; Progress Audit
            </h3>
            <p className="text-xs text-slate-500">Select any intake participant to audit counseling logs, chores completion, and schedules.</p>
          </div>

          <select
            value={selectedEmail}
            onChange={(e) => setSelectedEmail(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">-- Choose Participant to Audit --</option>
            {submissions.map(s => (
              <option key={s.id} value={s.email}>{s.name} ({s.email})</option>
            ))}
          </select>
        </div>

        {selectedEmail ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 text-xs text-slate-600 font-sans">
            
            {/* Hour stats */}
            <div className="bg-slate-50 p-4 border border-slate-200/60 rounded-xl space-y-1 text-center flex flex-col justify-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Judicial Certified Hours</span>
              <strong className="text-2xl text-emerald-700 font-mono">{getCumulativeHours(selectedEmail)} Hours</strong>
              <span className="text-[9px] text-slate-400 block mt-1">Sum of court certified logs</span>
            </div>

            {/* Chores stats */}
            <div className="bg-slate-50 p-4 border border-slate-200/60 rounded-xl space-y-1 text-center flex flex-col justify-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Monitored Chores Tracked</span>
              <strong className="text-2xl text-indigo-700 font-mono">
                {getCompletedChoresCount(selectedEmail)} / {getTotalChoresCount(selectedEmail)}
              </strong>
              <span className="text-[9px] text-slate-400 block mt-1">Housing &amp; Parenting Compliance</span>
            </div>

            {/* Placement stats */}
            <div className="bg-slate-50 p-4 border border-slate-200/60 rounded-xl space-y-1 md:col-span-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">Re-entry Home placement status</span>
              {placements.filter(p => p.participantId === selectedEmail).length === 0 ? (
                <span className="text-slate-400 italic">No rental placement profile found for this participant.</span>
              ) : (
                <div className="space-y-1.5 text-[11px]">
                  <div>Address: <strong className="text-slate-800">{placements.filter(p => p.participantId === selectedEmail)[0].houseAddress}</strong></div>
                  <div>Rent: <strong className="text-slate-800">${placements.filter(p => p.participantId === selectedEmail)[0].rentAmount}</strong> / Month</div>
                  <div className="bg-white px-2 py-1 border border-slate-200 rounded leading-tight text-[10px] mt-1">
                    Sobriety program: <strong className="text-slate-700 italic">"{placements.filter(p => p.participantId === selectedEmail)[0].alcoholProgramDetails}"</strong>
                  </div>
                </div>
              )}
            </div>

            {/* Detailed appointments & Chores lists */}
            <div className="md:col-span-2 bg-slate-50 border border-slate-200/60 p-4 rounded-xl space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Registered Appointments &amp; Job Searches</span>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {appointments.filter(a => a.participantId === selectedEmail).length === 0 ? (
                  <span className="text-slate-400 italic block py-2">No appointments registered.</span>
                ) : (
                  appointments.filter(a => a.participantId === selectedEmail).map((appt) => (
                    <div key={appt.id} className="p-2 bg-white border border-slate-100 rounded text-[11px] leading-snug">
                      <div className="font-bold text-slate-800 flex justify-between">
                        <span>{appt.title}</span>
                        <span className="text-[9px] bg-slate-100 px-1 py-0.5 rounded font-normal">{appt.category}</span>
                      </div>
                      <div className="text-slate-400 text-[10px] mt-0.5">Date: {appt.date} • Time: {appt.time}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="md:col-span-2 bg-slate-50 border border-slate-200/60 p-4 rounded-xl space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Active Chore Compliance Logs</span>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {chores.filter(c => c.participantId === selectedEmail).length === 0 ? (
                  <span className="text-slate-400 italic block py-2">No chores logged.</span>
                ) : (
                  chores.filter(c => c.participantId === selectedEmail).map((c) => (
                    <div key={c.id} className="p-2 bg-white border border-slate-100 rounded flex justify-between items-center text-[11px]">
                      <div>
                        <span className={c.completed ? "line-through text-slate-400" : "font-semibold text-slate-700"}>{c.choreName}</span>
                        <span className="block text-[9px] text-slate-400 mt-0.5">Track: {c.programType} • Day: {c.dayOfWeek}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold ${c.completed ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'}`}>
                        {c.completed ? 'COMPLETED' : 'PENDING'}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Daily Check-In Submissions Audit */}
            <div className="md:col-span-2 bg-slate-50 border border-slate-200/60 p-4 rounded-xl space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Daily Status &amp; Mood Check-ins</span>
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {dailyCheckIns.filter(ci => ci.participantId === selectedEmail).length === 0 ? (
                  <span className="text-slate-400 italic block py-2">No daily check-ins recorded for this participant.</span>
                ) : (
                  dailyCheckIns.filter(ci => ci.participantId === selectedEmail).map((ci) => (
                    <div key={ci.id} className="p-2.5 bg-white border border-slate-200 rounded-xl space-y-1 text-[11px]">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-800">{ci.date}</span>
                          <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 text-[9px] font-bold px-1.5 py-0.2 rounded">
                            {ci.mood}
                          </span>
                          <span className="bg-slate-100 text-slate-700 text-[9px] font-bold px-1.5 py-0.2 rounded">
                            {ci.status}
                          </span>
                        </div>

                        {ci.adminReviewStatus === 'Reviewed' ? (
                          <span className="text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">✓ Reviewed</span>
                        ) : (
                          <button
                            onClick={() => handleReviewCheckIn(ci.id)}
                            className="text-[9px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-2 py-0.5 rounded cursor-pointer"
                          >
                            Mark Reviewed
                          </button>
                        )}
                      </div>

                      <p className="text-slate-600 italic">"{ci.reflections}"</p>
                      {ci.needsFollowUp && (
                        <div className="text-[9px] text-rose-600 font-bold bg-rose-50 px-1.5 py-0.5 rounded inline-block">
                          ⚠️ URGENT COUNSELOR FOLLOW-UP REQUESTED
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Resource Schedules Audit */}
            <div className="md:col-span-2 bg-slate-50 border border-slate-200/60 p-4 rounded-xl space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Reserved Bays &amp; Facility Resources</span>
              <div className="space-y-2 max-h-44 overflow-y-auto">
                {resourceSchedules.filter(rs => rs.participantId === selectedEmail).length === 0 ? (
                  <span className="text-slate-400 italic block py-2">No resource reservations booked.</span>
                ) : (
                  resourceSchedules.filter(rs => rs.participantId === selectedEmail).map((rs) => (
                    <div key={rs.id} className="p-2.5 bg-white border border-slate-200 rounded-xl space-y-1 text-[11px]">
                      <div className="flex items-center justify-between font-bold text-slate-800">
                        <span>{rs.resourceName}</span>
                        <span className="text-[9px] bg-sky-50 text-sky-800 border border-sky-200 px-1.5 py-0.2 rounded">
                          {rs.status}
                        </span>
                      </div>
                      <div className="text-slate-500 text-[10px]">
                        📅 {rs.date} • ⏱ {rs.timeSlot}
                      </div>
                      {rs.purpose && <div className="text-slate-600 italic text-[10px]">Purpose: "{rs.purpose}"</div>}
                    </div>
                  ))
                )}
              </div>
            </div>

          </div>
        ) : (
          <div className="p-6 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
            No participant selected. Please choose a participant from the select menu in the upper right.
          </div>
        )}
      </div>

      {/* POPUP: Court certified Receipt & Certificate */}
      {activeReceipt && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white border-4 border-double border-slate-800 rounded-2xl max-w-lg w-full p-8 space-y-6 shadow-2xl relative font-sans text-slate-800">
            
            {/* Watermark logo */}
            <div className="absolute inset-0 opacity-5 pointer-events-none flex items-center justify-center">
              <ShieldCheck className="h-72 w-72 text-slate-900" />
            </div>

            <div className="text-center space-y-1.5 border-b-2 border-slate-800 pb-4">
              <span className="text-[9px] uppercase tracking-widest font-bold text-slate-500 font-mono">COURT CERTIFICATE OF ATTENDANCE</span>
              <h2 className="text-lg font-bold font-serif uppercase tracking-tight">A PLACE WHERE THERE'S HOPE</h2>
              <p className="text-[10px] text-slate-400 italic">314 South Hope Street, Oakland CA • Certified Court Diversion Enclaves</p>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono">Certified Participant</span>
                  <strong className="text-slate-800 text-sm leading-relaxed">{activeReceipt.attendees?.join(', ')}</strong>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono">Certified Curriculum</span>
                  <strong className="text-slate-800 text-sm leading-relaxed">{activeReceipt.program}</strong>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono">Date of Attendance</span>
                  <strong className="text-slate-800">{activeReceipt.date}</strong>
                </div>
                <div>
                  <span className="text-[9px] uppercase font-bold text-slate-400 block font-mono">Certified Session Hours</span>
                  <strong className="text-emerald-700">{activeReceipt.hours} Hours</strong>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-[10px] space-y-1.5">
                <span className="block font-bold text-slate-700 font-mono">OFFICIAL EXPLANATORY NOTES TO THE JUDGE</span>
                <p className="text-slate-600 leading-relaxed italic">
                  "{activeReceipt.notes || "Participant has successfully presented proof of sign-in sheet, completed course workbook, and engaged actively in therapeutic diversion frameworks."}"
                </p>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 flex items-center justify-between text-xs font-mono text-slate-500">
              <div className="space-y-0.5">
                <span className="block text-[8px] uppercase font-bold text-slate-400">Authorized Signature</span>
                <span className="text-slate-800 font-serif italic">{activeReceipt.counselor}</span>
              </div>
              <div className="text-right space-y-0.5">
                <span className="block text-[8px] uppercase font-bold text-slate-400 font-mono">Official Seal</span>
                <span className="text-emerald-700 font-bold uppercase tracking-wider text-[9px] border border-emerald-600/30 px-2 py-0.5 rounded bg-emerald-50">
                  APWTH SIGNED
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors"
              >
                Dismiss Certificate
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
