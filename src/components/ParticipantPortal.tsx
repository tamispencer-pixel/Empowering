import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc, query, where, getDocs } from 'firebase/firestore';
import { 
  Calendar as CalendarIcon, Clock, CheckCircle2, AlertTriangle, Sparkles, 
  Trash2, User, Plus, Heart, Home, Briefcase, Pill, CalendarCheck, ShieldAlert, FileText,
  UserCheck, Building2
} from 'lucide-react';
import { motion } from 'motion/react';
import CaseNotes from './CaseNotes';
import DailyCheckIn from './DailyCheckIn';
import ResourceScheduler from './ResourceScheduler';

// Official APWTH certified classes
const OFFICIAL_CLASSES = [
  {
    id: "prop36-cbt",
    title: "Prop 36 Cognitive Behavioral Recovery",
    programType: "Prop 36",
    dayOfWeek: "Monday",
    startTime: "10:00",
    endTime: "12:00",
    counselor: "APWTH™ Clinical Staff"
  },
  {
    id: "anger-mgmt",
    title: "Anger Management Certified Cohort",
    programType: "Anger Management",
    dayOfWeek: "Tuesday",
    startTime: "14:00",
    endTime: "16:00",
    counselor: "Counselor James Vance"
  },
  {
    id: "dv-certified",
    title: "Domestic Violence Certified Curriculum",
    programType: "Domestic Violence",
    dayOfWeek: "Wednesday",
    startTime: "18:00",
    endTime: "20:00",
    counselor: "Counselor Maria Rodriguez"
  },
  {
    id: "parenting-chores",
    title: "12-Week Parenting Class & Chore Monitoring",
    programType: "Parenting Class",
    dayOfWeek: "Thursday",
    startTime: "13:00",
    endTime: "15:00",
    counselor: "Counselor Sarah O'Connor"
  },
  {
    id: "reentry-placement",
    title: "Re-entry Housing & Sobriety Workshop",
    programType: "Prop 36",
    dayOfWeek: "Friday",
    startTime: "11:00",
    endTime: "13:00",
    counselor: "Counselor David Chen"
  }
];

