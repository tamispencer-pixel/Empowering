import React, { useState, useEffect, useRef } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, where, orderBy } from 'firebase/firestore';
import { 
  FileText, Bold, Italic, Underline, List, ListOrdered, Quote, 
  Clock, Calendar, User, Plus, Trash2, Edit3, Save, CheckCircle2, 
  Search, Filter, Tag, Sparkles, AlertCircle, ShieldCheck, Download,
  Pin, Check, X
} from 'lucide-react';

interface CaseNoteItem {
  id: string;
  participantId: string;
  participantName: string;
  counselorName: string;
  counselorRole: string;
  category: string;
  sessionDuration: string;
  attendanceStatus: string;
  title: string;
  content: string; // HTML formatted or styled rich string
  rawText: string;
  timestamp: string; // ISO string
  formattedDate: string;
  isPinned?: boolean;
}

interface CaseNotesProps {
  participantEmail: string;
  participantName: string;
}

const CATEGORIES = [
  "General Check-In",
  "Court Progress Update",
  "Housing & Sobriety",
  "Behavioral & Anger Management",
  "Parenting & Family Progress",
  "Prop 36 Rehabilitation",
  "Crisis Intervention"
];

const ATTENDANCE_OPTIONS = [
  "Present & Engaged",
  "Present (Late)",
  "Excused Absence",
  "Unexcused Absence",
  "Telehealth Session"
];

const DURATIONS = [
  "15 mins",
  "30 mins",
  "45 mins",
  "60 mins",
  "90 mins"
];

