import React, { useState, useEffect } from 'react';
import { 
  initWorkspaceAuth, signInWithGoogleWorkspace, getWorkspaceAccessToken, logoutWorkspace,
  listDriveFiles, createDriveFolder,
  listCalendarEvents, createCalendarEvent,
  listDriveSheets, createSpreadsheet, getSpreadsheetValues,
  listDriveDocs, createGoogleDoc,
  listTasks, createWorkspaceTask, toggleWorkspaceTaskStatus,
  createMeetSpace,
  listClassroomCourses,
  listGmailMessages, getGmailMessage, sendGmailMessage,
  listContacts, createContact,
  listChatSpaces, listChatMessages, sendChatMessage, createChatSpace,
  listDriveForms, createGoogleForm, listFormResponses,
  listDriveSlides, createGooglePresentation
} from '../lib/googleWorkspace';
import { User } from 'firebase/auth';
import { 
  Folder, Calendar, FileSpreadsheet, FileText, CheckSquare, 
  FileCheck, Video, GraduationCap, Presentation, Mail, Send,
  ShieldCheck, LogOut, Plus, RefreshCw, ExternalLink,
  Sparkles, AlertCircle, CheckCircle2, HelpCircle,
  Contact, MessageSquare, StickyNote, UserPlus, MessageCircle, X, KeyRound, Globe
} from 'lucide-react';
import { SYSTEM_DIAGNOSTIC } from '../constants/branding';
import SystemsDiagnosticPanel from './SystemsDiagnosticPanel';

interface PendingConfirmation {
  title: string;
  description: string;
  confirmLabel: string;
  variant?: 'emerald' | 'rose' | 'blue';
  onConfirm: () => Promise<void> | void;
}

