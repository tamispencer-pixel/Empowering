import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import { 
  listCalendarEvents, createCalendarEvent, getWorkspaceAccessToken, signInWithGoogleWorkspace 
} from '../lib/googleWorkspace';
import { 
  Calendar as CalendarIcon, Clock, Video, Plus, RefreshCw, CheckCircle2, 
  AlertTriangle, ExternalLink, Youtube, Sparkles, Filter, Trash2, Edit,
  ShieldCheck, MapPin, Tag, FileText, Globe, Play, Link, Users
} from 'lucide-react';
import { BRAND } from '../constants/branding';

export interface ProgramEvent {
  id: string;
  title: string;
  program: 'Prop 36' | 'Anger Management' | 'Domestic Violence' | 'Parenting Class' | 'Workshop' | 'Deadline';
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  locationOrZoom?: string;
  videoUrl?: string; // YouTube or GoDaddy video link
  description?: string;
  status: 'Upcoming' | 'In Progress' | 'Completed' | 'Deadline';
  googleCalendarEventId?: string;
  syncedToGoogle?: boolean;
  createdBy: string;
  createdAt: string;
}

export default function ProgramCalendar() {
  const [events, setEvents] = useState<ProgramEvent[]>([]);
  const [googleEvents, setGoogleEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingGoogle, setSyncingGoogle] = useState(false);
  const [googleConnected, setGoogleConnected] = useState(false);
  const [activeView, setActiveView] = useState<'agenda' | 'month' | 'video_setup'>('agenda');

  // Filters
  const [selectedProgram, setSelectedProgram] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Modal / Form state for adding new session
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [program, setProgram] = useState<ProgramEvent['program']>('Prop 36');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:30');
  const [locationOrZoom, setLocationOrZoom] = useState('https://zoom.us/j/apwth-session');
  const [videoUrl, setVideoUrl] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProgramEvent['status']>('Upcoming');
  const [autoSyncGoogle, setAutoSyncGoogle] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const currentUser = auth.currentUser;

  // Real-time listener for Firestore program events
  useEffect(() => {
    const q = query(collection(db, 'program_calendar_events'), orderBy('date', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: ProgramEvent[] = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as ProgramEvent);
      });
      setEvents(data);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching program calendar events:", error);
      setLoading(false);
    });

    // Check Google Token
    if (getWorkspaceAccessToken()) {
      setGoogleConnected(true);
      fetchGoogleCalendarEvents();
    }

    return () => unsubscribe();
  }, []);

  const fetchGoogleCalendarEvents = async () => {
    setSyncingGoogle(true);
    try {
      const res = await listCalendarEvents();
      if (res && res.items) {
        setGoogleEvents(res.items);
      }
    } catch (err) {
      console.error("Google Calendar fetch error:", err);
    } finally {
      setSyncingGoogle(false);
    }
  };

  const handleConnectGoogle = async () => {
    setErrorMsg(null);
    try {
      const res = await signInWithGoogleWorkspace();
      if (res) {
        setGoogleConnected(true);
        fetchGoogleCalendarEvents();
        setFeedback(`Connected to Google Calendar (${res.user.email || 'Authorized Google Account'})`);
        setTimeout(() => setFeedback(null), 3500);
      }
    } catch (err: any) {
      setErrorMsg("Google Workspace authentication failed: " + err.message);
    }
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!title || !date) {
      setErrorMsg("Please enter an event title and date.");
      return;
    }

    setSubmitting(true);
    let googleEventId = '';
    let synced = false;

    // Optional Google Calendar Sync
    if (autoSyncGoogle && getWorkspaceAccessToken()) {
      try {
        const startISO = `${date}T${startTime}:00Z`;
        const endISO = `${date}T${endTime}:00Z`;
        const gRes = await createCalendarEvent({
          summary: `[${program}] ${title}`,
          description: `${description}\n\nZoom/Location: ${locationOrZoom}\nVideo Prep: ${videoUrl}`,
          startTime: startISO,
          endTime: endISO
        });
        if (gRes && gRes.id) {
          googleEventId = gRes.id;
          synced = true;
        }
      } catch (err) {
        console.warn("Could not sync directly to Google Calendar:", err);
      }
    }

    const newEvent = {
      title,
      program,
      date,
      startTime,
      endTime,
      locationOrZoom,
      videoUrl,
      description,
      status,
      googleCalendarEventId: googleEventId,
      syncedToGoogle: synced,
      createdBy: currentUser?.email || 'Executive Director',
      createdAt: new Date().toISOString()
    };

    try {
      await addDoc(collection(db, 'program_calendar_events'), newEvent);
      setShowAddModal(false);
      resetForm();
      setFeedback("Program session & deadline added successfully!");
      setTimeout(() => setFeedback(null), 3000);
      if (googleConnected) fetchGoogleCalendarEvents();
    } catch (err) {
      console.error("Error saving event:", err);
      setErrorMsg("Failed to save event to database. Please confirm you are signed in.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setProgram('Prop 36');
    setDate(new Date().toISOString().split('T')[0]);
    setStartTime('10:00');
    setEndTime('11:30');
    setLocationOrZoom('https://zoom.us/j/apwth-session');
    setVideoUrl('');
    setDescription('');
    setStatus('Upcoming');
  };

  const handleDeleteEvent = (id: string) => {
    setPendingDeleteId(id);
  };

  const confirmDeleteEvent = async () => {
    if (!pendingDeleteId) return;
    try {
      await deleteDoc(doc(db, 'program_calendar_events', pendingDeleteId));
      setFeedback("Program session removed.");
      setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      console.error("Error deleting event:", err);
      setErrorMsg("Could not delete program session. Check permissions.");
    } finally {
      setPendingDeleteId(null);
    }
  };

  const handleSyncSingleToGoogle = async (evt: ProgramEvent) => {
    setErrorMsg(null);
    if (!getWorkspaceAccessToken()) {
      await handleConnectGoogle();
      if (!getWorkspaceAccessToken()) return;
    }

    try {
      const startISO = `${evt.date}T${evt.startTime}:00Z`;
      const endISO = `${evt.date}T${evt.endTime}:00Z`;
      const gRes = await createCalendarEvent({
        summary: `[${evt.program}] ${evt.title}`,
        description: `${evt.description || ''}\n\nZoom/Location: ${evt.locationOrZoom || 'N/A'}\nVideo Prep: ${evt.videoUrl || 'N/A'}`,
        startTime: startISO,
        endTime: endISO
      });

      if (gRes && gRes.id) {
        await updateDoc(doc(db, 'program_calendar_events', evt.id), {
          syncedToGoogle: true,
          googleCalendarEventId: gRes.id
        });
        setFeedback(`Synced "${evt.title}" to Google Calendar!`);
        setTimeout(() => setFeedback(null), 3000);
        fetchGoogleCalendarEvents();
      }
    } catch (err: any) {
      setErrorMsg("Failed to sync event to Google Calendar: " + err.message);
    }
  };

  const filteredEvents = events.filter(evt => {
    const matchesProgram = selectedProgram === 'all' || evt.program === selectedProgram;
    const matchesSearch = 
      evt.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (evt.description && evt.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
      evt.date.includes(searchTerm);
    return matchesProgram && matchesSearch;
  });

  const getProgramBadge = (prog: ProgramEvent['program']) => {
    switch (prog) {
      case 'Prop 36':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Anger Management':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Domestic Violence':
        return 'bg-rose-100 text-rose-800 border-rose-200';
      case 'Parenting Class':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Workshop':
        return 'bg-sky-100 text-sky-800 border-sky-200';
      case 'Deadline':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 block">
            {BRAND.name} ({BRAND.acronym}) · {BRAND.founder} · Est. {BRAND.foundedYear} · NPI# {BRAND.identifiers.npi}
          </span>
          <h1 className="text-2xl font-bold font-sans text-slate-800 tracking-tight flex items-center gap-2 mt-0.5">
            <CalendarIcon className="h-6 w-6 text-emerald-600" />
            Program Calendar &amp; Zoom Video Sync
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage upcoming multi-city program sessions, court compliance deadlines, Zoom links, and YouTube (@walflower7) video prep.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!googleConnected ? (
            <button
              onClick={handleConnectGoogle}
              className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>Connect Google Calendar</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-lg flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Google Calendar Live
              </span>
              <button
                onClick={fetchGoogleCalendarEvents}
                disabled={syncingGoogle}
                className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium cursor-pointer transition-colors"
                title="Refresh Google Calendar events"
              >
                <RefreshCw className={`h-4 w-4 ${syncingGoogle ? 'animate-spin' : ''}`} />
              </button>
            </div>
          )}

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Schedule Program Session</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex items-center gap-2 text-xs font-bold animate-fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-center justify-between gap-2 text-xs font-semibold animate-fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-rose-600 hover:underline font-bold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveView('agenda')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeView === 'agenda'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>Program Sessions Agenda ({events.length})</span>
          </button>

          <button
            onClick={() => setActiveView('video_setup')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
              activeView === 'video_setup'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Youtube className="h-4 w-4" />
            <span>Zoom &amp; YouTube Video Setup Guide</span>
          </button>
        </div>

        <div className="text-xs font-bold text-slate-500 hidden sm:block">
          Account: <span className="font-mono text-slate-800">{currentUser?.email || 'Executive Director'}</span>
        </div>
      </div>

      {/* Main View Area */}
      {activeView === 'video_setup' ? (
        /* Zoom, GoDaddy & YouTube Ads / Video Prep Hub */
        <div className="space-y-6">
          <div className="bg-slate-900 text-white p-6 rounded-2xl space-y-4 border border-slate-800 shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-rose-400 bg-rose-950 px-2.5 py-1 rounded-full border border-rose-800">
                ADMINISTRATIVE VIDEO &amp; ZOOM SYNC
              </span>
              <span className="text-xs text-slate-400 font-mono">{currentUser?.email || 'Executive Director'}</span>
            </div>
            <h2 className="text-lg font-bold">Zoom Meeting &amp; YouTube Partner Video Readiness Guide</h2>
            <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
              Follow these verified steps to prepare your Zoom class links, attach instructional videos hosted on GoDaddy or YouTube, and configure YouTube Creator Partner links to run ads or feature sponsored videos for your programs.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Step 1: Zoom Session Link Setup */}
            <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-sky-700 font-bold text-sm">
                <Video className="h-5 w-5" />
                <h3>1. Zoom Session &amp; Webinar Setup</h3>
              </div>
              <p className="text-xs text-slate-600">
                When scheduling a program session (Prop 36, Anger Management, Domestic Violence), attach the recurring Zoom meeting link in the location field so participants can launch it directly from the calendar.
              </p>
              <div className="bg-sky-50 border border-sky-200 p-3 rounded-xl text-xs text-sky-900 space-y-1 font-mono">
                <div>Standard Zoom URL Format:</div>
                <div className="font-bold">https://zoom.us/j/9876543210?pwd=apwth</div>
              </div>
            </div>

            {/* Step 2: YouTube Creator / Ads Linking */}
            <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
                <Youtube className="h-5 w-5" />
                <h3>2. YouTube &amp; Google Ads Account Linking</h3>
              </div>
              <p className="text-xs text-slate-600">
                Link your APWTH YouTube channel or video creators to your authorized Google Ads account to enable organic view tracking, custom remarketing segments, and video ads.
              </p>
              <ul className="text-xs text-slate-600 space-y-1.5 list-disc pl-4">
                <li>Log in to <strong>YouTube Studio</strong> using your Executive Director Google account.</li>
                <li>Navigate to <strong>Settings</strong> &rarr; <strong>Channel</strong> &rarr; <strong>Advanced settings</strong>.</li>
                <li>Select <strong>Link Account</strong> and enter your Google Ads Customer ID.</li>
              </ul>
            </div>
          </div>
        </div>
      ) : (
        /* Agenda & Events View */
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Filter className="h-4 w-4 text-slate-400 shrink-0" />
              <select
                value={selectedProgram}
                onChange={(e) => setSelectedProgram(e.target.value)}
                className="text-xs font-semibold border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="all">All Program Tracks</option>
                <option value="Prop 36">Prop 36 &amp; Diversion</option>
                <option value="Anger Management">Anger Management</option>
                <option value="Domestic Violence">Domestic Violence</option>
                <option value="Parenting Class">Parenting Class</option>
                <option value="Workshop">Community Workshop</option>
                <option value="Deadline">Court Compliance Deadline</option>
              </select>
            </div>

            <input
              type="text"
              placeholder="Search by title, description or date..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="text-xs border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Events List */}
          {loading ? (
            <div className="p-12 text-center text-slate-400 flex items-center justify-center gap-2">
              <RefreshCw className="h-5 w-5 animate-spin text-emerald-600" />
              <span>Loading program sessions...</span>
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="p-12 border border-dashed border-slate-200 rounded-2xl text-center space-y-2 bg-slate-50/50">
              <CalendarIcon className="h-8 w-8 text-slate-300 mx-auto" />
              <h3 className="text-sm font-bold text-slate-600">No scheduled sessions found</h3>
              <p className="text-xs text-slate-400">Click "Schedule Program Session" above to add a new workshop or court deadline.</p>
            </div>
          ) : (
            <div className="grid gap-3">
              {filteredEvents.map((evt) => (
                <div 
                  key={evt.id} 
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:border-slate-300 transition-all space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getProgramBadge(evt.program)}`}>
                        {evt.program}
                      </span>
                      <h3 className="text-sm font-bold text-slate-800">{evt.title}</h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {evt.syncedToGoogle ? (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Synced to Google
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSyncSingleToGoogle(evt)}
                          className="text-[10px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Sparkles className="h-3 w-3" /> Sync to Google
                        </button>
                      )}

                      <button
                        onClick={() => handleDeleteEvent(evt.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded cursor-pointer transition-colors"
                        title="Delete session"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-2 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5 font-mono text-slate-700">
                      <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span>📅 {evt.date} • {evt.startTime} - {evt.endTime}</span>
                    </div>

                    {evt.locationOrZoom && (
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        {evt.locationOrZoom.startsWith('http') ? (
                          <a 
                            href={evt.locationOrZoom} 
                            target="_blank" 
                            rel="noreferrer"
                            className="text-sky-600 hover:underline font-semibold flex items-center gap-1 truncate"
                          >
                            <Video className="h-3.5 w-3.5 text-sky-600 shrink-0" />
                            <span>Launch Zoom Meeting</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        ) : (
                          <span className="truncate">{evt.locationOrZoom}</span>
                        )}
                      </div>
                    )}

                    {evt.videoUrl && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Youtube className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                        <a 
                          href={evt.videoUrl} 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-rose-600 hover:underline font-semibold flex items-center gap-1 truncate"
                        >
                          <span>Video Prep Link</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      </div>
                    )}
                  </div>

                  {evt.description && (
                    <p className="text-xs text-slate-500 italic bg-slate-50 p-2 rounded-xl border border-slate-100">
                      "{evt.description}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add Event Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                <CalendarIcon className="h-5 w-5 text-emerald-600" />
                Schedule Program Session / Deadline
              </h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddEvent} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Session or Deadline Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Prop 36 Weekly Anger Management Module 4"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Program Track *</label>
                  <select
                    value={program}
                    onChange={(e) => setProgram(e.target.value as any)}
                    className="w-full border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    <option value="Prop 36">Prop 36 &amp; Diversion</option>
                    <option value="Anger Management">Anger Management</option>
                    <option value="Domestic Violence">Domestic Violence</option>
                    <option value="Parenting Class">Parenting Class</option>
                    <option value="Workshop">Community Workshop</option>
                    <option value="Deadline">Court Compliance Deadline</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Time</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">End Time</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Zoom Meeting Link or Location</label>
                <input
                  type="text"
                  placeholder="https://zoom.us/j/123456789 or Bay 2 Training Room"
                  value={locationOrZoom}
                  onChange={(e) => setLocationOrZoom(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">YouTube / GoDaddy Video Link (Optional Prep Video)</label>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... or GoDaddy video"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Notes / Description</label>
                <textarea
                  rows={2}
                  placeholder="Required reading, materials, or court report submission guidelines..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 block">Google Calendar Auto-Sync</span>
                  <span className="text-[11px] text-slate-500">Push session to Google Calendar ({currentUser?.email || 'Authorized Google Account'})</span>
                </div>
                <input
                  type="checkbox"
                  checked={autoSyncGoogle}
                  onChange={(e) => setAutoSyncGoogle(e.target.checked)}
                  className="h-4 w-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {submitting && <RefreshCw className="h-4 w-4 animate-spin" />}
                  <span>Save Program Session</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pendingDeleteId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
              <span>Delete Program Session?</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              This will permanently remove the selected session from the APWTH Program Calendar database.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingDeleteId(null)}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteEvent}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