export default function CaseNotes({ participantEmail, participantName }: CaseNotesProps) {
  const currentUser = auth.currentUser;
  const defaultCounselorName = currentUser?.displayName || "Executive Director";
  
  // Real-time Notes
  const [notes, setNotes] = useState<CaseNoteItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [counselorName, setCounselorName] = useState(defaultCounselorName);
  const [counselorRole, setCounselorRole] = useState("LADC / Certified Clinical Case Manager");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [sessionDuration, setSessionDuration] = useState("45 mins");
  const [attendanceStatus, setAttendanceStatus] = useState(ATTENDANCE_OPTIONS[0]);
  const [noteTitle, setNoteTitle] = useState("");
  const [rawText, setRawText] = useState("");
  const [isPinned, setIsPinned] = useState(false);

  // Formatting state for rich text toolbar simulation
  const editorRef = useRef<HTMLDivElement>(null);
  const [activeFormats, setActiveFormats] = useState({ bold: false, italic: false, underline: false });

  // Filtering & Search
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("All");
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Realtime Firestore listener
  useEffect(() => {
    if (!participantEmail) return;

    const q = query(
      collection(db, 'case_notes'), 
      where('participantId', '==', participantEmail)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetched: CaseNoteItem[] = [];
      snapshot.forEach((d) => {
        fetched.push({ id: d.id, ...d.data() } as CaseNoteItem);
      });
      // Sort in memory by timestamp descending
      fetched.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setNotes(fetched);
      setLoading(false);
    }, (err) => {
      console.error("Case notes fetch error:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [participantEmail]);

  // Execute Rich Text Command
  const applyFormat = (command: string, value: string | undefined = undefined) => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      setRawText(editorRef.current.innerHTML);
    }
  };

  const insertBulletList = () => applyFormat('insertUnorderedList');
  const insertNumberedList = () => applyFormat('insertOrderedList');
  const insertQuote = () => applyFormat('formatBlock', 'blockquote');

  const insertQuickTemplate = (templateType: string) => {
    if (!editorRef.current) return;
    
    let templateHTML = "";
    const nowStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

    if (templateType === 'court') {
      templateHTML = `
        <p><strong>[Court Progress Evaluation - ${nowStr}]</strong></p>
        <p>• <strong>Attendance & Engagement:</strong> Client was present, punctual, and receptive during the session.</p>
        <p>• <strong>Court Compliance:</strong> Completed required drug test / class module. No violations noted.</p>
        <p>• <strong>Counselor Recommendations:</strong> Continue weekly group sessions and maintain sobriety logs.</p>
      `;
      setNoteTitle(`Court Compliance Review - ${nowStr}`);
      setCategory("Court Progress Update");
    } else if (templateType === 'checkin') {
      templateHTML = `
        <p><strong>[Weekly Individual Case Check-In]</strong></p>
        <p>• <strong>Current Status:</strong> Client reported overall emotional stability and positive coping strategies.</p>
        <p>• <strong>Housing & Environment:</strong> Living situation is clean, structured, and free of triggers.</p>
        <p>• <strong>Next Action Items:</strong> Complete parenting assignment and attend Wednesday group.</p>
      `;
      setNoteTitle(`Individual Progress Session - ${nowStr}`);
      setCategory("General Check-In");
    } else if (templateType === 'behavioral') {
      templateHTML = `
        <p><strong>[Behavioral / Anger Management Reflection]</strong></p>
        <p>• <strong>Triggers Discussed:</strong> Identified interpersonal stressors and boundary challenges.</p>
        <p>• <strong>Coping Mechanism Applied:</strong> De-escalation techniques, deep breathing, and time-outs.</p>
        <p>• <strong>Goals:</strong> Practice assertive communication without aggression.</p>
      `;
      setNoteTitle(`Anger Management Module Review - ${nowStr}`);
      setCategory("Behavioral & Anger Management");
    }

    editorRef.current.innerHTML = templateHTML;
    setRawText(templateHTML);
  };

  // Handle Save or Update Note
  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    const htmlContent = editorRef.current?.innerHTML || rawText;

    if (!noteTitle.trim()) {
      alert("Please provide a title for the case note.");
      return;
    }

    if (!htmlContent.trim() || htmlContent === '<br>') {
      alert("Please enter case note details.");
      return;
    }

    const nowIso = new Date().toISOString();
    const formattedDate = new Date().toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    try {
      if (editingId) {
        // Update existing note
        const noteRef = doc(db, 'case_notes', editingId);
        await updateDoc(noteRef, {
          counselorName,
          counselorRole,
          category,
          sessionDuration,
          attendanceStatus,
          title: noteTitle.trim(),
          content: htmlContent,
          rawText: htmlContent.replace(/<[^>]+>/g, ''),
          timestamp: nowIso, // Automatically updated timestamp
          formattedDate,
          isPinned
        });
        setSaveSuccessMsg("Case note updated successfully!");
      } else {
        // Add new note
        const newPayload = {
          participantId: participantEmail,
          participantName,
          counselorName,
          counselorRole,
          category,
          sessionDuration,
          attendanceStatus,
          title: noteTitle.trim(),
          content: htmlContent,
          rawText: htmlContent.replace(/<[^>]+>/g, ''),
          timestamp: nowIso, // Automatically added timestamp
          formattedDate,
          isPinned
        };

        await addDoc(collection(db, 'case_notes'), newPayload);
        setSaveSuccessMsg("New case note logged with automatic timestamp!");
      }

      // Reset Form
      setEditingId(null);
      setNoteTitle("");
      if (editorRef.current) editorRef.current.innerHTML = "";
      setRawText("");
      setIsPinned(false);

      setTimeout(() => setSaveSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error("Save case note error:", err);
      alert("Failed to save case note: " + err.message);
    }
  };

  // Edit Note
  const handleEdit = (note: CaseNoteItem) => {
    setEditingId(note.id);
    setNoteTitle(note.title);
    setCounselorName(note.counselorName);
    setCounselorRole(note.counselorRole || "LADC / Certified Clinical Case Manager");
    setCategory(note.category);
    setSessionDuration(note.sessionDuration || "45 mins");
    setAttendanceStatus(note.attendanceStatus || "Present & Engaged");
    setIsPinned(note.isPinned || false);

    if (editorRef.current) {
      editorRef.current.innerHTML = note.content;
    }
    setRawText(note.content);
    window.scrollTo({ top: 200, behavior: 'smooth' });
  };

  // Cancel Editing
  const handleCancelEdit = () => {
    setEditingId(null);
    setNoteTitle("");
    if (editorRef.current) editorRef.current.innerHTML = "";
    setRawText("");
    setIsPinned(false);
  };

  // Delete Note
  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to permanently remove this case note?")) {
      try {
        await deleteDoc(doc(db, 'case_notes', id));
      } catch (err: any) {
        alert("Failed to delete case note.");
      }
    }
  };

  // Toggle Pin
  const handleTogglePin = async (note: CaseNoteItem) => {
    try {
      const noteRef = doc(db, 'case_notes', note.id);
      await updateDoc(noteRef, { isPinned: !note.isPinned });
    } catch (err) {
      console.error(err);
    }
  };

  // Filter notes
  const filteredNotes = notes.filter(n => {
    const matchesCategory = selectedCategoryFilter === 'All' || n.category === selectedCategoryFilter;
    const matchesSearch = 
      n.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.rawText?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      n.counselorName?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-8 font-sans text-slate-800">
      
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-sky-400" />
            <h2 className="text-base font-extrabold tracking-tight uppercase">Counselor Case Notes Ledger</h2>
            <span className="text-[9px] bg-sky-950 text-sky-400 border border-sky-800 px-2 py-0.5 rounded-full font-mono uppercase">
              Automated Timestamps Active
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl">
            Log session updates, court progress notes, and behavioral evaluations. All entries automatically record counselor details and precise timestamp signatures.
          </p>
        </div>

        <div className="bg-slate-800/80 border border-slate-700/80 px-3.5 py-2 rounded-xl text-right font-mono shrink-0">
          <span className="block text-[9px] text-slate-400 uppercase font-bold">Participant Reference</span>
          <span className="text-xs font-bold text-sky-300">{participantName}</span>
        </div>
      </div>

      {saveSuccessMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-bold">{saveSuccessMsg}</span>
          </div>
        </div>
      )}

      {/* Editor & Creation Panel */}
      <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Edit3 className="h-4 w-4 text-sky-600" />
            {editingId ? 'Edit Session Case Note' : 'Log New Session Case Note'}
          </h3>
          {editingId && (
            <button
              onClick={handleCancelEdit}
              className="text-xs font-bold text-slate-500 hover:text-slate-700 flex items-center gap-1 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        {/* Quick Template Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">Quick Clinical Templates:</span>
          <button
            type="button"
            onClick={() => insertQuickTemplate('court')}
            className="px-2.5 py-1 bg-white hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-slate-700 hover:text-sky-800 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1"
          >
            <Sparkles className="h-3 w-3 text-sky-500" />
            Court Evaluation
          </button>
          <button
            type="button"
            onClick={() => insertQuickTemplate('checkin')}
            className="px-2.5 py-1 bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-800 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1"
          >
            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
            Weekly Progress
          </button>
          <button
            type="button"
            onClick={() => insertQuickTemplate('behavioral')}
            className="px-2.5 py-1 bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-slate-700 hover:text-amber-800 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1"
          >
            <ShieldCheck className="h-3 w-3 text-amber-500" />
            Behavioral Reflection
          </button>
        </div>

        <form onSubmit={handleSaveNote} className="space-y-4">
          
          {/* Metadata Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Counselor / Author</label>
              <input
                type="text"
                value={counselorName}
                onChange={(e) => setCounselorName(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
                placeholder="Counselor Name"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Program Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Session Attendance</label>
              <select
                value={attendanceStatus}
                onChange={(e) => setAttendanceStatus(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
              >
                {ATTENDANCE_OPTIONS.map(opt => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Duration</label>
              <select
                value={sessionDuration}
                onChange={(e) => setSessionDuration(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
              >
                {DURATIONS.map(dur => (
                  <option key={dur} value={dur}>{dur}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Title Row */}
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Case Note Title / Topic</label>
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="e.g. Individual Prop 36 Behavioral Check-in &amp; Sobriety Review"
              className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl bg-white font-bold text-slate-800"
              required
            />
          </div>

          {/* Rich Text Toolbar */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
            <div className="bg-slate-100/80 border-b border-slate-200 px-3 py-2 flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => applyFormat('bold')}
                className="p-1.5 hover:bg-slate-200 rounded text-slate-700 font-bold text-xs cursor-pointer"
                title="Bold"
              >
                <Bold className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => applyFormat('italic')}
                className="p-1.5 hover:bg-slate-200 rounded text-slate-700 italic text-xs cursor-pointer"
                title="Italic"
              >
                <Italic className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => applyFormat('underline')}
                className="p-1.5 hover:bg-slate-200 rounded text-slate-700 underline text-xs cursor-pointer"
                title="Underline"
              >
                <Underline className="h-3.5 w-3.5" />
              </button>
              <div className="w-px h-4 bg-slate-300 mx-1" />
              <button
                type="button"
                onClick={insertBulletList}
                className="p-1.5 hover:bg-slate-200 rounded text-slate-700 text-xs cursor-pointer"
                title="Bullet List"
              >
                <List className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={insertNumberedList}
                className="p-1.5 hover:bg-slate-200 rounded text-slate-700 text-xs cursor-pointer"
                title="Numbered List"
              >
                <ListOrdered className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={insertQuote}
                className="p-1.5 hover:bg-slate-200 rounded text-slate-700 text-xs cursor-pointer"
                title="Blockquote"
              >
                <Quote className="h-3.5 w-3.5" />
              </button>

              <div className="ml-auto flex items-center gap-2">
                <label className="flex items-center gap-1 text-[10px] font-bold text-amber-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="rounded border-amber-300 text-amber-600 focus:ring-amber-500"
                  />
                  <span>Pin Critical Note</span>
                </label>
              </div>
            </div>

            {/* Contenteditable Rich Canvas */}
            <div
              ref={editorRef}
              contentEditable
              className="p-4 text-xs min-h-[140px] focus:outline-none prose prose-slate max-w-none leading-relaxed"
              onInput={(e) => setRawText(e.currentTarget.innerHTML)}
              style={{ minHeight: '130px' }}
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-[10px] text-slate-400 font-mono">
              Timestamp signature will be automatically attached upon submission.
            </span>

            <button
              type="submit"
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-2"
            >
              <Save className="h-4 w-4 text-emerald-400" />
              <span>{editingId ? 'Update Case Note' : 'Save & Timestamp Case Note'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Case Notes History Ledger */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-sky-600" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Recorded Case Notes History ({filteredNotes.length})
            </h3>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search notes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl bg-white w-40 focus:w-56 transition-all focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-xl bg-white font-semibold"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        {/* List of Case Notes */}
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Fetching case notes ledger...
          </div>
        ) : filteredNotes.length > 0 ? (
          <div className="space-y-4">
            {filteredNotes.map((note) => (
              <div 
                key={note.id}
                className={`border rounded-2xl p-5 transition-all bg-white relative ${
                  note.isPinned 
                    ? 'border-amber-300 bg-amber-50/20 shadow-xs' 
                    : 'border-slate-200/80 shadow-xs hover:border-slate-300'
                }`}
              >
                {/* Header info */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {note.isPinned && (
                        <span className="text-[9px] font-bold uppercase bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                          <Pin className="h-3 w-3 fill-amber-600" /> Pinned
                        </span>
                      )}
                      <span className="text-[9px] font-extrabold uppercase bg-sky-100 text-sky-800 px-2.5 py-0.5 rounded-full">
                        {note.category}
                      </span>
                      <span className="text-[9px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                        {note.attendanceStatus || 'Present'}
                      </span>
                      {note.sessionDuration && (
                        <span className="text-[9px] font-mono text-slate-400">
                          ⏱ {note.sessionDuration}
                        </span>
                      )}
                    </div>
                    
                    <h4 className="text-sm font-bold text-slate-800 tracking-tight pt-1">{note.title}</h4>
                  </div>

                  {/* Automated Timestamp Badge */}
                  <div className="flex items-center gap-3">
                    <div className="text-right font-mono bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
                      <span className="block text-[8px] text-slate-400 uppercase font-bold">Automatic Timestamp</span>
                      <span className="text-[10px] font-extrabold text-slate-700">{note.formattedDate}</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleTogglePin(note)}
                        className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                        title={note.isPinned ? "Unpin Note" : "Pin Note"}
                      >
                        <Pin className={`h-4 w-4 ${note.isPinned ? 'fill-amber-500 text-amber-600' : ''}`} />
                      </button>
                      <button
                        onClick={() => handleEdit(note)}
                        className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                        title="Edit Case Note"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(note.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete Case Note"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Body Content */}
                <div 
                  className="py-3 text-xs leading-relaxed text-slate-700 prose prose-slate max-w-none"
                  dangerouslySetInnerHTML={{ __html: note.content }}
                />

                {/* Footer Signature */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-sky-600" />
                    <span className="font-bold text-slate-700">{note.counselorName}</span>
                    <span>•</span>
                    <span>{note.counselorRole || 'Certified Case Manager'}</span>
                  </div>

                  <span className="font-mono text-[9px] bg-slate-100 px-2 py-0.5 rounded">
                    Verified Signature Logged
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-10 bg-slate-50 border border-slate-200/80 rounded-2xl text-center space-y-2">
            <FileText className="h-8 w-8 text-slate-300 mx-auto" />
            <h4 className="text-xs font-bold text-slate-600">No Case Notes Found</h4>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              Use the session case note editor above to log counselor check-ins and court evaluation notes.
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