export default function ParticipantPortal() {
  const currentUser = auth.currentUser;
  const participantEmail = currentUser?.email || "anonymous.enrollee@apwth.org";
  const [participantName, setParticipantName] = useState(
    localStorage.getItem(`apwth_name_${participantEmail}`) || "Enrolled Participant"
  );
  const [isEditingName, setIsEditingName] = useState(!localStorage.getItem(`apwth_name_${participantEmail}`));

  // Real-time Firestore state
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [chores, setChores] = useState<any[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [placements, setPlacements] = useState<any[]>([]);

  // Local state for forms
  const [activeTab, setActiveTab] = useState<'daily_checkin' | 'schedule' | 'chores' | 'resource_scheduler' | 'case_notes' | 'appointments' | 'reentry'>('daily_checkin');
  const [classRegDate, setClassRegDate] = useState(new Date().toISOString().split('T')[0]);
  const [personalTitle, setPersonalTitle] = useState('');
  const [personalDate, setPersonalDate] = useState(new Date().toISOString().split('T')[0]);
  const [personalStart, setPersonalStart] = useState('09:00');
  const [personalEnd, setPersonalEnd] = useState('10:00');

  // Chore state
  const [choreTrack, setChoreTrack] = useState<'housing' | 'parenting'>('housing');
  const [customChoreName, setCustomChoreName] = useState('');

  // Appointment state
  const [apptTitle, setApptTitle] = useState('');
  const [apptCategory, setApptCategory] = useState<'Medical (Self)' | 'Medical (Kids)' | 'Job Search' | 'Job Interview'>('Medical (Self)');
  const [apptDate, setApptDate] = useState(new Date().toISOString().split('T')[0]);
  const [apptTime, setApptTime] = useState('10:00');
  const [apptNotes, setApptNotes] = useState('');

  // Warning/Conflict messages
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Subscriptions to collections
  useEffect(() => {
    if (!currentUser) return;

    // Fetch Registrations
    const qReg = query(collection(db, 'class_registrations'), where('participantId', '==', participantEmail));
    const unsubReg = onSnapshot(qReg, (snap) => {
      const data: any[] = [];
      snap.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      setRegistrations(data);
    });

    // Fetch Chores
    const qChores = query(collection(db, 'chores'), where('participantId', '==', participantEmail));
    const unsubChores = onSnapshot(qChores, (snap) => {
      const data: any[] = [];
      snap.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      setChores(data);
    });

    // Fetch Appointments
    const qAppt = query(collection(db, 'appointments'), where('participantId', '==', participantEmail));
    const unsubAppt = onSnapshot(qAppt, (snap) => {
      const data: any[] = [];
      snap.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      setAppointments(data);
    });

    // Fetch Placements
    const qPlacements = query(collection(db, 'rental_placements'), where('participantId', '==', participantEmail));
    const unsubPlacements = onSnapshot(qPlacements, (snap) => {
      const data: any[] = [];
      snap.forEach(doc => data.push({ id: doc.id, ...doc.data() }));
      setPlacements(data);
    });

    return () => {
      unsubReg();
      unsubChores();
      unsubAppt();
      unsubPlacements();
    };
  }, [currentUser, participantEmail]);

  // Save name
  const handleSaveName = () => {
    if (participantName.trim()) {
      localStorage.setItem(`apwth_name_${participantEmail}`, participantName);
      setIsEditingName(false);
    }
  };

  // Helper to parse HH:MM to numerical minutes for collision checks
  const timeToMinutes = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };

  // Check for calendar overlaps
  const checkOverlapConflict = (date: string, startTime: string, endTime: string, label: string) => {
    const targetStart = timeToMinutes(startTime);
    const targetEnd = timeToMinutes(endTime);

    for (const reg of registrations) {
      if (reg.date === date) {
        const regStart = timeToMinutes(reg.startTime);
        const regEnd = timeToMinutes(reg.endTime);

        // Overlap formula: (startA < endB) && (endA > startB)
        if (targetStart < regEnd && targetEnd > regStart) {
          return `Overlapping Conflict! This matches an existing item: "${reg.title}" scheduled on ${reg.date} from ${reg.startTime} to ${reg.endTime}. Please select a non-overlapping time range.`;
        }
      }
    }
    return null;
  };

  // Handle Registering for an Official Certified Class
  const handleRegisterClass = async (classId: string) => {
    setConflictError(null);
    setSuccessMsg(null);

    const targetClass = OFFICIAL_CLASSES.find(c => c.id === classId);
    if (!targetClass) return;

    // We register for classRegDate. Let's make sure classRegDate is a valid day of week corresponding to the class schedule
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const selectedDateObj = new Date(classRegDate + 'T00:00:00');
    const dayName = days[selectedDateObj.getDay()];

    if (dayName !== targetClass.dayOfWeek) {
      setConflictError(`The selected date ${classRegDate} is a ${dayName}, but this certified class is only offered on ${targetClass.dayOfWeek}s. Please pick a correct day.`);
      return;
    }

    const conflict = checkOverlapConflict(classRegDate, targetClass.startTime, targetClass.endTime, targetClass.title);
    if (conflict) {
      setConflictError(conflict);
      return;
    }

    try {
      const payload = {
        participantId: participantEmail,
        participantName: participantName,
        title: targetClass.title,
        date: classRegDate,
        startTime: targetClass.startTime,
        endTime: targetClass.endTime,
        isPersonal: false,
        counselorName: targetClass.counselor,
        programType: targetClass.programType,
        status: 'Scheduled'
      };

      await addDoc(collection(db, 'class_registrations'), payload);
      setSuccessMsg(`Successfully registered for certified class: "${targetClass.title}" on ${classRegDate}.`);
    } catch (err: any) {
      console.error(err);
      setConflictError("Failed to save class registration to database.");
    }
  };

  // Handle adding a Personal Calendar Event
  const handleAddPersonalEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError(null);
    setSuccessMsg(null);

    if (!personalTitle.trim()) {
      setConflictError("Please provide an event title.");
      return;
    }

    const startMin = timeToMinutes(personalStart);
    const endMin = timeToMinutes(personalEnd);
    if (startMin >= endMin) {
      setConflictError("Event end time must be after the start time.");
      return;
    }

    const conflict = checkOverlapConflict(personalDate, personalStart, personalEnd, personalTitle);
    if (conflict) {
      setConflictError(conflict);
      return;
    }

    try {
      const payload = {
        participantId: participantEmail,
        participantName: participantName,
        title: `[Personal] ${personalTitle}`,
        date: personalDate,
        startTime: personalStart,
        endTime: personalEnd,
        isPersonal: true,
        counselorName: "",
        programType: "Personal Schedule",
        status: "Scheduled"
      };

      await addDoc(collection(db, 'class_registrations'), payload);
      setPersonalTitle('');
      setSuccessMsg(`Personal conflict event "${personalTitle}" added to schedule.`);
    } catch (err: any) {
      console.error(err);
      setConflictError("Failed to save personal event.");
    }
  };

  // Handle deleting scheduling item
  const handleDeleteReg = async (id: string) => {
    if (confirm("Delete this event from your calendar?")) {
      try {
        await deleteDoc(doc(db, 'class_registrations', id));
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Chores logic
  const defaultChores = {
    housing: [
      "Common Room sanitation audit",
      "Assigned kitchen clean-up duty",
      "Personal living space structure inspection",
      "Curfew Check-in (9:00 PM)",
      "Recycling and waste dispatch"
    ],
    parenting: [
      "Review Homework Module & Bedtime Schedule",
      "Cooperative positive-reinforcement check",
      "Child play area tidiness and structure",
      "Daily reading time (minimum 20 minutes)",
      "Co-parenting boundaries dialogue log"
    ]
  };

  const handleToggleChore = async (chore: any) => {
    try {
      const docRef = doc(db, 'chores', chore.id);
      await updateDoc(docRef, {
        completed: !chore.completed,
        completedAt: !chore.completed ? new Date().toISOString() : ""
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddChore = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameToUse = customChoreName.trim();
    if (!nameToUse) return;

    try {
      const payload = {
        participantId: participantEmail,
        participantName,
        choreName: nameToUse,
        dayOfWeek: new Date().toLocaleDateString('en-US', { weekday: 'long' }),
        programType: choreTrack === 'housing' ? 'Housing 12-Weeks' : 'Parenting Class',
        completed: false,
        completedAt: "",
        weekNumber: 1
      };
      await addDoc(collection(db, 'chores'), payload);
      setCustomChoreName('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetDefaultChores = async () => {
    const trackLabel = choreTrack === 'housing' ? 'Housing 12-Weeks' : 'Parenting Class';
    const list = choreTrack === 'housing' ? defaultChores.housing : defaultChores.parenting;
    const dayNow = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    try {
      for (const item of list) {
        // Simple search to prevent adding duplicate daily chores
        const exists = chores.some(c => c.choreName === item && c.programType === trackLabel);
        if (!exists) {
          await addDoc(collection(db, 'chores'), {
            participantId: participantEmail,
            participantName,
            choreName: item,
            dayOfWeek: dayNow,
            programType: trackLabel,
            completed: false,
            completedAt: "",
            weekNumber: 1
          });
        }
      }
      setSuccessMsg("Default structured chores populated!");
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteChore = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'chores', id));
    } catch (err) {
      console.error(err);
    }
  };

  // Add Appointment
  const handleAddAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apptTitle.trim()) return;

    try {
      const payload = {
        participantId: participantEmail,
        participantName,
        title: apptTitle.trim(),
        category: apptCategory,
        date: apptDate,
        time: apptTime,
        notes: apptNotes.trim(),
        status: 'Scheduled'
      };

      await addDoc(collection(db, 'appointments'), payload);
      setApptTitle('');
      setApptNotes('');
      setSuccessMsg("Appointment registered successfully!");
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAppt = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'appointments', id));
    } catch (err) {
      console.error(err);
    }
  };

  // Auto-add housing placement mock if none exists, to let them view
  const triggerSelfRentPlacement = async () => {
    try {
      const payload = {
        participantId: participantEmail,
        participantName,
        houseAddress: "Hope Re-entry House Alpha, Room 3B",
        status: "Active Renting",
        rentAmount: 450,
        entryDate: "2026-06-01",
        exitDate: "2026-08-31",
        alcoholProgramDetails: "Alcohol Recovery Support Cohort • Meets Fridays at 7 PM",
        notes: "Excellent compliance. Enrolled in 12-week intensive re-entry program."
      };
      await addDoc(collection(db, 'rental_placements'), payload);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-5xl mx-auto px-4 md:px-0">
      {/* Participant Header Box */}
      <div className="bg-gradient-to-r from-emerald-800 to-teal-900 text-white rounded-3xl p-6 md:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none transform translate-x-12 -translate-y-6">
          <CalendarIcon className="h-64 w-64 text-white" />
        </div>
        
        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-3">
            <img
              src="/apwth_heart_logo.png"
              alt="A Place Where There's Hope"
              className="h-10 w-10 object-contain rounded-xl p-0.5 bg-white shadow-sm"
            />
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase font-bold tracking-widest text-emerald-300 bg-emerald-950/40 border border-emerald-500/20 px-3 py-1 rounded-full font-mono">
              🛡️ Confidential Participant Portal
            </span>
          </div>
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              {isEditingName ? (
                <div className="flex items-center gap-2 max-w-sm">
                  <input
                    type="text"
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    className="px-3 py-1.5 text-slate-800 text-sm border-none rounded-lg focus:ring-2 focus:ring-emerald-400 bg-white"
                    placeholder="Enter your name"
                  />
                  <button 
                    onClick={handleSaveName}
                    className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 font-bold text-xs rounded-lg text-white"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl md:text-3xl font-extrabold font-sans tracking-tight">
                    Welcome back, {participantName}
                  </h1>
                  <button 
                    onClick={() => setIsEditingName(true)}
                    className="text-xs text-emerald-300 hover:text-emerald-200 underline"
                  >
                    (Rename)
                  </button>
                </div>
              )}
              <p className="text-xs text-emerald-100 font-sans">
                Confidential enrolee file linked to: <strong className="font-semibold">{participantEmail}</strong>
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-2 bg-emerald-950/30 px-4 py-2 border border-emerald-700/30 rounded-xl">
              <User className="h-5 w-5 text-emerald-300" />
              <div className="text-left font-mono">
                <span className="block text-[9px] text-emerald-400 uppercase font-bold">Portal Node ID</span>
                <span className="text-[10px] font-semibold text-emerald-200">{currentUser?.uid.substring(0, 10)}...</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Notifications and Alerts */}
      {conflictError && (
        <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-2xl flex gap-3 animate-bounce">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-bold block">Calendar Overlap Blocked</span>
            <p className="mt-1 text-red-700">{conflictError}</p>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-2xl flex gap-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-bold block">Operation Completed</span>
            <p className="mt-0.5 text-emerald-700">{successMsg}</p>
          </div>
        </div>
      )}

      {/* Tab Selectors */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-1.5">
        <button
          onClick={() => { setActiveTab('daily_checkin'); setConflictError(null); setSuccessMsg(null); }}
          className={`px-4 py-2.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'daily_checkin' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          <UserCheck className="h-4 w-4 text-emerald-300" />
          <span>Daily Check-In</span>
        </button>

        <button
          onClick={() => { setActiveTab('schedule'); setConflictError(null); setSuccessMsg(null); }}
          className={`px-4 py-2.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'schedule' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          <CalendarIcon className="h-4 w-4" />
          <span>Schedules &amp; Overlap Check</span>
        </button>

        <button
          onClick={() => { setActiveTab('resource_scheduler'); setConflictError(null); setSuccessMsg(null); }}
          className={`px-4 py-2.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'resource_scheduler' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          <Building2 className="h-4 w-4 text-sky-300" />
          <span>Resource &amp; Bay Scheduling</span>
        </button>

        <button
          onClick={() => { setActiveTab('chores'); setConflictError(null); setSuccessMsg(null); }}
          className={`px-4 py-2.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'chores' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          <CheckCircle2 className="h-4 w-4" />
          <span>Housing &amp; Parenting Chores</span>
        </button>

        <button
          onClick={() => { setActiveTab('case_notes'); setConflictError(null); setSuccessMsg(null); }}
          className={`px-4 py-2.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'case_notes' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          <FileText className="h-4 w-4 text-amber-300" />
          <span>Counselor Case Notes</span>
        </button>

        <button
          onClick={() => { setActiveTab('appointments'); setConflictError(null); setSuccessMsg(null); }}
          className={`px-4 py-2.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'appointments' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          <Heart className="h-4 w-4" />
          <span>Medical &amp; Job search Logs</span>
        </button>

        <button
          onClick={() => { setActiveTab('reentry'); setConflictError(null); setSuccessMsg(null); }}
          className={`px-4 py-2.5 text-xs font-bold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer ${activeTab === 'reentry' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          <Home className="h-4 w-4" />
          <span>Prop 36 Housing Re-entry</span>
        </button>
      </div>

      {/* Tab Contents */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm min-h-96">
        
        {/* DAILY CHECK-IN TAB */}
        {activeTab === 'daily_checkin' && (
          <DailyCheckIn participantEmail={participantEmail} participantName={participantName} />
        )}

        {/* RESOURCE & BAY SCHEDULING TAB */}
        {activeTab === 'resource_scheduler' && (
          <ResourceScheduler participantEmail={participantEmail} participantName={participantName} />
        )}

        {/* SCHEDULE / CALENDAR TAB */}
        {activeTab === 'schedule' && (
          <div className="space-y-8">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-800 tracking-tight">Interactive Calendar Scheduler</h2>
              <p className="text-xs text-slate-500 mt-1">
                Register for official court certified classes and log your personal schedule to prevent time conflicts automatically.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column: Register Classes & Add conflicts */}
              <div className="lg:col-span-1 space-y-6">
                
                {/* 1. Register Certified Class */}
                <div className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <CalendarCheck className="h-4 w-4 text-emerald-600" />
                    Register for Certified Class
                  </h3>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Select Session Date</label>
                      <input
                        type="date"
                        value={classRegDate}
                        onChange={(e) => setClassRegDate(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>

                    <div className="space-y-2 pt-2">
                      {OFFICIAL_CLASSES.map((cls) => (
                        <div 
                          key={cls.id}
                          className="p-3 bg-white border border-slate-200 rounded-xl text-left space-y-2 hover:border-emerald-500 transition-colors"
                        >
                          <div className="flex justify-between items-start">
                            <span className="text-[9px] font-bold uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-mono">
                              {cls.programType}
                            </span>
                            <span className="text-[9px] text-slate-400 font-bold">{cls.dayOfWeek}s</span>
                          </div>
                          <h4 className="text-xs font-bold text-slate-800">{cls.title}</h4>
                          <p className="text-[10px] text-slate-500 font-mono">Time: {cls.startTime} - {cls.endTime}</p>
                          <p className="text-[9px] text-slate-400">Counselor: {cls.counselor}</p>
                          <button
                            onClick={() => handleRegisterClass(cls.id)}
                            className="w-full py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            Register
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 2. Add Personal Conflict Event */}
                <form onSubmit={handleAddPersonalEvent} className="bg-white border border-slate-200 p-5 rounded-2xl space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Plus className="h-4 w-4 text-indigo-600" />
                    Add Personal Event / Conflict
                  </h3>
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    Prevent classes from overlapping with job interviews, childcare, or doctor schedules.
                  </p>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Personal Event Title</label>
                      <input
                        type="text"
                        value={personalTitle}
                        onChange={(e) => setPersonalTitle(e.target.value)}
                        placeholder="e.g. Work Shift, Dentist, Custody hearing"
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Date</label>
                      <input
                        type="date"
                        value={personalDate}
                        onChange={(e) => setPersonalDate(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Start Time</label>
                        <input
                          type="time"
                          value={personalStart}
                          onChange={(e) => setPersonalStart(e.target.value)}
                          className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">End Time</label>
                        <input
                          type="time"
                          value={personalEnd}
                          onChange={(e) => setPersonalEnd(e.target.value)}
                          className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors"
                    >
                      Add Event
                    </button>
                  </div>
                </form>

              </div>

              {/* Right Column: Calendar entries list */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Your Registered Schedule</h3>

                {registrations.length === 0 ? (
                  <div className="p-12 border-2 border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs">
                    No classes or events on your calendar yet. Choose classes on the left to sign up.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {registrations.map((reg) => (
                      <div 
                        key={reg.id} 
                        className={`p-4 rounded-2xl border flex items-center justify-between gap-4 transition-all hover:shadow-sm ${reg.isPersonal ? 'bg-indigo-50/40 border-indigo-100' : 'bg-emerald-50/40 border-emerald-100'}`}
                      >
                        <div className="flex gap-3">
                          <div className={`p-2 rounded-xl shrink-0 ${reg.isPersonal ? 'bg-indigo-100/60 text-indigo-700' : 'bg-emerald-100/60 text-emerald-700'}`}>
                            {reg.isPersonal ? <Clock className="h-4.5 w-4.5" /> : <CalendarIcon className="h-4.5 w-4.5" />}
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                              {reg.title}
                              {!reg.isPersonal && (
                                <span className="inline-flex text-[9px] uppercase font-mono tracking-wider text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full font-bold">
                                  Certified
                                </span>
                              )}
                            </h4>
                            <div className="text-[10px] text-slate-500 flex flex-wrap gap-x-3 gap-y-1 mt-1 font-mono">
                              <span>Date: <strong>{reg.date}</strong></span>
                              <span>Time: <strong>{reg.startTime} - {reg.endTime}</strong></span>
                              {reg.counselorName && <span>Counselor: <strong>{reg.counselorName}</strong></span>}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteReg(reg.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg cursor-pointer transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* CHORES TAB */}
        {activeTab === 'chores' && (
          <div className="space-y-8 animate-fade-in">
            <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800 tracking-tight">Structured Monitored Chores</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Compliance tracking for the 12-Week Housing Efficiency program &amp; Parenting classes daily structures.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setChoreTrack('housing')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${choreTrack === 'housing' ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                >
                  Housing 12-Weeks Chores
                </button>
                <button
                  onClick={() => setChoreTrack('parenting')}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${choreTrack === 'parenting' ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                >
                  Parenting Class Daily Chores
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Form & Setup on Left */}
              <div className="lg:col-span-1 space-y-6">
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Chore Workspace
                  </h3>
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    Confirm complete tasks below. Counselors review these daily in the administrative database to award completion certificates.
                  </p>

                  <button
                    onClick={handleResetDefaultChores}
                    className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold cursor-pointer transition-colors"
                  >
                    Populate Official Chores Tracker
                  </button>

                  <form onSubmit={handleAddChore} className="pt-2 border-t border-slate-200 space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Add Specific Chore / Daily Goal</label>
                      <input
                        type="text"
                        value={customChoreName}
                        onChange={(e) => setCustomChoreName(e.target.value)}
                        placeholder="e.g. Complete parenting workbook module 2"
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors"
                    >
                      Add Custom Chore
                    </button>
                  </form>
                </div>
              </div>

              {/* Chores list on Right */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Daily Chores &amp; Progress (Track: {choreTrack === 'housing' ? 'Housing 12-Weeks' : 'Parenting Class'})
                </h3>

                {chores.filter(c => c.programType === (choreTrack === 'housing' ? 'Housing 12-Weeks' : 'Parenting Class')).length === 0 ? (
                  <div className="p-12 border-2 border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs">
                    No tasks loaded for this program track. Click "Populate Official Chores" on the left to start.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {chores
                      .filter(c => c.programType === (choreTrack === 'housing' ? 'Housing 12-Weeks' : 'Parenting Class'))
                      .map((chore) => (
                        <div 
                          key={chore.id}
                          className={`p-4 border rounded-2xl flex items-center justify-between gap-4 transition-all ${chore.completed ? 'bg-emerald-50/20 border-emerald-100' : 'bg-white border-slate-200'}`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={chore.completed}
                              onChange={() => handleToggleChore(chore)}
                              className="h-4.5 w-4.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
                            />
                            <div>
                              <span className={`text-xs font-semibold ${chore.completed ? 'line-through text-slate-400 font-normal' : 'text-slate-800'}`}>
                                {chore.choreName}
                              </span>
                              <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5 font-mono">
                                <span>Day: <strong>{chore.dayOfWeek}</strong></span>
                                {chore.completedAt && (
                                  <span className="text-emerald-600 font-bold">
                                    Completed at {new Date(chore.completedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => handleDeleteChore(chore.id)}
                            className="p-1 text-slate-300 hover:text-red-500 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* COUNSELOR CASE NOTES TAB */}
        {activeTab === 'case_notes' && (
          <CaseNotes participantEmail={participantEmail} participantName={participantName} />
        )}

        {/* APPOINTMENTS TAB */}
        {activeTab === 'appointments' && (
          <div className="space-y-8 animate-fade-in">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-800 tracking-tight">Medical appointments &amp; Job search Logs</h2>
              <p className="text-xs text-slate-500 mt-1">
                Keep up with medical consults (for yourself and children) as well as job interviews and active job searches to report compliance to peer supporters.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Add form */}
              <div className="lg:col-span-1">
                <form onSubmit={handleAddAppointment} className="bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Plus className="h-4 w-4 text-emerald-600" />
                    Add Medical or Job Event
                  </h3>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Appointment / Interview Title</label>
                      <input
                        type="text"
                        value={apptTitle}
                        onChange={(e) => setApptTitle(e.target.value)}
                        placeholder="e.g. Kaiser Pediatrician, Corporate Job Interview"
                        required
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Category</label>
                      <select
                        value={apptCategory}
                        onChange={(e) => setApptCategory(e.target.value as any)}
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="Medical (Self)">Medical (Self)</option>
                        <option value="Medical (Kids)">Medical (Kids)</option>
                        <option value="Job Interview">Job Interview</option>
                        <option value="Job Search">Job Search Log</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Date</label>
                        <input
                          type="date"
                          value={apptDate}
                          onChange={(e) => setApptDate(e.target.value)}
                          className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Time</label>
                        <input
                          type="time"
                          value={apptTime}
                          onChange={(e) => setApptTime(e.target.value)}
                          className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Notes / Reminders</label>
                      <textarea
                        value={apptNotes}
                        onChange={(e) => setApptNotes(e.target.value)}
                        placeholder="Location, requirements, peer checklist info..."
                        rows={3}
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white resize-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors"
                    >
                      Log Appointment
                    </button>
                  </div>
                </form>
              </div>

              {/* Display list */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Current Logged Events</h3>

                {appointments.length === 0 ? (
                  <div className="p-12 border-2 border-dashed border-slate-200 rounded-2xl text-center text-slate-400 text-xs">
                    No appointments logged yet. Add medical appointments or job searches on the left.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {appointments.map((appt) => (
                      <div 
                        key={appt.id}
                        className="p-4 bg-white border border-slate-200 rounded-2xl flex items-start justify-between gap-4 shadow-sm hover:shadow-md transition-shadow"
                      >
                        <div className="flex gap-3">
                          <div className={`p-2.5 rounded-xl shrink-0 ${
                            appt.category.includes('Medical') ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-blue-50 text-blue-600 border border-blue-100'
                          }`}>
                            {appt.category.includes('Medical') ? <Pill className="h-4.5 w-4.5" /> : <Briefcase className="h-4.5 w-4.5" />}
                          </div>
                          <div>
                            <span className={`inline-flex text-[8px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full font-mono mb-1 ${
                              appt.category === 'Medical (Self)' ? 'bg-rose-50 text-rose-700' :
                              appt.category === 'Medical (Kids)' ? 'bg-amber-50 text-amber-700' :
                              appt.category === 'Job Interview' ? 'bg-emerald-50 text-emerald-700' :
                              'bg-indigo-50 text-indigo-700'
                            }`}>
                              {appt.category}
                            </span>
                            <h4 className="text-xs font-bold text-slate-800">{appt.title}</h4>
                            <div className="text-[10px] text-slate-400 flex gap-3 mt-1 font-mono">
                              <span>Date: <strong>{appt.date}</strong></span>
                              <span>Time: <strong>{appt.time}</strong></span>
                            </div>
                            {appt.notes && (
                              <p className="text-[10px] text-slate-600 mt-2 bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
                                "{appt.notes}"
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          onClick={() => handleDeleteAppt(appt.id)}
                          className="p-1 text-slate-300 hover:text-red-500 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* REENTRY & PLACEMENT TAB */}
        {activeTab === 'reentry' && (
          <div className="space-y-8 animate-fade-in">
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-800 tracking-tight">Prop 36 Housing, Re-entry &amp; Alcohol Program</h2>
              <p className="text-xs text-slate-500 mt-1">
                Monitored re-entry program pathways including secure housing placements, alcohol program tracking, and exit progress reporting.
              </p>
            </div>

            {placements.length === 0 ? (
              <div className="p-12 border-2 border-dashed border-slate-200 rounded-3xl text-center space-y-4 max-w-lg mx-auto">
                <Home className="h-10 w-10 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500">
                  No active re-entry home or rental placement profile found for your participant account in this portal database session.
                </p>
                <button
                  onClick={triggerSelfRentPlacement}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer shadow-sm transition-colors"
                >
                  Request / Populate Active Re-entry Home Placement Profile
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* Placement Details Card */}
                <div className="md:col-span-2 bg-slate-50 border border-slate-200 p-6 rounded-3xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                      <Home className="h-4.5 w-4.5 text-emerald-600" />
                      Active Home Rental Placement
                    </h3>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-extrabold px-2.5 py-1 rounded-full uppercase">
                      {placements[0].status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-sans text-slate-600">
                    <div>
                      <span className="block text-[9px] uppercase font-bold text-slate-400">Housing Location Address</span>
                      <strong className="text-slate-800 text-sm">{placements[0].houseAddress}</strong>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase font-bold text-slate-400">Assigned Cohort Rent Amount</span>
                      <strong className="text-slate-800 text-sm">${placements[0].rentAmount} / Month</strong>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase font-bold text-slate-400">Placement Date Entry</span>
                      <strong className="text-slate-800">{placements[0].entryDate}</strong>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase font-bold text-slate-400">Estimated Exit date</span>
                      <strong className="text-slate-800">{placements[0].exitDate}</strong>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 p-4 rounded-2xl text-xs space-y-2 mt-4">
                    <span className="block text-[10px] font-bold text-emerald-700 uppercase">Alcohol &amp; Substance Support Program Details</span>
                    <p className="text-slate-600 leading-relaxed italic">
                      "{placements[0].alcoholProgramDetails}"
                    </p>
                  </div>
                </div>

                {/* Milestones Card */}
                <div className="bg-white border border-slate-200 p-6 rounded-3xl space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Re-entry exit milestones</h3>
                  
                  <div className="space-y-3 pt-2">
                    <div className="flex items-start gap-2.5 text-xs text-slate-600">
                      <span className="text-emerald-500 font-bold shrink-0">✓</span>
                      <div>
                        <span className="font-bold text-slate-800 block">Alcohol Cohort Verified</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Meets Fridays at 7:00 PM</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 text-xs text-slate-600">
                      <span className="text-emerald-500 font-bold shrink-0">✓</span>
                      <div>
                        <span className="font-bold text-slate-800 block">Structured Chores Logged</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Housing 12-week efficiency track</span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 text-xs text-slate-400 border-t border-slate-100 pt-3">
                      <span className="text-slate-300 font-bold shrink-0">○</span>
                      <div>
                        <span className="font-bold text-slate-600 block">30-Day Judicial Update</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Status report to the Judge</span>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            )}

          </div>
        )}

      </div>

    </div>
  );
}