export default function GoogleWorkspaceHub() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingConfirmation, setPendingConfirmation] = useState<PendingConfirmation | null>(null);
  const [confirmRunning, setConfirmRunning] = useState(false);
  const [activeTab, setActiveTab] = useState<'gmail' | 'contacts' | 'chat' | 'keep' | 'drive' | 'calendar' | 'sheets' | 'docs' | 'tasks' | 'forms' | 'meet' | 'classroom' | 'slides' | 'zapier' | 'diagnostics'>('gmail');

  // Interactive Data States
  const [driveFiles, setDriveFiles] = useState<any[]>([]);
  const [sheetsFiles, setSheetsFiles] = useState<any[]>([]);
  const [selectedSheetPreview, setSelectedSheetPreview] = useState<{ title: string; rows: any[][] } | null>(null);
  const [docsFiles, setDocsFiles] = useState<any[]>([]);
  const [formsFiles, setFormsFiles] = useState<any[]>([]);
  const [selectedFormInfo, setSelectedFormInfo] = useState<{ title: string; responseCount: number } | null>(null);
  const [slidesFiles, setSlidesFiles] = useState<any[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<any[]>([]);
  const [tasksList, setTasksList] = useState<any[]>([]);
  const [coursesList, setCoursesList] = useState<any[]>([]);
  const [gmailMessages, setGmailMessages] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Contacts (People API) State
  const [contactsList, setContactsList] = useState<any[]>([]);
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactOrg, setContactOrg] = useState('');
  const [isCreatingContact, setIsCreatingContact] = useState(false);

  // Google Chat State
  const [chatSpaces, setChatSpaces] = useState<any[]>([]);
  const [selectedSpace, setSelectedSpace] = useState<any | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatMessageText, setChatMessageText] = useState('');
  const [newSpaceTitle, setNewSpaceTitle] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [isCreatingSpace, setIsCreatingSpace] = useState(false);

  // Google Keep Scratchpad State
  const [keepNotes, setKeepNotes] = useState<Array<{ id: string; title: string; content: string; date: string }>>([
    {
      id: '1',
      title: 'Prop 36 Court Liaison Checklist',
      content: 'Confirm court compliance attendance rosters sent to probation department every Thursday by 3:00 PM.',
      date: new Date().toLocaleDateString()
    },
    {
      id: '2',
      title: 'Emergency Readiness Relief Supplies Staging',
      content: 'Watts / Compton / Paramount relief depot staging scheduled for weekend shipment of essential non-perishables.',
      date: new Date().toLocaleDateString()
    }
  ]);
  const [newKeepTitle, setNewKeepTitle] = useState('');
  const [newKeepContent, setNewKeepContent] = useState('');

  // Form Inputs
  const [newFolderName, setNewFolderName] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [sheetTitle, setSheetTitle] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [slideTitle, setSlideTitle] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [createdMeetLink, setCreatedMeetLink] = useState<string | null>(null);

  // Gmail Form State
  const [gmailTo, setGmailTo] = useState('');
  const [gmailSubject, setGmailSubject] = useState('');
  const [gmailBody, setGmailBody] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  useEffect(() => {
    const unsubscribe = initWorkspaceAuth(
      (authenticatedUser, accessToken) => {
        setUser(authenticatedUser);
        setToken(accessToken);
        fetchActiveTabData();
      },
      () => {
        setUser(null);
        setToken(null);
      }
    );
    return () => unsubscribe();
  }, [activeTab]);

  const showSuccessBanner = (msg: string) => {
    setActionError(null);
    setActionSuccess(msg);
    setTimeout(() => setActionSuccess(null), 4000);
  };

  const handleSignIn = async () => {
    setIsLoggingIn(true);
    setLoginError(null);
    setActionError(null);
    try {
      const result = await signInWithGoogleWorkspace();
      if (result) {
        const signedInEmail = result.user.email?.toLowerCase() || '';
        if (signedInEmail !== SYSTEM_DIAGNOSTIC.primaryAdminEmail) {
          await logoutWorkspace();
          setUser(null);
          setToken(null);
          setLoginError(
            `Account Isolation Policy: "${result.user.email}" is not authorized for APWTH™ Workspace access. Keep personal Gmail, legacy employer, iCloud, OneDrive, and third-party vendor accounts separate — please sign in strictly with ${SYSTEM_DIAGNOSTIC.primaryAdminEmail}.`
          );
          return;
        }
        setUser(result.user);
        setToken(result.accessToken);
        showSuccessBanner(`Google Workspace OAuth token active for ${SYSTEM_DIAGNOSTIC.primaryAdminEmail} across all 12 connected APIs!`);
        await fetchActiveTabData();
      }
    } catch (err: any) {
      console.error(err);
      setLoginError(err.message || 'Failed to sign in with Google Workspace.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    await logoutWorkspace();
    setUser(null);
    setToken(null);
    setDriveFiles([]);
    setSheetsFiles([]);
    setDocsFiles([]);
    setFormsFiles([]);
    setSlidesFiles([]);
    setCalendarEvents([]);
    setTasksList([]);
    setCoursesList([]);
    setGmailMessages([]);
    setContactsList([]);
    setChatSpaces([]);
    setChatMessages([]);
  };

  const loadSpaceMessages = async (spaceName: string) => {
    try {
      const res = await listChatMessages(spaceName, 25);
      if (res.messages) setChatMessages(res.messages);
      else setChatMessages([]);
    } catch (err: any) {
      console.warn("Failed to load chat messages:", err);
      setChatMessages([]);
    }
  };

  const fetchActiveTabData = async () => {
    if (!getWorkspaceAccessToken()) return;
    setLoadingData(true);
    setActionError(null);
    try {
      if (activeTab === 'gmail') {
        const res = await listGmailMessages(10);
        if (res.messages) {
          const enriched = await Promise.all(
            res.messages.slice(0, 8).map(async (m: any) => {
              try {
                const meta = await getGmailMessage(m.id);
                const headers = meta.payload?.headers || [];
                const subject = headers.find((h: any) => h.name === 'Subject')?.value || '(No Subject)';
                const from = headers.find((h: any) => h.name === 'From')?.value || '';
                return { ...m, subject, from };
              } catch {
                return m;
              }
            })
          );
          setGmailMessages(enriched);
        } else {
          setGmailMessages([]);
        }
      } else if (activeTab === 'contacts') {
        const res = await listContacts(25);
        setContactsList(res.connections || []);
      } else if (activeTab === 'chat') {
        const res = await listChatSpaces(20);
        if (res.spaces && res.spaces.length > 0) {
          setChatSpaces(res.spaces);
          const current = selectedSpace || res.spaces[0];
          setSelectedSpace(current);
          loadSpaceMessages(current.name);
        } else {
          setChatSpaces([]);
        }
      } else if (activeTab === 'drive') {
        const res = await listDriveFiles(12);
        setDriveFiles(res.files || []);
      } else if (activeTab === 'sheets') {
        const res = await listDriveSheets(12);
        setSheetsFiles(res.files || []);
      } else if (activeTab === 'docs') {
        const res = await listDriveDocs(12);
        setDocsFiles(res.files || []);
      } else if (activeTab === 'forms') {
        const res = await listDriveForms(12);
        setFormsFiles(res.files || []);
      } else if (activeTab === 'slides') {
        const res = await listDriveSlides(12);
        setSlidesFiles(res.files || []);
      } else if (activeTab === 'calendar') {
        const res = await listCalendarEvents();
        setCalendarEvents(res.items || []);
      } else if (activeTab === 'tasks') {
        const res = await listTasks();
        setTasksList(res.items || []);
      } else if (activeTab === 'classroom') {
        const res = await listClassroomCourses();
        setCoursesList(res.courses || []);
      }
    } catch (err: any) {
      console.warn("Workspace fetch note:", err);
      if (err?.message?.includes('expired')) {
        setToken(null);
      }
      setActionError(err?.message || "Unable to fetch data for this Workspace tab.");
    } finally {
      setLoadingData(false);
    }
  };

  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim()) {
      setActionError("Please provide at least a contact name.");
      return;
    }
    setPendingConfirmation({
      title: 'Save New Google Contact?',
      description: `Add "${contactName.trim()}"${contactEmail ? ` (${contactEmail.trim()})` : ''} to your Google Contacts directory?`,
      confirmLabel: 'Save Contact',
      variant: 'blue',
      onConfirm: async () => {
        setIsCreatingContact(true);
        try {
          await createContact({
            givenName: contactName.trim(),
            email: contactEmail.trim(),
            phone: contactPhone.trim(),
            organization: contactOrg.trim() || 'APWTH Participant / Partner'
          });
          const savedName = contactName.trim();
          setContactName('');
          setContactEmail('');
          setContactPhone('');
          setContactOrg('');
          showSuccessBanner(`Added "${savedName}" to Google Contacts!`);
          await fetchActiveTabData();
        } catch (err: any) {
          setActionError("Failed to create Google Contact: " + err.message);
        } finally {
          setIsCreatingContact(false);
        }
      }
    });
  };

  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSpace) {
      setActionError("Please select a Google Chat space first.");
      return;
    }
    if (!chatMessageText.trim()) return;

    const spaceLabel = selectedSpace.displayName || selectedSpace.name;
    const messageBody = chatMessageText.trim();
    setPendingConfirmation({
      title: `Send Message to "${spaceLabel}"?`,
      description: `Message preview: "${messageBody}"`,
      confirmLabel: 'Send Chat Message',
      variant: 'emerald',
      onConfirm: async () => {
        setIsSendingChat(true);
        try {
          await sendChatMessage(selectedSpace.name, messageBody);
          setChatMessageText('');
          showSuccessBanner(`Message dispatched to Google Chat space "${spaceLabel}"!`);
          await loadSpaceMessages(selectedSpace.name);
        } catch (err: any) {
          setActionError("Failed to send Google Chat message: " + err.message);
        } finally {
          setIsSendingChat(false);
        }
      }
    });
  };

  const handleCreateSpace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSpaceTitle.trim()) return;
    const titleToCreate = newSpaceTitle.trim();

    setPendingConfirmation({
      title: 'Create New Google Chat Space?',
      description: `This will create a live Google Chat space named "${titleToCreate}" in your Google Workspace account.`,
      confirmLabel: 'Create Space',
      variant: 'emerald',
      onConfirm: async () => {
        setIsCreatingSpace(true);
        try {
          const created = await createChatSpace(titleToCreate);
          setNewSpaceTitle('');
          showSuccessBanner(`Google Chat space "${created.displayName || titleToCreate}" created!`);
          await fetchActiveTabData();
        } catch (err: any) {
          setActionError("Failed to create chat space: " + err.message);
        } finally {
          setIsCreatingSpace(false);
        }
      }
    });
  };

  const handleSaveKeepNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeepTitle.trim() || !newKeepContent.trim()) return;
    const newNote = {
      id: Date.now().toString(),
      title: newKeepTitle.trim(),
      content: newKeepContent.trim(),
      date: new Date().toLocaleDateString()
    };
    setKeepNotes(prev => [newNote, ...prev]);
    setNewKeepTitle('');
    setNewKeepContent('');
    showSuccessBanner("Note added to casework scratchpad!");
  };

  const handleDeleteKeepNote = (id: string, noteTitle: string) => {
    setPendingConfirmation({
      title: 'Delete Scratchpad Note?',
      description: `Remove "${noteTitle}" from your casework scratchpad?`,
      confirmLabel: 'Delete Note',
      variant: 'rose',
      onConfirm: () => {
        setKeepNotes(prev => prev.filter(n => n.id !== id));
        showSuccessBanner("Note deleted from scratchpad.");
      }
    });
  };

  const handleSendEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gmailTo || !gmailSubject || !gmailBody) {
      setActionError("Please complete recipient, subject, and email body.");
      return;
    }
    const toAddr = gmailTo.trim();
    const subj = gmailSubject.trim();
    const bodyTxt = gmailBody;

    setPendingConfirmation({
      title: 'Send Gmail Message?',
      description: `Send email to ${toAddr} with subject "${subj}"?`,
      confirmLabel: 'Confirm & Send Email',
      variant: 'rose',
      onConfirm: async () => {
        setIsSendingEmail(true);
        try {
          await sendGmailMessage(toAddr, subj, bodyTxt);
          setGmailTo('');
          setGmailSubject('');
          setGmailBody('');
          showSuccessBanner(`Email dispatched via Gmail to ${toAddr}!`);
          await fetchActiveTabData();
        } catch (err: any) {
          setActionError("Failed to send email: " + err.message);
        } finally {
          setIsSendingEmail(false);
        }
      }
    });
  };

  // Actions
  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    try {
      await createDriveFolder(newFolderName.trim());
      const created = newFolderName.trim();
      setNewFolderName('');
      showSuccessBanner(`Folder "${created}" created in Google Drive!`);
      await fetchActiveTabData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;
    const summary = eventTitle.trim();
    setPendingConfirmation({
      title: 'Schedule Google Calendar Event?',
      description: `Add "${summary}" to your primary Google Calendar starting 1 hour from now?`,
      confirmLabel: 'Schedule Event',
      variant: 'emerald',
      onConfirm: async () => {
        try {
          const start = new Date(Date.now() + 3600000).toISOString();
          const end = new Date(Date.now() + 7200000).toISOString();
          await createCalendarEvent({ summary, startTime: start, endTime: end });
          setEventTitle('');
          showSuccessBanner(`Calendar event "${summary}" scheduled!`);
          await fetchActiveTabData();
        } catch (err: any) {
          setActionError(err.message);
        }
      }
    });
  };

  const handleCreateSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetTitle.trim()) return;
    try {
      const sheet = await createSpreadsheet(sheetTitle.trim());
      const titleCreated = sheetTitle.trim();
      setSheetTitle('');
      showSuccessBanner(`Google Sheet created: ${sheet.spreadsheetUrl || titleCreated}`);
      await fetchActiveTabData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handlePreviewSheet = async (file: any) => {
    try {
      const res = await getSpreadsheetValues(file.id, 'A1:E10');
      setSelectedSheetPreview({
        title: file.name,
        rows: res.values || []
      });
    } catch (err: any) {
      setActionError(`Could not preview "${file.name}": ${err.message}`);
    }
  };

  const handleCreateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    try {
      const doc = await createGoogleDoc(docTitle.trim());
      setDocTitle('');
      showSuccessBanner(`Google Doc created (ID: ${doc.documentId})`);
      await fetchActiveTabData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleCreateForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    try {
      const created = await createGoogleForm(formTitle.trim());
      setFormTitle('');
      showSuccessBanner(`Google Form "${created.info?.title || formTitle}" created!`);
      await fetchActiveTabData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleInspectFormResponses = async (file: any) => {
    try {
      const res = await listFormResponses(file.id);
      setSelectedFormInfo({
        title: file.name,
        responseCount: (res.responses || []).length
      });
    } catch (err: any) {
      setActionError(`Could not load responses for "${file.name}": ${err.message}`);
    }
  };

  const handleCreatePresentation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slideTitle.trim()) return;
    try {
      const deck = await createGooglePresentation(slideTitle.trim());
      setSlideTitle('');
      showSuccessBanner(`Google Slides deck "${deck.title || slideTitle}" created!`);
      await fetchActiveTabData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    try {
      const created = taskTitle.trim();
      await createWorkspaceTask(created, "Created from APWTH Google Workspace Console");
      setTaskTitle('');
      showSuccessBanner(`Task "${created}" added to Google Tasks!`);
      await fetchActiveTabData();
    } catch (err: any) {
      setActionError(err.message);
    }
  };

  const handleToggleTask = async (task: any) => {
    const nextCompleted = task.status !== 'completed';
    setPendingConfirmation({
      title: nextCompleted ? 'Mark Task Complete?' : 'Reopen Google Task?',
      description: `Update "${task.title}" status in Google Tasks to "${nextCompleted ? 'Completed' : 'Needs Action'}"?`,
      confirmLabel: 'Update Task',
      variant: 'emerald',
      onConfirm: async () => {
        try {
          await toggleWorkspaceTaskStatus(task.id, nextCompleted);
          showSuccessBanner(`Task "${task.title}" updated.`);
          await fetchActiveTabData();
        } catch (err: any) {
          setActionError("Failed to update Google Task: " + err.message);
        }
      }
    });
  };

  const handleCreateMeet = async () => {
    setActionError(null);
    if (!token) {
      setActionError("Please click 'Sign in with Google Workspace' above to generate an authenticated Google Meet room.");
      return;
    }
    try {
      const space = await createMeetSpace();
      if (space.meetingUri) {
        setCreatedMeetLink(space.meetingUri);
        showSuccessBanner("Google Meet space generated with live API token!");
      } else {
        setCreatedMeetLink("https://meet.google.com/new");
      }
    } catch (err: any) {
      setActionError("Google Meet API error: " + err.message);
    }
  };

  return (
    <div className="space-y-6 font-sans text-slate-800">
      {/* Top Banner & OAuth Connection Status */}
      <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <h2 className="text-sm font-extrabold tracking-tight uppercase">Google Workspace Suite Integration</h2>
            <span className="text-[9px] font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded-full uppercase">
              12 Live APIs Connected
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl">
            Live OAuth Bearer tokens synchronized across Gmail, Contacts, Drive, Calendar, Sheets, Docs, Forms, Slides, Tasks, Meet, Classroom, and Chat.
          </p>
        </div>

        <div>
          {token && user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'User'} className="w-6 h-6 rounded-full" />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center text-white text-[10px] font-bold">
                    {user.email?.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="text-[11px] leading-tight">
                  <span className="block font-bold text-slate-200">{user.displayName || 'Connected Account'}</span>
                  <span className="block text-[9px] text-emerald-400 font-mono flex items-center gap-1">
                    <KeyRound className="h-2.5 w-2.5" /> Token Active
                  </span>
                </div>
              </div>
              <button
                onClick={handleSignOut}
                className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={handleSignIn}
              disabled={isLoggingIn}
              className="gsi-material-button px-4 py-2 bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-4 h-4">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
              </svg>
              <span>{isLoggingIn ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>
      </div>

      {actionSuccess && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-xl flex items-center justify-between text-xs animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span className="font-semibold">{actionSuccess}</span>
          </div>
        </div>
      )}

      {(loginError || actionError) && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 p-3.5 rounded-xl flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{loginError || actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => { setLoginError(null); setActionError(null); }}
            className="text-rose-700 hover:text-rose-900 font-bold shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Account Isolation & HubSpot CRM Sync Guardrail */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="text-slate-700 leading-relaxed">
          <span className="font-semibold text-slate-900">Account Isolation Active:</span> Sign in &amp; sync (Google Workspace, AI Studio, HubSpot Gmail) strictly with{' '}
          <span className="font-mono font-semibold text-emerald-700">{SYSTEM_DIAGNOSTIC.primaryAdminEmail}</span>. Personal Gmail, former Caltrans, iCloud, OneDrive &amp; vendor accounts remain excluded.
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('diagnostics')}
          className="text-emerald-700 hover:underline font-semibold whitespace-nowrap shrink-0 cursor-pointer text-left sm:text-right"
        >
          View DNS, IAM &amp; HubSpot Checklist
        </button>
      </div>

      {/* Tabs for Workspace Tools */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200 no-scrollbar">
        {[
          { id: 'gmail', label: 'Gmail Dispatch', icon: Mail },
          { id: 'contacts', label: 'Google Contacts', icon: Contact },
          { id: 'chat', label: 'Google Chat', icon: MessageSquare },
          { id: 'keep', label: 'Google Keep', icon: StickyNote },
          { id: 'drive', label: 'Google Drive', icon: Folder },
          { id: 'sheets', label: 'Google Sheets', icon: FileSpreadsheet },
          { id: 'calendar', label: 'Google Calendar', icon: Calendar },
          { id: 'docs', label: 'Google Docs', icon: FileText },
          { id: 'tasks', label: 'Google Tasks', icon: CheckSquare },
          { id: 'forms', label: 'Google Forms', icon: FileCheck },
          { id: 'meet', label: 'Google Meet', icon: Video },
          { id: 'classroom', label: 'Google Classroom', icon: GraduationCap },
          { id: 'slides', label: 'Google Slides', icon: Presentation },
          { id: 'zapier', label: 'Zapier & Pinterest AI', icon: Sparkles },
          { id: 'diagnostics', label: 'Systems & DNS', icon: Globe },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                isActive 
                  ? 'bg-slate-900 text-white shadow-xs' 
                  : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200/80'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Workspace Tool Viewport */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">

        {/* Systems, DNS & Account Governance Diagnostic View */}
        {activeTab === 'diagnostics' && (
          <SystemsDiagnosticPanel />
        )}
        
        {/* Zapier & Pinterest AI View */}
        {activeTab === 'zapier' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-amber-500" />
                  Zapier AI Agent &amp; Pinterest Launch Troubleshooter
                </h3>
                <p className="text-xs text-slate-500">Step-by-step resolution guide for clearing the 3 blocking errors and authenticating your APWTH Pinterest account to turn your AI posting agent live.</p>
              </div>
              <a 
                href="https://zapier.com/app/zaps" 
                target="_blank" 
                rel="noreferrer"
                className="px-3.5 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 self-start transition-colors shadow-xs"
              >
                <span>Open Zapier Dashboard</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Navigation & App Location Help Box */}
            <div className="bg-sky-50 border border-sky-200 p-5 rounded-2xl space-y-3">
              <div className="flex items-center gap-2 text-sky-900 font-bold text-sm">
                <HelpCircle className="h-5 w-5 text-sky-600 shrink-0" />
                <h4>Where is "Social Media Auto-Post" in Zapier? (It is NOT in Tables or Forms)</h4>
              </div>
              <div className="text-xs text-sky-800 space-y-2 leading-relaxed">
                <p>
                  <strong>1. It lives in "Zaps" (or "Bots / AI Agents"), NOT Tables or Forms:</strong><br />
                  "Social Media Auto-Post" is an automated workflow created under <strong>Zaps</strong> (or Zapier Central / AI Agents). Zapier Tables and Zapier Forms are separate storage tools.
                </p>
                <p>
                  <strong>2. Why searching "social media auto post" in Zapier search returns no template:</strong><br />
                  The main Zapier search bar searches the <em>public public template store</em>. "Social Media Auto-Post" is your own private workflow name. To open it:
                </p>
                <ol className="list-decimal pl-5 space-y-1 font-semibold text-sky-900">
                  <li>Go to <a href="https://zapier.com/app/zaps" target="_blank" rel="noreferrer" className="underline text-sky-700">zapier.com/app/zaps</a> (log in with your authorized APWTH account).</li>
                  <li>In the left sidebar menu, click <strong>"Zaps"</strong> (or <strong>"Bots / AI Agents"</strong>).</li>
                  <li>Under <strong>"My Zaps"</strong>, you will see your saved draft listed. Click on it to open the editor.</li>
                  <li>If you are creating a new workflow from scratch, click <strong>+ Create</strong> &rarr; <strong>Zap</strong>.</li>
                </ol>
              </div>
            </div>

            {/* Status Checklist Banner */}
            <div className="bg-slate-900 text-white p-5 rounded-2xl space-y-3 border border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-amber-400 bg-amber-950 px-2.5 py-0.5 rounded-full border border-amber-800">
                  APWTH AUTOMATION DIAGNOSTIC
                </span>
                <span className="text-xs text-slate-400 font-mono">APWTH™ Admin Account</span>
              </div>
              <h4 className="text-sm font-bold text-slate-100">3 Blocking Launch Errors &amp; Exact Fixes</h4>
              <p className="text-xs text-slate-300 leading-relaxed">
                Your AI agent is currently blocked from publishing because of trigger settings, unmapped Google Sheet parameters, and missing Pinterest credentials. Follow these exact steps inside your Zapier account to flip the workflow switch to <strong>"Live"</strong>.
              </p>
            </div>

            {/* Error 1 Fix */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center text-xs font-bold">1</span>
                  <h4 className="font-bold text-slate-800 text-sm">Fix Trigger: Switch from Manual/MCP to 'Schedule by Zapier'</h4>
                </div>
                <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded border border-amber-200">
                  Monthly at 1:00 AM PST
                </span>
              </div>

              <div className="text-xs text-slate-600 space-y-2">
                <p><strong>Current Problem:</strong> The trigger is currently set to <em>"Trigger via Zaps &amp; MCP"</em>, which requires manual clicking.</p>
                <p><strong>Step-by-Step Fix inside Zapier:</strong></p>
                <ol className="list-decimal pl-5 space-y-1 text-slate-700">
                  <li>Click on Step 1 (the <strong>Trigger Step</strong>) at the top of your Zap in Zapier.</li>
                  <li>In the App search bar, select <strong>Schedule by Zapier</strong>.</li>
                  <li>In the <strong>Event</strong> dropdown, select <strong>Every Month</strong>.</li>
                  <li>Under <strong>Trigger Setup</strong>:
                    <ul className="list-disc pl-4 text-slate-600 mt-1">
                      <li><strong>Day of the Month:</strong> Select <code>1st</code></li>
                      <li><strong>Time of Day:</strong> Select <code>1:00 AM</code></li>
                      <li><strong>Timezone:</strong> Select <code>America/Los_Angeles (PST/PDT)</code></li>
                    </ul>
                  </li>
                  <li>Click <strong>Test Trigger</strong> &amp; <strong>Continue</strong>.</li>
                </ol>
              </div>
            </div>

            {/* Error 2 Fix */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center text-xs font-bold">2</span>
                  <h4 className="font-bold text-slate-800 text-sm">Fix Google Sheets Parameters (Lookup &amp; Update Rows)</h4>
                </div>
                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200">
                  Spreadsheet Mapping
                </span>
              </div>

              <div className="text-xs text-slate-600 space-y-2">
                <p><strong>Current Problem:</strong> "Lookup Spreadsheet Rows" and "Update Spreadsheet Row" have blank required fields.</p>
                <p><strong>Step-by-Step Parameter Mapping:</strong></p>
                <div className="grid sm:grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200 text-slate-700 font-mono text-[11px]">
                  <div>
                    <span className="font-bold text-slate-900 block mb-1">Lookup Spreadsheet Rows:</span>
                    <div>Drive: My Google Drive (Authorized Account)</div>
                    <div>Spreadsheet: APWTH Social Media Schedule</div>
                    <div>Worksheet: Content Schedule</div>
                    <div>Lookup Column: Status</div>
                    <div>Lookup Value: Ready to Post</div>
                  </div>

                  <div>
                    <span className="font-bold text-slate-900 block mb-1">Update Spreadsheet Row:</span>
                    <div>Spreadsheet: APWTH Social Media Schedule</div>
                    <div>Row ID: Custom &rarr; Step 2 (Row ID)</div>
                    <div>Status: Posted</div>
                    <div>Published Date: Zapier Meta Human Now</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Error 3 Fix - Pinterest */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center text-xs font-bold">3</span>
                  <h4 className="font-bold text-slate-800 text-sm">Authenticate APWTH Pinterest Account &amp; 'Create Pin' Action</h4>
                </div>
                <span className="text-[10px] font-bold bg-rose-50 text-rose-700 px-2 py-0.5 rounded border border-rose-200">
                  Direct Pinterest App Action
                </span>
              </div>

              <div className="text-xs text-slate-600 space-y-2">
                <p><strong>Step 1: Authenticate Pinterest Account in Zapier</strong></p>
                <ol className="list-decimal pl-5 space-y-1 text-slate-700">
                  <li>In your Zapier workflow, click <strong>+ Add Step</strong> after your AI Content step.</li>
                  <li>Search for <strong>Pinterest</strong> and select it as the App.</li>
                  <li>In the <strong>Event</strong> field, select <strong>Create Pin</strong>.</li>
                  <li>Under <strong>Account</strong>, click <strong>Connect a new account</strong> or sign in.</li>
                  <li>A Pinterest popup will appear: Log in with your APWTH Pinterest credentials and click <strong>Authorize</strong>.</li>
                </ol>

                <p className="pt-2"><strong>Step 2: Configure the 'Create Pin' Fields</strong></p>
                <div className="bg-rose-50/60 border border-rose-200 p-3 rounded-xl space-y-1 font-mono text-[11px] text-rose-950">
                  <div><strong>Board:</strong> Select your Pinterest Board (e.g., <em>A Place Where There's Hope™ (APWTH™) Empowerment &amp; Community Programs</em>)</div>
                  <div><strong>Image URL:</strong> Map to Google Sheets / AI output field: <code>Image URL</code></div>
                  <div><strong>Title:</strong> Map to <code>Pin Title</code></div>
                  <div><strong>Description:</strong> Map to <code>Pin Description</code> &amp; hashtags (<code>#YouthPrograms #ConstructionTrades #SecondChanceAtLife</code>)</div>
                  <div><strong>Destination Link:</strong> Enter <code>https://apwth.org</code></div>
                </div>

                <p className="pt-1">
                  <strong>Final Step:</strong> Click <strong>Test Step</strong> to post a test pin to your Pinterest board. Once verified, flip the top toggle switch in Zapier from "Draft" to <strong>"ON" (Live)</strong>!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Gmail View */}
        {activeTab === 'gmail' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Mail className="h-5 w-5 text-rose-600" />
                  Gmail Executive Communication Center
                </h3>
                <p className="text-xs text-slate-500">Dispatch official emails, program announcements, and court compliance updates directly through your Google Workspace account.</p>
              </div>
              <a 
                href="https://mail.google.com" 
                target="_blank" 
                rel="noreferrer"
                className="px-3 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 self-start transition-colors"
              >
                <span>Open Gmail Inbox</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {token ? (
              <form onSubmit={handleSendEmail} className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
                <h4 className="text-xs font-extrabold uppercase text-slate-700 tracking-wider flex items-center gap-2">
                  <Send className="h-4 w-4 text-rose-600" />
                  Compose &amp; Dispatch Gmail Message
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">To (Recipient Email)</label>
                    <input
                      type="email"
                      placeholder="e.g. participant@example.com or court@lacourts.org"
                      value={gmailTo}
                      onChange={(e) => setGmailTo(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Subject Line</label>
                    <input
                      type="text"
                      placeholder="e.g. APWTH Program Compliance Review - Prop 36"
                      value={gmailSubject}
                      onChange={(e) => setGmailSubject(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Email Body</label>
                  <textarea
                    rows={4}
                    placeholder="Write your email body here..."
                    value={gmailBody}
                    onChange={(e) => setGmailBody(e.target.value)}
                    className="w-full text-xs p-3 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                    required
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] text-slate-400 font-mono">
                    Dispatched from {user?.email || 'authenticated Gmail account'}
                  </span>
                  <button
                    type="submit"
                    disabled={isSendingEmail}
                    className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-2 shrink-0"
                  >
                    <Send className="h-4 w-4" />
                    <span>{isSendingEmail ? 'Sending via Gmail...' : 'Send Message'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-3">
                <Mail className="h-8 w-8 text-slate-400 mx-auto" />
                <h4 className="text-xs font-bold text-slate-700">Gmail Authentication Required</h4>
                <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                  Click 'Sign in with Google Workspace' at the top of this console to connect your Gmail account and start composing emails.
                </p>
              </div>
            )}

            {/* Recent Messages preview */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                <span>Recent Inbox Thread Identifiers</span>
                <button onClick={fetchActiveTabData} className="text-rose-600 hover:underline flex items-center gap-1">
                  <RefreshCw className={`h-3 w-3 ${loadingData ? 'animate-spin' : ''}`} /> Sync Inbox
                </button>
              </div>

              {loadingData ? (
                <div className="py-8 text-center text-xs text-slate-400">Loading Gmail messages...</div>
              ) : gmailMessages.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {gmailMessages.map((msg: any) => (
                    <div key={msg.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Mail className="h-4 w-4 text-rose-500 shrink-0" />
                        <div className="min-w-0">
                          <span className="block text-xs font-bold text-slate-800 truncate">{msg.subject || `ID: ${msg.id}`}</span>
                          <span className="block text-[10px] text-slate-400 truncate">{msg.from || `Thread: ${msg.threadId}`}</span>
                        </div>
                      </div>
                      <a 
                        href={`https://mail.google.com/mail/u/0/#inbox/${msg.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] font-bold text-rose-600 hover:underline flex items-center gap-1 shrink-0"
                      >
                        <span>View</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 bg-slate-50 border border-slate-100 rounded-xl text-center text-xs text-slate-500">
                  {token ? 'No recent messages found or inbox sync pending.' : 'Sign in above to inspect Gmail threads.'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Contacts View */}
        {activeTab === 'contacts' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Contact className="h-5 w-5 text-blue-600" />
                  Google Contacts (People API)
                </h3>
                <p className="text-xs text-slate-500">
                  Synchronize client contacts, court probation officers, case managers, and partner agencies with your Google Contacts.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={fetchActiveTabData}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                  <span>Sync Contacts</span>
                </button>
                <a 
                  href="https://contacts.google.com" 
                  target="_blank" 
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Open Contacts Web</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {token ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Create Contact Form */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                    <UserPlus className="h-4 w-4 text-blue-600" />
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Add New Google Contact</h4>
                  </div>

                  <form onSubmit={handleCreateContact} className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Full / Given Name *</label>
                      <input
                        type="text"
                        placeholder="e.g. Maria Gonzalez"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Email Address</label>
                      <input
                        type="email"
                        placeholder="maria.g@example.com"
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        placeholder="(310) 555-0199"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Organization / Program Affiliation</label>
                      <input
                        type="text"
                        placeholder="e.g. APWTH Prop 36 Participant"
                        value={contactOrg}
                        onChange={(e) => setContactOrg(e.target.value)}
                        className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isCreatingContact}
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <UserPlus className="h-4 w-4" />
                      <span>{isCreatingContact ? 'Saving to Google...' : 'Save to Google Contacts'}</span>
                    </button>
                  </form>
                </div>

                {/* Contacts List */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <span>Synchronized Google Contacts ({contactsList.length})</span>
                    <span className="text-[10px] text-slate-400 font-mono">People API v1</span>
                  </div>

                  {loadingData ? (
                    <div className="py-12 text-center text-xs text-slate-400">Loading contacts from Google...</div>
                  ) : contactsList.length > 0 ? (
                    <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                      {contactsList.map((contact: any, idx: number) => {
                        const name = contact.names?.[0]?.displayName || 'Unnamed Contact';
                        const email = contact.emailAddresses?.[0]?.value;
                        const phone = contact.phoneNumbers?.[0]?.value;
                        const org = contact.organizations?.[0]?.name;
                        const photo = contact.photos?.[0]?.url;

                        return (
                          <div key={contact.resourceName || idx} className="p-3 bg-white border border-slate-200 rounded-xl flex items-center justify-between gap-3 shadow-2xs hover:border-blue-300 transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                              {photo ? (
                                <img src={photo} alt={name} className="w-8 h-8 rounded-full object-cover shrink-0" />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs shrink-0">
                                  {name.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <span className="block text-xs font-bold text-slate-800 truncate">{name}</span>
                                <div className="flex flex-wrap gap-x-2 text-[10px] text-slate-500 font-mono">
                                  {email && <span>{email}</span>}
                                  {phone && <span>• {phone}</span>}
                                  {org && <span className="text-blue-600 font-semibold">• {org}</span>}
                                </div>
                              </div>
                            </div>
                            <span className="text-[9px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono shrink-0">
                              Connected
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-8 bg-slate-50 border border-slate-200 rounded-xl text-center text-xs text-slate-500">
                      No contacts found in Google account or contacts list is empty. Use the form on the left to add your first participant or partner contact.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-3">
                <Contact className="h-8 w-8 text-blue-500 mx-auto" />
                <h4 className="text-xs font-bold text-slate-700">Google Contacts Authentication Required</h4>
                <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                  Click 'Sign in with Google Workspace' at the top of this hub to authorize access to your Google Contacts and participant directories.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Google Chat View */}
        {activeTab === 'chat' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-emerald-600" />
                  Google Chat Spaces &amp; Team Messaging
                </h3>
                <p className="text-xs text-slate-500">
                  Collaborate across administrative spaces, counselor check-ins, and emergency disaster relief dispatch channels.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={fetchActiveTabData}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                  <span>Sync Spaces</span>
                </button>
                <a 
                  href="https://chat.google.com" 
                  target="_blank" 
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>Open Google Chat</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            {token ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Spaces Column */}
                <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <MessageCircle className="h-4 w-4 text-emerald-600" />
                      Spaces ({chatSpaces.length})
                    </span>
                  </div>

                  {/* Create New Space */}
                  <form onSubmit={handleCreateSpace} className="flex gap-1.5">
                    <input
                      type="text"
                      placeholder="New space name..."
                      value={newSpaceTitle}
                      onChange={(e) => setNewSpaceTitle(e.target.value)}
                      className="flex-1 text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    />
                    <button
                      type="submit"
                      disabled={isCreatingSpace || !newSpaceTitle.trim()}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </form>

                  {/* Spaces List */}
                  <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                    {chatSpaces.map((space: any) => {
                      const isSelected = selectedSpace?.name === space.name;
                      return (
                        <div
                          key={space.name}
                          onClick={() => {
                            setSelectedSpace(space);
                            loadSpaceMessages(space.name);
                          }}
                          className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-emerald-50 border-emerald-400 font-bold text-emerald-950 shadow-2xs'
                              : 'bg-slate-50 border-slate-200 hover:bg-white text-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate">{space.displayName || space.name}</span>
                            <span className="text-[9px] uppercase font-mono text-slate-400 shrink-0">
                              {space.spaceType || 'Space'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                    {chatSpaces.length === 0 && (
                      <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg text-center text-xs text-slate-500">
                        No active chat spaces found in account.
                      </div>
                    )}
                  </div>
                </div>

                {/* Messages & Chat Box */}
                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 flex flex-col justify-between min-h-[460px]">
                  {selectedSpace ? (
                    <>
                      <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-bold text-slate-800">
                            {selectedSpace.displayName || selectedSpace.name}
                          </h4>
                          <span className="text-[10px] text-slate-400 font-mono">
                            Resource: {selectedSpace.name}
                          </span>
                        </div>
                        <button
                          onClick={() => loadSpaceMessages(selectedSpace.name)}
                          className="text-xs text-emerald-600 hover:underline flex items-center gap-1"
                        >
                          <RefreshCw className="h-3 w-3" /> Refresh
                        </button>
                      </div>

                      {/* Messages Stream */}
                      <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] p-2 bg-slate-50 rounded-xl border border-slate-100">
                        {chatMessages.length > 0 ? (
                          chatMessages.map((msg: any) => (
                            <div key={msg.name} className="p-2.5 bg-white rounded-lg border border-slate-200 shadow-2xs space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                                <span className="font-bold text-emerald-700">
                                  {msg.sender?.displayName || msg.sender?.name || 'Member'}
                                </span>
                                <span>{msg.createTime ? new Date(msg.createTime).toLocaleTimeString() : ''}</span>
                              </div>
                              <p className="text-xs text-slate-800 leading-relaxed font-sans">
                                {msg.text}
                              </p>
                            </div>
                          ))
                        ) : (
                          <div className="py-12 text-center text-xs text-slate-400">
                            No messages currently loaded in this space.
                          </div>
                        )}
                      </div>

                      {/* Chat Input Form with Mandatory User Confirmation */}
                      <form onSubmit={handleSendChatMessage} className="space-y-2 pt-2">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder={`Message ${selectedSpace.displayName || 'space'}... (Confirmation required before sending)`}
                            value={chatMessageText}
                            onChange={(e) => setChatMessageText(e.target.value)}
                            className="flex-1 text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                            required
                          />
                          <button
                            type="submit"
                            disabled={isSendingChat || !chatMessageText.trim()}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 shrink-0 shadow-xs"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>{isSendingChat ? 'Sending...' : 'Send'}</span>
                          </button>
                        </div>
                        <span className="text-[10px] text-slate-400 block">
                          * As a security precaution for Google Workspace, sending messages requires confirmation in the browser prompt.
                        </span>
                      </form>
                    </>
                  ) : (
                    <div className="py-20 text-center text-xs text-slate-500">
                      Select a Google Chat space from the left to view and participate in discussions.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-8 bg-slate-50 border border-slate-200 rounded-xl text-center space-y-3">
                <MessageSquare className="h-8 w-8 text-emerald-500 mx-auto" />
                <h4 className="text-xs font-bold text-slate-700">Google Chat Authentication Required</h4>
                <p className="text-[11px] text-slate-500 max-w-md mx-auto">
                  Click 'Sign in with Google Workspace' at the top of this hub to authorize Google Chat messaging and space interaction.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Google Keep View */}
        {activeTab === 'keep' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <StickyNote className="h-5 w-5 text-amber-500" />
                  Google Keep Notes &amp; Case Scratchpad
                </h3>
                <p className="text-xs text-slate-500">
                  Capture case reminders, court checklist notes, and probation reporting scratchpads.
                </p>
              </div>
              <a 
                href="https://keep.google.com" 
                target="_blank" 
                rel="noreferrer"
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl inline-flex items-center gap-1.5 shadow-xs transition-colors self-start sm:self-auto cursor-pointer"
              >
                <span>Launch Google Keep</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {/* Architecture / Enterprise Delegation Banner */}
            <div className="p-4 bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl text-xs space-y-1.5 shadow-2xs">
              <div className="flex items-center gap-2 font-bold text-amber-950">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                <span>Google Keep API Architecture &amp; Integration Guidelines</span>
              </div>
              <p className="text-amber-800 leading-relaxed text-[11px]">
                The official <strong>Google Keep API (<code>keep.googleapis.com</code>)</strong> is an enterprise-only API restricted to Google Workspace domain-wide delegation in the Workspace Admin console. Consumer accounts and non-delegated client popups cannot authorize standard Keep scopes. Use this integrated scratchpad for immediate casework capture and click <strong>"Launch Google Keep"</strong> above to sync with your master Keep boards.
              </p>
            </div>

            {/* Scratchpad Form */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Plus className="h-4 w-4 text-amber-500" />
                  New Casework Note
                </h4>

                <form onSubmit={handleSaveKeepNote} className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Note Title</label>
                    <input
                      type="text"
                      placeholder="e.g. Compton Court Progress Report Date"
                      value={newKeepTitle}
                      onChange={(e) => setNewKeepTitle(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Content / Checklist</label>
                    <textarea
                      rows={5}
                      placeholder="Write notes, checklist items, or reminder details..."
                      value={newKeepContent}
                      onChange={(e) => setNewKeepContent(e.target.value)}
                      className="w-full text-xs p-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Save Note to Scratchpad</span>
                  </button>
                </form>
              </div>

              {/* Notes Grid */}
              <div className="lg:col-span-8 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <span>Saved Notes &amp; Action Reminders ({keepNotes.length})</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {keepNotes.map((note) => (
                    <div key={note.id} className="p-4 bg-amber-50/50 border border-amber-200 rounded-2xl shadow-2xs space-y-2.5 flex flex-col justify-between hover:border-amber-300 transition-colors">
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h5 className="text-xs font-bold text-slate-900 leading-snug">{note.title}</h5>
                          <span className="text-[10px] text-amber-700 font-mono shrink-0">{note.date}</span>
                        </div>
                        <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                          {note.content}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(`${note.title}\n\n${note.content}`);
                            setActionSuccess(`Copied note "${note.title}" to clipboard!`);
                            setTimeout(() => setActionSuccess(null), 3000);
                          }}
                          className="text-amber-800 hover:text-amber-950 font-bold"
                        >
                          Copy Note
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteKeepNote(note.id, note.title)}
                          className="text-red-600 hover:text-red-800 font-bold cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Drive View */}
        {activeTab === 'drive' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Folder className="h-5 w-5 text-sky-600" />
                  Google Drive Cloud Vault
                </h3>
                <p className="text-xs text-slate-500">Access program archives, housing lists, and court referral templates.</p>
              </div>
              <a 
                href="https://drive.google.com" 
                target="_blank" 
                rel="noreferrer"
                className="px-3 py-1.5 bg-sky-50 border border-sky-200 text-sky-700 hover:bg-sky-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 self-start transition-colors"
              >
                <span>Open Drive</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {token && (
              <form onSubmit={handleCreateFolder} className="flex gap-2">
                <input
                  type="text"
                  placeholder="New Folder Name (e.g. 2026 Pomona Cohort)"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 w-full max-w-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Drive Folder</span>
                </button>
              </form>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                <span>Recent Files</span>
                <button onClick={fetchActiveTabData} className="text-sky-600 hover:underline flex items-center gap-1">
                  <RefreshCw className={`h-3 w-3 ${loadingData ? 'animate-spin' : ''}`} /> Reload
                </button>
              </div>

              {loadingData ? (
                <div className="py-8 text-center text-xs text-slate-400">Loading Google Drive contents...</div>
              ) : driveFiles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {driveFiles.map((f: any) => (
                    <a
                      key={f.id}
                      href={f.webViewLink || 'https://drive.google.com'}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3.5 border border-slate-200 rounded-xl hover:border-sky-300 hover:bg-sky-50/30 transition-all flex items-center justify-between group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Folder className="h-5 w-5 text-sky-500 shrink-0" />
                        <div className="min-w-0">
                          <span className="block text-xs font-bold text-slate-800 truncate group-hover:text-sky-700">{f.name}</span>
                          <span className="block text-[10px] text-slate-400">{f.mimeType?.split('.').pop()}</span>
                        </div>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400 group-hover:text-sky-600 shrink-0" />
                    </a>
                  ))}
                </div>
              ) : (
                <div className="p-6 bg-slate-50 border border-slate-100 rounded-xl text-center text-xs text-slate-500">
                  {token ? 'No drive files fetched or empty directory. Try creating a folder above!' : 'Sign in with Google Workspace above to view live Drive items.'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Calendar View */}
        {activeTab === 'calendar' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-emerald-600" />
                  Google Calendar Court &amp; Class Scheduler
                </h3>
                <p className="text-xs text-slate-500">Coordinate court hearings, group classes, and counselor check-ins.</p>
              </div>
              <a 
                href="https://calendar.google.com" 
                target="_blank" 
                rel="noreferrer"
                className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 self-start transition-colors"
              >
                <span>Open Calendar</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {token && (
              <form onSubmit={handleCreateEvent} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Event Summary (e.g. Court Review Hearing - Pomona)"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  className="text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 w-full max-w-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Schedule Event</span>
                </button>
              </form>
            )}

            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Upcoming Schedule</h4>
              {calendarEvents.length > 0 ? (
                <div className="space-y-2">
                  {calendarEvents.map((evt: any) => (
                    <div key={evt.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                      <div>
                        <span className="block text-xs font-bold text-slate-800">{evt.summary}</span>
                        <span className="block text-[10px] text-slate-500 font-mono">
                          {evt.start?.dateTime ? new Date(evt.start.dateTime).toLocaleString() : 'All day'}
                        </span>
                      </div>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-md">Scheduled</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 bg-slate-50 border border-slate-100 rounded-xl text-center text-xs text-slate-500">
                  {token ? 'No upcoming calendar events found.' : 'Sign in with Google Workspace to sync live calendar appointments.'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Sheets View */}
        {activeTab === 'sheets' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                  Google Sheets Data Registers
                </h3>
                <p className="text-xs text-slate-500">Manage real-time housing logs, attendance tallies, and financial reports.</p>
              </div>
              <a 
                href="https://sheets.google.com" 
                target="_blank" 
                rel="noreferrer"
                className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 self-start transition-colors"
              >
                <span>Open Google Sheets</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {token ? (
              <form onSubmit={handleCreateSheet} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Spreadsheet Title (e.g. 2026 Housing Matrix)"
                  value={sheetTitle}
                  onChange={(e) => setSheetTitle(e.target.value)}
                  className="text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 w-full max-w-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Spreadsheet</span>
                </button>
              </form>
            ) : (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                Sign in with Google above to list, preview, and create live Google Sheets.
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                <span>Your Google Spreadsheets ({sheetsFiles.length})</span>
                <button onClick={fetchActiveTabData} className="text-emerald-600 hover:underline flex items-center gap-1 cursor-pointer">
                  <RefreshCw className={`h-3 w-3 ${loadingData ? 'animate-spin' : ''}`} /> Reload
                </button>
              </div>

              {sheetsFiles.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {sheetsFiles.map((f: any) => (
                    <div key={f.id} className="p-3.5 border border-slate-200 rounded-xl flex items-center justify-between gap-2 bg-slate-50/60">
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-slate-800 truncate">{f.name}</span>
                        <button
                          type="button"
                          onClick={() => handlePreviewSheet(f)}
                          className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer mt-0.5"
                        >
                          Preview Rows (A1:E10)
                        </button>
                      </div>
                      <a href={f.webViewLink || 'https://sheets.google.com'} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-emerald-600 shrink-0">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>
                  ))}
                </div>
              )}

              {selectedSheetPreview && (
                <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-900">Preview: {selectedSheetPreview.title}</span>
                    <button onClick={() => setSelectedSheetPreview(null)} className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer">Close</button>
                  </div>
                  {selectedSheetPreview.rows.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] text-left border-collapse">
                        <tbody>
                          {selectedSheetPreview.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="border-b border-emerald-100">
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="px-2 py-1 text-slate-700 font-mono whitespace-nowrap">{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">This spreadsheet has no data in A1:E10 yet.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Docs View */}
        {activeTab === 'docs' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-blue-600" />
                  Google Docs Program Syllabi &amp; Compliance
                </h3>
                <p className="text-xs text-slate-500">Draft, edit, and archive official curriculum documents and legal agreements.</p>
              </div>
              <a 
                href="https://docs.google.com" 
                target="_blank" 
                rel="noreferrer"
                className="px-3 py-1.5 bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 self-start transition-colors"
              >
                <span>Open Google Docs</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {token ? (
              <form onSubmit={handleCreateDoc} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Document Title (e.g. Domestic Violence 52-Week Syllabus)"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 w-full max-w-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Google Doc</span>
                </button>
              </form>
            ) : (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                Sign in with Google above to browse and create live Google Docs.
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                <span>Recent Google Docs ({docsFiles.length})</span>
                <button onClick={fetchActiveTabData} className="text-blue-600 hover:underline flex items-center gap-1 cursor-pointer">
                  <RefreshCw className={`h-3 w-3 ${loadingData ? 'animate-spin' : ''}`} /> Reload
                </button>
              </div>
              {docsFiles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {docsFiles.map((f: any) => (
                    <a
                      key={f.id}
                      href={f.webViewLink || `https://docs.google.com/document/d/${f.id}/edit`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3.5 border border-slate-200 rounded-xl hover:border-blue-300 hover:bg-blue-50/30 transition-all flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                        <span className="text-xs font-bold text-slate-800 truncate">{f.name}</span>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    </a>
                  ))}
                </div>
              ) : token && !loadingData ? (
                <div className="p-5 bg-slate-50 border border-slate-100 rounded-xl text-center text-xs text-slate-500">
                  No Google Docs found yet. Create your first document above.
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* Tasks View */}
        {activeTab === 'tasks' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <CheckSquare className="h-5 w-5 text-indigo-600" />
                  Google Tasks Administrative Workflow
                </h3>
                <p className="text-xs text-slate-500">Assign counselor action items, court follow-ups, and partner deliverables.</p>
              </div>
            </div>

            {token && (
              <form onSubmit={handleCreateTask} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Task Name (e.g. Verify Pomona Unified School District Agreement)"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full max-w-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Task</span>
                </button>
              </form>
            )}

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">My Tasks</h4>
              {tasksList.length > 0 ? (
                <div className="space-y-2">
                  {tasksList.map((t: any) => (
                    <div key={t.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => handleToggleTask(t)}
                        className="flex items-center gap-2.5 text-left cursor-pointer"
                      >
                        <CheckSquare className={`h-4 w-4 ${t.status === 'completed' ? 'text-emerald-600' : 'text-indigo-500'}`} />
                        <span className={`text-xs font-bold ${t.status === 'completed' ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                          {t.title}
                        </span>
                      </button>
                      <span className="text-[10px] text-slate-400 font-mono">{t.status}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 bg-slate-50 border border-slate-100 rounded-xl text-center text-xs text-slate-500">
                  {token ? 'No tasks found.' : 'Sign in with Google above to load Google Tasks.'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Forms View */}
        {activeTab === 'forms' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <FileCheck className="h-5 w-5 text-purple-600" />
                  Google Forms Feedback &amp; Intakes
                </h3>
                <p className="text-xs text-slate-500">Create intake surveys, browse existing forms, and check live response counts via Google Forms API.</p>
              </div>
              <a 
                href="https://forms.google.com" 
                target="_blank" 
                rel="noreferrer"
                className="px-3 py-1.5 bg-purple-50 border border-purple-200 text-purple-700 hover:bg-purple-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 self-start transition-colors"
              >
                <span>Google Forms Portal</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {token ? (
              <form onSubmit={handleCreateForm} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Form Title (e.g. Inglewood Bath House Intake Survey)"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 w-full max-w-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Google Form</span>
                </button>
              </form>
            ) : (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                Sign in with Google above to create and manage live Google Forms.
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                <span>Your Google Forms ({formsFiles.length})</span>
                <button onClick={fetchActiveTabData} className="text-purple-600 hover:underline flex items-center gap-1 cursor-pointer">
                  <RefreshCw className={`h-3 w-3 ${loadingData ? 'animate-spin' : ''}`} /> Reload
                </button>
              </div>
              {formsFiles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {formsFiles.map((f: any) => (
                    <div key={f.id} className="p-3.5 border border-slate-200 rounded-xl flex items-center justify-between gap-2 bg-slate-50/60">
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-slate-800 truncate">{f.name}</span>
                        <button
                          type="button"
                          onClick={() => handleInspectFormResponses(f)}
                          className="text-[11px] font-semibold text-purple-700 hover:underline cursor-pointer mt-0.5"
                        >
                          Check Response Count
                        </button>
                      </div>
                      <a href={f.webViewLink || `https://docs.google.com/forms/d/${f.id}/edit`} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-purple-600 shrink-0">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>
                  ))}
                </div>
              ) : token && !loadingData ? (
                <div className="p-5 bg-slate-50 border border-slate-100 rounded-xl text-center text-xs text-slate-500">
                  No Google Forms found yet. Create a new form above.
                </div>
              ) : null}

              {selectedFormInfo && (
                <div className="p-4 bg-purple-50 border border-purple-200 rounded-xl flex items-center justify-between text-xs">
                  <span className="font-bold text-purple-900">
                    "{selectedFormInfo.title}" has {selectedFormInfo.responseCount} submitted response(s).
                  </span>
                  <button onClick={() => setSelectedFormInfo(null)} className="text-purple-700 hover:underline cursor-pointer">Close</button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Meet View */}
        {activeTab === 'meet' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Video className="h-5 w-5 text-emerald-600" />
                  Google Meet Virtual Counseling Spaces
                </h3>
                <p className="text-xs text-slate-500">Launch instant encrypted video consultation rooms for counselors and clients.</p>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleCreateMeet}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center gap-2 shadow-sm cursor-pointer transition-colors"
              >
                <Video className="h-4 w-4" />
                <span>Generate Video Consultation Space</span>
              </button>

              {createdMeetLink && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                  <span className="text-xs font-bold text-emerald-900 block">Meeting Space Ready:</span>
                  <a 
                    href={createdMeetLink} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="text-xs font-mono font-bold text-emerald-700 hover:underline flex items-center gap-1"
                  >
                    <span>{createdMeetLink}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Classroom View */}
        {activeTab === 'classroom' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-amber-600" />
                  Google Classroom Educational Courses
                </h3>
                <p className="text-xs text-slate-500">Coordinate structured modules for Anger Management, Parenting, and Prop 36.</p>
              </div>
              <a 
                href="https://classroom.google.com" 
                target="_blank" 
                rel="noreferrer"
                className="px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-700 hover:bg-amber-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 self-start transition-colors"
              >
                <span>Google Classroom</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Classroom Courses</h4>
              {coursesList.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {coursesList.map((c: any) => (
                    <div key={c.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                      <span className="block text-xs font-bold text-slate-800">{c.name}</span>
                      <span className="block text-[10px] text-slate-400">{c.section || 'General Cohort'}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-6 bg-slate-50 border border-slate-100 rounded-xl text-center text-xs text-slate-500">
                  {token ? 'No Google Classroom courses found for this account.' : 'Sign in with Google above to load Google Classroom courses.'}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Slides View */}
        {activeTab === 'slides' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
                  <Presentation className="h-5 w-5 text-orange-600" />
                  Google Slides Class Presentation Decks
                </h3>
                <p className="text-xs text-slate-500">Create and browse live presentation decks for group counseling sessions via Google Slides API.</p>
              </div>
              <a 
                href="https://slides.google.com" 
                target="_blank" 
                rel="noreferrer"
                className="px-3 py-1.5 bg-orange-50 border border-orange-200 text-orange-700 hover:bg-orange-100 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 self-start transition-colors"
              >
                <span>Google Slides Studio</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            {token ? (
              <form onSubmit={handleCreatePresentation} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Deck Title (e.g. Anger Management Week 1 Orientation)"
                  value={slideTitle}
                  onChange={(e) => setSlideTitle(e.target.value)}
                  className="text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 w-full max-w-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-colors flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Slide Deck</span>
                </button>
              </form>
            ) : (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500">
                Sign in with Google above to browse and create live Google Slides decks.
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider">
                <span>Recent Slide Decks ({slidesFiles.length})</span>
                <button onClick={fetchActiveTabData} className="text-orange-600 hover:underline flex items-center gap-1 cursor-pointer">
                  <RefreshCw className={`h-3 w-3 ${loadingData ? 'animate-spin' : ''}`} /> Reload
                </button>
              </div>
              {slidesFiles.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {slidesFiles.map((f: any) => (
                    <a
                      key={f.id}
                      href={f.webViewLink || `https://docs.google.com/presentation/d/${f.id}/edit`}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3.5 border border-slate-200 rounded-xl hover:border-orange-300 hover:bg-orange-50/30 transition-all flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Presentation className="h-4 w-4 text-orange-600 shrink-0" />
                        <span className="text-xs font-bold text-slate-800 truncate">{f.name}</span>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    </a>
                  ))}
                </div>
              ) : token && !loadingData ? (
                <div className="p-5 bg-slate-50 border border-slate-100 rounded-xl text-center text-xs text-slate-500">
                  No Google Slides presentations found yet. Create your first deck above.
                </div>
              ) : null}
            </div>
          </div>
        )}

      </div>

      {/* Explicit User Confirmation Modal for Workspace Mutations */}
      {pendingConfirmation && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
              <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
              <span>{pendingConfirmation.title}</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
              {pendingConfirmation.description}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={confirmRunning}
                onClick={() => setPendingConfirmation(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmRunning}
                onClick={async () => {
                  setConfirmRunning(true);
                  try {
                    await pendingConfirmation.onConfirm();
                  } finally {
                    setConfirmRunning(false);
                    setPendingConfirmation(null);
                  }
                }}
                className={`px-4 py-2 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                  pendingConfirmation.variant === 'rose'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : pendingConfirmation.variant === 'blue'
                    ? 'bg-blue-600 hover:bg-blue-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {confirmRunning ? 'Processing...' : pendingConfirmation.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
