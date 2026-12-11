import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { 
  collection, onSnapshot, doc, updateDoc, deleteDoc, addDoc, query, orderBy, increment
} from 'firebase/firestore';
import { 
  Calendar, Phone, FileText, CheckCircle, FolderOpen, Play, Volume2, VolumeX, PlusCircle, 
  Building, Database, Terminal, Search, Plus, Trash2, HelpCircle, Send, DollarSign, Award, 
  Activity, FileCheck, ArrowRight, RefreshCw, Layers, ShieldCheck, CheckSquare, Square,
  Download, Upload, Sparkles, Filter, Check, X, FileSpreadsheet, UserPlus, ChevronRight
} from 'lucide-react';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || 'unauthenticated',
      email: auth.currentUser?.email || 'unauthenticated'
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

// Interfaces
interface Milestone {
  id: string;
  task: string;
  targetDate: string;
  category: string;
  completed: boolean;
}

interface Inquiry {
  id: string;
  timestamp: string;
  callerName: string;
  phoneNumber: string;
  program: string;
  leadSource: string;
  transcript: string;
  status: 'New' | 'Qualified' | 'Enrolled' | 'Follow-Up';
  notes: string;
}

interface ComplianceDoc {
  id: string;
  name: string;
  folder: 'A' | 'B' | 'C'; // A = FTB Master, B = Operational Proof, C = Exclude/Duplicate
  description: string;
  syncDate: string;
  status: string;
  url: string;
}

interface Partner {
  id: string;
  name: string;
  category: 'Continuation School' | 'Adult School' | 'Trade/Vocational School' | 'Church' | 'County Agency' | 'Other';
  serviceArea: string;
  contactPerson: string;
  referralCount: number;
  sponsorshipStatus: 'Active Partner' | 'Opportunity' | 'Pending';
  notes: string;
}

interface ReentryMandate {
  id: string;
  timestamp: string;
  participantName: string;
  docketCaseNumber: string;
  assignedCertifiedClass: string;
  amountPaid: number;
  estimatedProgramTotal: number;
  isCompletionCertificateIssued: 'Yes' | 'No';
  audioCoachingNarrativesProgressPct: number;
  audioCoachingPlayCount: number;
  audioGuideMayaComplianceHeard: string;
  complianceAuditValidated: 'ACTIVE_REENTRY_MONITORING' | 'COMPLETED_SUCCESS' | 'TERMINATED_NON_COMPLIANT';
  registrationLifecycleStage: 'IN_PROGRESS_DIVERSION' | 'COMPLETED_SUCCESS' | 'PENDING_ONBOARDING';
}

interface TerminalLog {
  id: string;
  timestamp: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'PAYLOAD';
  message: string;
}

export default function WorkforcePartnerDatabase() {
  const [subTab, setSubTab] = useState<'prep' | 'leads' | 'compliance' | 'partners' | 'mandates'>('prep');
  
  // Real-time states
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [complianceDocs, setComplianceDocs] = useState<ComplianceDoc[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [mandates, setMandates] = useState<ReentryMandate[]>([]);
  
  // Audio Narrator states
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('');
  const [isPlayingId, setIsPlayingId] = useState<string | null>(null);

  // Loading states
  const [loading, setLoading] = useState(true);

  // Search/Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [folderFilter, setFolderFilter] = useState<'all' | 'A' | 'B' | 'C'>('all');
  const [partnerCategoryFilter, setPartnerCategoryFilter] = useState<string>('all');
  
  // Webinar Checklist state
  const [showAddTaskForm, setShowAddTaskForm] = useState(false);
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('Webinar Prep');
  const [newTaskDate, setNewTaskDate] = useState('2026-07-23');
  const [milestoneCategoryFilter, setMilestoneCategoryFilter] = useState('all');
  const [milestoneStatusFilter, setMilestoneStatusFilter] = useState('all');

  // Call Conversion Log form state
  const [showAddLeadForm, setShowAddLeadForm] = useState(false);
  const [newLeadName, setNewLeadName] = useState('');
  const [newLeadPhone, setNewLeadPhone] = useState('');
  const [newLeadProgram, setNewLeadProgram] = useState('Court Mandate - Prop 36');
  const [newLeadSource, setNewLeadSource] = useState('Google Ads (Pomona Class)');
  const [newLeadTranscript, setNewLeadTranscript] = useState('');
  const [newLeadStatus, setNewLeadStatus] = useState<'New' | 'Qualified' | 'Enrolled' | 'Follow-Up'>('New');
  const [newLeadNotes, setNewLeadNotes] = useState('');

  // Document Scanner Simulator state
  const [showScanner, setShowScanner] = useState(false);
  const [selectedScanTemplate, setSelectedScanTemplate] = useState('template1');
  const [customScanFile, setCustomScanFile] = useState<File | null>(null);
  const [customScanText, setCustomScanText] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scannedResult, setScannedResult] = useState<{
    name: string;
    folder: 'A' | 'B' | 'C';
    description: string;
    syncDate: string;
    status: string;
    url: string;
  } | null>(null);

  // Reentry Mandates advanced filters
  const [mandateClassFilter, setMandateClassFilter] = useState('all');
  const [mandateComplianceFilter, setMandateComplianceFilter] = useState('all');

  // Webhook log state
  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>([
    { id: '1', timestamp: new Date().toLocaleTimeString(), type: 'INFO', message: 'Pipeline Monitor Online. Ready to sync court-mandates.' }
  ]);

  // Load Speech Voices
  useEffect(() => {
    const loadVoices = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const availableVoices = window.speechSynthesis.getVoices();
        setVoices(availableVoices);
        if (availableVoices.length > 0 && !selectedVoice) {
          const defaultVoice = availableVoices.find(v => v.lang.includes('en')) || availableVoices[0];
          setSelectedVoice(defaultVoice.name);
        }
      }
    };
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [selectedVoice]);

  // Real-time Subscriptions with error handling as mandated by skill
  useEffect(() => {
    setLoading(true);
    
    // 1. Milestones subscription
    const unsubscribeMilestones = onSnapshot(collection(db, 'milestones'), (snapshot) => {
      const items: Milestone[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as Milestone);
      });
      setMilestones(items);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'milestones'));

    // 2. Inquiries subscription
    const unsubscribeInquiries = onSnapshot(collection(db, 'inquiries'), (snapshot) => {
      const items: Inquiry[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as Inquiry);
      });
      // Sort by timestamp desc
      items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      setInquiries(items);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'inquiries'));

    // 3. Compliance Docs subscription
    const unsubscribeDocs = onSnapshot(collection(db, 'compliance_docs'), (snapshot) => {
      const items: ComplianceDoc[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as ComplianceDoc);
      });
      setComplianceDocs(items);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'compliance_docs'));

    // 4. Partners subscription
    const unsubscribePartners = onSnapshot(collection(db, 'partners'), (snapshot) => {
      const items: Partner[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as Partner);
      });
      setPartners(items);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'partners'));

    // 5. Reentry Mandates subscription
    const unsubscribeMandates = onSnapshot(collection(db, 'reentry_mandates'), (snapshot) => {
      const items: ReentryMandate[] = [];
      snapshot.forEach(doc => {
        items.push({ id: doc.id, ...doc.data() } as ReentryMandate);
      });
      setMandates(items);
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'reentry_mandates'));

    return () => {
      unsubscribeMilestones();
      unsubscribeInquiries();
      unsubscribeDocs();
      unsubscribePartners();
      unsubscribeMandates();
    };
  }, []);

  // Text-To-Speech Narration function
  const handleSpeakText = (id: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    if (isPlayingId === id) {
      window.speechSynthesis.cancel();
      setIsPlayingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    if (selectedVoice) {
      const voice = voices.find(v => v.name === selectedVoice);
      if (voice) utterance.voice = voice;
    }

    utterance.onend = () => {
      setIsPlayingId(null);
    };

    setIsPlayingId(id);
    window.speechSynthesis.speak(utterance);
  };

  // 1-Click Database Seeding
  const handleSeedDatabase = async () => {
    setLoading(true);
    try {
      // Seed Milestones
      const milestonesCol = collection(db, 'milestones');
      const sampleMilestones = [
        { task: "Draft APWTH technology profile detailing the 12-week online learning platform", targetDate: "2026-07-10", category: "Webinar Prep", completed: true },
        { task: "Finish scanning Folder A - FTB Master IRS/State compliance notices", targetDate: "2026-07-12", category: "Compliance", completed: false },
        { task: "Integrate Pomona Valley AJCC guidelines ($7,500 OJT wage refund, WOTC) in proposals", targetDate: "2026-07-15", category: "Partnership", completed: false },
        { task: "Organize Youth Outreach referrals for Ganesha High & Compton Ave Center", targetDate: "2026-07-18", category: "Outreach", completed: false },
        { task: "Format professional email signatures and question guides for July 23 webinar", targetDate: "2026-07-21", category: "Presentation Prep", completed: false }
      ];
      for (const m of sampleMilestones) {
        await addDoc(milestonesCol, m);
      }

      // Seed Inquiries (Google Voice & Ad Leads)
      const inquiriesCol = collection(db, 'inquiries');
      const sampleInquiries = [
        {
          timestamp: "2026-07-06T10:15:00.000Z",
          callerName: "Marcus Brody",
          phoneNumber: "909-555-8124",
          program: "Court Mandate - Prop 36",
          leadSource: "Google Ads (Pomona Class)",
          transcript: "Hi, this is Marcus. I was given a court referral for Prop 36 diversion and I saw your advertisement on Google. I need to register for your certified class and I was hoping it works on my mobile phone. Please give me a callback at 909-555-8124. Thank you.",
          status: "New",
          notes: "Caller requires immediate intake paperwork for court clerk."
        },
        {
          timestamp: "2026-07-05T15:30:00.000Z",
          callerName: "Elena Rostova",
          phoneNumber: "310-555-4491",
          program: "Anger Management",
          leadSource: "Organic Search (Compton)",
          transcript: "Hello, my name is Elena. I need a certified Anger Management 10-week certificate program. My attorney recommended A Place Where There's Hope because of your self-paced structure. Please call back to discuss tuition rates.",
          status: "Qualified",
          notes: "Discussed $250 rate and sent checkout link."
        },
        {
          timestamp: "2026-07-04T09:12:00.000Z",
          callerName: "Deandre Smith",
          phoneNumber: "909-555-3200",
          program: "Structured Parenting",
          leadSource: "Partner Referral (Ganesha)",
          transcript: "Hey, calling about the parenting classes for young mothers and teens. Ganesha High counselor gave me your number. Can I sign up online?",
          status: "Enrolled",
          notes: "Registered in the roster successfully."
        }
      ];
      for (const i of sampleInquiries) {
        await addDoc(inquiriesCol, i);
      }

      // Seed Compliance Docs (Folder A, B, C)
      const docsCol = collection(db, 'compliance_docs');
      const sampleDocs = [
        { name: "FTB State Reinstatement & Tax-Exemption Notice (Official)", folder: "A", description: "Official Franchise Tax Board letter proving tax-exempt status reinstatement.", syncDate: "2026-07-01", status: "Verified", url: "https://pay.apwth.org/compliance/ftb-exemption" },
        { name: "City of Pomona Community Outreach Grant Application (2021–2022)", folder: "B", description: "Historic guide of municipal funding requirements proving continuous operational local trust since 2021.", syncDate: "2026-07-03", status: "Verified", url: "https://pay.apwth.org/compliance/pomona-grant-21-22" },
        { name: "Pomona Valley AJCC Workforce Partnership Flyer & OJT Info", folder: "B", description: "Marketing flyer confirming AJCC wage reimbursement plans and $7,500 employer incentives.", syncDate: "2026-07-04", status: "Active Resource", url: "https://pay.apwth.org/compliance/ajcc-ojt-flyer" },
        { name: "Obsolete Draft - Mailchimp Integration Setup (Legacy)", folder: "C", description: "Repeated pages and outdated third-party tracking configs to exclude from main filing.", syncDate: "2026-06-15", status: "Excluded", url: "https://pay.apwth.org/compliance/mailchimp-obsolete" }
      ];
      for (const d of sampleDocs) {
        await addDoc(docsCol, d);
      }

      // Seed Partners
      const partnersCol = collection(db, 'partners');
      const samplePartners = [
        { name: "Pomona Unified - Ganesha Continuation High", category: "Continuation School", serviceArea: "Pomona / Youth Outreach", contactPerson: "Counselor Henderson", referralCount: 14, sponsorshipStatus: "Active Partner", notes: "Provides direct pathway for teen co-parenting and maternal resources." },
        { name: "Pomona Adult School", category: "Adult School", serviceArea: "Pomona Valley", contactPerson: "Administrator Garcia", referralCount: 8, sponsorshipStatus: "Active Partner", notes: "Vocational and digital preparedness training referrals." },
        { name: "Tri-Community Vocational Trade School", category: "Trade/Vocational School", serviceArea: "East San Gabriel Valley", contactPerson: "Dean Miller", referralCount: 4, sponsorshipStatus: "Opportunity", notes: "Discussing certified skill pathways for re-housing candidates." },
        { name: "Compton Ave Faith Temple", category: "Church", serviceArea: "Compton Corridor", contactPerson: "Pastor Abraham", referralCount: 19, sponsorshipStatus: "Active Partner", notes: "Key focal point for street-to-classroom family guidance." },
        { name: "Los Angeles County Social Services (DPSS)", category: "County Agency", serviceArea: "Countywide", contactPerson: "Case Manager Vance", referralCount: 31, sponsorshipStatus: "Active Partner", notes: "Central referral pipeline for court-certified diversion tuition programs." }
      ];
      for (const p of samplePartners) {
        await addDoc(partnersCol, p);
      }

      // Seed Reentry Mandates
      const mandatesCol = collection(db, 'reentry_mandates');
      const sampleMandates = [
        {
          timestamp: "2026-06-19T02:00:00.000Z",
          participantName: "Caleb Sterling",
          docketCaseNumber: "26LASC773210-A",
          assignedCertifiedClass: "Certified Anger Management",
          amountPaid: 120,
          estimatedProgramTotal: 200,
          isCompletionCertificateIssued: "No",
          audioCoachingNarrativesProgressPct: 35,
          audioCoachingPlayCount: 12,
          audioGuideMayaComplianceHeard: "Track 1: Welcoming Hand",
          complianceAuditValidated: "ACTIVE_REENTRY_MONITORING",
          registrationLifecycleStage: "IN_PROGRESS_DIVERSION"
        },
        {
          timestamp: "2026-06-21T05:12:00.000Z",
          participantName: "Derrick Vance",
          docketCaseNumber: "25LASC441299-B",
          assignedCertifiedClass: "Prop 36 Diversion Program",
          amountPaid: 300,
          estimatedProgramTotal: 300,
          isCompletionCertificateIssued: "Yes",
          audioCoachingNarrativesProgressPct: 100,
          audioCoachingPlayCount: 24,
          audioGuideMayaComplianceHeard: "Track 12: Successful Completion",
          complianceAuditValidated: "COMPLETED_SUCCESS",
          registrationLifecycleStage: "COMPLETED_SUCCESS"
        }
      ];
      for (const m of sampleMandates) {
        await addDoc(mandatesCol, m);
      }

      setTerminalLogs(prev => [
        { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'SUCCESS', message: 'Seeded live database with compliance letters, Google Voice leads, and AJCC references.' },
        ...prev
      ]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Milestone Toggle
  const handleToggleMilestone = async (id: string, current: boolean) => {
    try {
      await updateDoc(doc(db, 'milestones', id), { completed: !current });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `milestones/${id}`);
    }
  };

  // Add Milestone (Webinar Task)
  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskDesc.trim()) return;
    try {
      const newTask = {
        task: newTaskDesc.trim(),
        category: newTaskCategory,
        targetDate: newTaskDate,
        completed: false
      };
      await addDoc(collection(db, 'milestones'), newTask);
      setNewTaskDesc('');
      setShowAddTaskForm(false);
      setTerminalLogs(prev => [
        { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'SUCCESS', message: `Added webinar task: "${newTask.task}"` },
        ...prev
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'milestones');
    }
  };

  // Delete Milestone
  const handleDeleteMilestone = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'milestones', id));
      setTerminalLogs(prev => [
        { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'INFO', message: `Deleted milestone task.` },
        ...prev
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `milestones/${id}`);
    }
  };

  // Add Call Lead (Conversion Log Form)
  const handleAddCallLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadName.trim() || !newLeadPhone.trim()) return;
    try {
      const newLead = {
        timestamp: new Date().toISOString(),
        callerName: newLeadName.trim(),
        phoneNumber: newLeadPhone.trim(),
        program: newLeadProgram,
        leadSource: newLeadSource,
        transcript: newLeadTranscript.trim() || "No voicemail transcript provided. Manual intake logged by admin.",
        status: newLeadStatus,
        notes: newLeadNotes.trim() || "Manual call conversion entry."
      };
      await addDoc(collection(db, 'inquiries'), newLead);
      
      // Reset form
      setNewLeadName('');
      setNewLeadPhone('');
      setNewLeadTranscript('');
      setNewLeadNotes('');
      setNewLeadStatus('New');
      setShowAddLeadForm(false);

      setTerminalLogs(prev => [
        { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'SUCCESS', message: `Manually logged call conversion from ${newLead.callerName}.` },
        ...prev
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'inquiries');
    }
  };

  // Delete Call Lead
  const handleDeleteCallLead = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'inquiries', id));
      setTerminalLogs(prev => [
        { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'INFO', message: `Removed call inquiry ID ${id.substring(0, 5)}` },
        ...prev
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `inquiries/${id}`);
    }
  };

  // Start Simulated OCR Scanning
  const handleStartScan = () => {
    setIsScanning(true);
    setScanProgress(0);
    setScannedResult(null);

    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setScanProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
        setIsScanning(false);
        
        // Match template data
        let name = "Custom_Scan_" + Math.floor(Math.random() * 1000) + ".pdf";
        let folder: 'A' | 'B' | 'C' = 'A';
        let description = "Scanned custom file. Extracted details below.";
        let status = "Verified";
        let url = "https://pay.apwth.org/compliance/custom-scanned";

        if (customScanFile) {
          name = customScanFile.name;
          // Analyze custom file type or name for heuristics
          const lowerName = name.toLowerCase();
          if (lowerName.includes('tax') || lowerName.includes('ftb') || lowerName.includes('exemption') || lowerName.includes('irs')) {
            folder = 'A';
            description = `Scanned file [${name}]. Extracted IRS/FTB tax-exemption & reinstatement compliance details via OCR search.`;
          } else if (lowerName.includes('grant') || lowerName.includes('pomona') || lowerName.includes('ajcc') || lowerName.includes('subsidy') || lowerName.includes('proof')) {
            folder = 'B';
            description = `Scanned file [${name}]. Verified California operation/partnership documentation proving active community deployment.`;
          } else {
            folder = 'C';
            description = `Scanned file [${name}]. Unrecognized file contents. Assigned to Folder C for obsolete/exclusion review.`;
          }
        } else {
          // Templates
          switch (selectedScanTemplate) {
            case 'template1':
              name = "FTB State Reinstatement Letter - Certified.pdf";
              folder = 'A';
              description = "FTB official letter showing reinstatement and tax-exempt status confirmation. Crucial for court certification.";
              status = "Verified";
              url = "https://pay.apwth.org/compliance/ftb-exemption";
              break;
            case 'template2':
              name = "Pomona Community Center Partnership Grant 2021-2022.pdf";
              folder = 'B';
              description = "Historical local grant proof verifying continuous physical operations, counseling hub, and municipal trust since 2021.";
              status = "Verified";
              url = "https://pay.apwth.org/compliance/pomona-grant-21-22";
              break;
            case 'template3':
              name = "AJCC Business Services OJT Subsidy Agreement.pdf";
              folder = 'B';
              description = "Employer partnership agreement detailing the $7,500 maximum wage reimbursement rules for court-mandated youth placement.";
              status = "Active Resource";
              url = "https://pay.apwth.org/compliance/ajcc-ojt-flyer";
              break;
            case 'template4':
              name = "Legacy Mailchimp Sync API Setup (Duplicate).pdf";
              folder = 'C';
              description = "Unneeded draft detailing repeated pages or outdated Mailchimp lists. Recommended to be excluded/marked duplicate.";
              status = "Excluded";
              url = "https://pay.apwth.org/compliance/mailchimp-obsolete";
              break;
          }
        }

        setScannedResult({ name, folder, description, syncDate: new Date().toISOString().split('T')[0], status, url });
        setTerminalLogs(prev => [
          { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'SUCCESS', message: `OCR parsed "${name}". Proposed folder classification: Folder ${folder}.` },
          ...prev
        ]);
      }
    }, 150);
  };

  // Save Scanned Document to Firestore
  const handleSaveScannedDoc = async () => {
    if (!scannedResult) return;
    try {
      await addDoc(collection(db, 'compliance_docs'), scannedResult);
      setTerminalLogs(prev => [
        { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'SUCCESS', message: `Successfully stored "${scannedResult.name}" in Folder ${scannedResult.folder}!` },
        ...prev
      ]);
      setScannedResult(null);
      setCustomScanFile(null);
      setCustomScanText('');
      setShowScanner(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'compliance_docs');
    }
  };

  // Delete Compliance Doc
  const handleDeleteComplianceDoc = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'compliance_docs', id));
      setTerminalLogs(prev => [
        { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'INFO', message: `Deleted compliance document.` },
        ...prev
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `compliance_docs/${id}`);
    }
  };

  // CSV Roster Export
  const handleExportRosterCSV = () => {
    try {
      // Columns
      const headers = [
        'Participant Name',
        'Docket/Case Number',
        'Assigned Certified Class',
        'Progress %',
        'Audio Sessions Count',
        'Compliance Status',
        'Tuition Paid ($)',
        'Estimated Tuition Total ($)',
        'Certificate Issued',
        'Last Active Date'
      ];

      // Rows
      const rows = filteredMandates.map(m => [
        `"${m.participantName.replace(/"/g, '""')}"`,
        `"${m.docketCaseNumber.replace(/"/g, '""')}"`,
        `"${m.assignedCertifiedClass.replace(/"/g, '""')}"`,
        m.audioCoachingNarrativesProgressPct,
        m.audioCoachingPlayCount,
        m.complianceAuditValidated,
        m.amountPaid,
        m.estimatedProgramTotal,
        m.isCompletionCertificateIssued,
        new Date(m.timestamp).toLocaleDateString()
      ]);

      const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `apwth_reentry_court_roster_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTerminalLogs(prev => [
        { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'SUCCESS', message: `Exported ${filteredMandates.length} roster entries to CSV successfully.` },
        ...prev
      ]);
    } catch (err) {
      console.error("Export Error:", err);
    }
  };

  // Google Voice Lead Simulator
  const handleSimulateVoicemail = async () => {
    const names = ["Caleb Sterling", "Brenda Jenkins", "Arthur Pendelton", "Vanessa Cruz"];
    const phones = ["909-555-1234", "310-555-9088", "213-555-6744", "909-555-2241"];
    const programs = ["Certified Anger Management", "Structured Parenting", "Prop 36 Diversion Program", "Domestic Violence Intervention"];
    const sources = ["Google Ads (Ganesha Clinic)", "Organic Web Search", "Partner Referral", "Churches & Community"];
    const transcripts = [
      "Hello, my name is Caleb Sterling. I was referred by the Ganesha Continuation High and I need to enroll in a court-certified 12-week anger management class as part of my reentry process. Please call me back at 909-555-1234.",
      "Hi, this is Brenda from the Compton Ave corridor. I am looking for the Structured Parenting course for young mothers. Pastor Abraham told me to call you. Reach me at 310-555-9088.",
      "Yes, hello. I have a court case in Pomona, docket number 26LASC773210-A. I need 16 weeks of Domestic Violence Intervention. Is tuition refundable? Please call me at 213-555-6744.",
      "Hello, this is Vanessa. I was referred by DPSS county social services. I need to take a structured co-parenting class on tablet or phone. My number is 909-555-2241."
    ];

    const idx = Math.floor(Math.random() * names.length);
    const newInquiry = {
      timestamp: new Date().toISOString(),
      callerName: names[idx],
      phoneNumber: phones[idx],
      program: programs[idx],
      leadSource: sources[idx],
      transcript: transcripts[idx],
      status: "New" as const,
      notes: "Simulated incoming Google Voice lead."
    };

    try {
      await addDoc(collection(db, 'inquiries'), newInquiry);
      
      setTerminalLogs(prev => [
        { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'WARNING', message: `Incoming Call from ${names[idx]} (${phones[idx]}) converted to lead.` },
        ...prev
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'inquiries');
    }
  };

  // Document Re-classification
  const handleChangeFolder = async (id: string, newFolder: 'A' | 'B' | 'C') => {
    try {
      await updateDoc(doc(db, 'compliance_docs', id), { folder: newFolder });
      setTerminalLogs(prev => [
        { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'INFO', message: `Re-classified document ID ${id.substring(0, 5)} to Folder ${newFolder}` },
        ...prev
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `compliance_docs/${id}`);
    }
  };

  // Incrementor for Partners
  const handleIncrementReferral = async (id: string) => {
    try {
      await updateDoc(doc(db, 'partners', id), { referralCount: increment(1) });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `partners/${id}`);
    }
  };

  // Reentry Mandates actions
  const handlePayAmount = async (id: string, currentPaid: number) => {
    try {
      await updateDoc(doc(db, 'reentry_mandates', id), { amountPaid: currentPaid + 20 });
      setTerminalLogs(prev => [
        { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'SUCCESS', message: `Ledger payment of $20 logged for participant.` },
        ...prev
      ]);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reentry_mandates/${id}`);
    }
  };

  const handleIncrementProgress = async (id: string, currentPct: number) => {
    const nextPct = Math.min(100, currentPct + 10);
    try {
      await updateDoc(doc(db, 'reentry_mandates', id), { 
        audioCoachingPlayCount: increment(1),
        audioCoachingNarrativesProgressPct: nextPct,
        audioGuideMayaComplianceHeard: nextPct === 100 ? "Track 12: Successful Completion" : `Track ${Math.ceil(nextPct / 10)}: Interactive Dialogue`
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reentry_mandates/${id}`);
    }
  };

  const handleCycleCompliance = async (id: string, currentStatus: string) => {
    let nextStatus: ReentryMandate['complianceAuditValidated'] = 'ACTIVE_REENTRY_MONITORING';
    if (currentStatus === 'ACTIVE_REENTRY_MONITORING') nextStatus = 'COMPLETED_SUCCESS';
    else if (currentStatus === 'COMPLETED_SUCCESS') nextStatus = 'TERMINATED_NON_COMPLIANT';

    try {
      await updateDoc(doc(db, 'reentry_mandates', id), { 
        complianceAuditValidated: nextStatus,
        registrationLifecycleStage: nextStatus === 'COMPLETED_SUCCESS' ? 'COMPLETED_SUCCESS' : 'IN_PROGRESS_DIVERSION'
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reentry_mandates/${id}`);
    }
  };

  const handleToggleCertify = async (id: string, current: string) => {
    const next = current === 'Yes' ? 'No' : 'Yes';
    try {
      await updateDoc(doc(db, 'reentry_mandates', id), { isCompletionCertificateIssued: next });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reentry_mandates/${id}`);
    }
  };

  // Webhook Ingress Payload Simulator
  const handleSimulateWebhook = async () => {
    const mockPayload = {
      event: "reentry_court_mandate_upsert",
      timestamp: new Date().toISOString(),
      participant_name: "Caleb Sterling",
      docket_case_number: "26LASC773210-A",
      assigned_certified_class: "Certified Anger Management",
      amount_paid: 140,
      estimated_program_total: 200,
      is_completion_certificate_issued: "No",
      audio_coaching_narratives_progress_pct: 45,
      audio_coaching_play_count: 13,
      audio_guide_maya_compliance_heard: "Track 3: Setting Boundaries",
      compliance_audit_validated: "ACTIVE_REENTRY_MONITORING",
      registration_lifecycle_stage: "IN_PROGRESS_DIVERSION"
    };

    setTerminalLogs(prev => [
      { id: String(Date.now()), timestamp: new Date().toLocaleTimeString(), type: 'PAYLOAD', message: `Webhook received: ${JSON.stringify(mockPayload, null, 1)}` },
      { id: String(Date.now() + 1), timestamp: new Date().toLocaleTimeString(), type: 'INFO', message: 'Ingress parser matching Caleb Sterling to docket 26LASC773210-A.' },
      { id: String(Date.now() + 2), timestamp: new Date().toLocaleTimeString(), type: 'SUCCESS', message: 'Sync complete. Mandates visualizer updated.' },
      ...prev
    ]);
  };

  // Filter lists
  const filteredMilestones = milestones.filter(m => {
    const matchesSearch = m.task.toLowerCase().includes(searchQuery.toLowerCase()) || m.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = milestoneCategoryFilter === 'all' || m.category === milestoneCategoryFilter;
    const matchesStatus = milestoneStatusFilter === 'all' || 
      (milestoneStatusFilter === 'completed' && m.completed) || 
      (milestoneStatusFilter === 'pending' && !m.completed);
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const filteredComplianceDocs = complianceDocs.filter(d => {
    const matchesSearch = d.name.toLowerCase().includes(searchQuery.toLowerCase()) || d.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFolder = folderFilter === 'all' || d.folder === folderFilter;
    return matchesSearch && matchesFolder;
  });

  const filteredPartners = partners.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.serviceArea.toLowerCase().includes(searchQuery.toLowerCase()) || p.contactPerson.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = partnerCategoryFilter === 'all' || p.category === partnerCategoryFilter;
    return matchesSearch && matchesCategory;
  });

  const filteredInquiries = inquiries.filter(i => {
    const matchesSearch = i.callerName.toLowerCase().includes(searchQuery.toLowerCase()) || i.phoneNumber.includes(searchQuery) || i.program.toLowerCase().includes(searchQuery.toLowerCase()) || i.notes.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const filteredMandates = mandates.filter(m => {
    const matchesSearch = m.participantName.toLowerCase().includes(searchQuery.toLowerCase()) || m.docketCaseNumber.toLowerCase().includes(searchQuery.toLowerCase()) || m.assignedCertifiedClass.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesClass = mandateClassFilter === 'all' || m.assignedCertifiedClass.toLowerCase().includes(mandateClassFilter.toLowerCase());
    const matchesCompliance = mandateComplianceFilter === 'all' || m.complianceAuditValidated === mandateComplianceFilter;
    return matchesSearch && matchesClass && matchesCompliance;
  });

  // Simple Lead Analytics calculates
  const totalCalls = inquiries.length;
  const qualifiedLeads = inquiries.filter(i => i.status === 'Qualified' || i.status === 'Enrolled').length;
  const enrolledConversions = inquiries.filter(i => i.status === 'Enrolled').length;
  const yieldRate = totalCalls > 0 ? Math.round((enrolledConversions / totalCalls) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Tab select header */}
      <div className="bg-slate-50 p-1.5 rounded-xl border border-slate-200/60 flex flex-wrap gap-1">
        <button
          onClick={() => { setSubTab('prep'); setSearchQuery(''); }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
            subTab === 'prep' ? 'bg-white text-slate-800 shadow-xs border border-slate-200' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Calendar className="h-3.5 w-3.5 text-emerald-600" />
          <span>July 23 Prep Control</span>
        </button>
        <button
          onClick={() => { setSubTab('leads'); setSearchQuery(''); }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
            subTab === 'leads' ? 'bg-white text-slate-800 shadow-xs border border-slate-200' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Phone className="h-3.5 w-3.5 text-emerald-600" />
          <span>Google Voice Leads</span>
        </button>
        <button
          onClick={() => { setSubTab('compliance'); setSearchQuery(''); }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
            subTab === 'compliance' ? 'bg-white text-slate-800 shadow-xs border border-slate-200' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <FolderOpen className="h-3.5 w-3.5 text-emerald-600" />
          <span>Compliance Sorting</span>
        </button>
        <button
          onClick={() => { setSubTab('partners'); setSearchQuery(''); }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
            subTab === 'partners' ? 'bg-white text-slate-800 shadow-xs border border-slate-200' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building className="h-3.5 w-3.5 text-emerald-600" />
          <span>Partner Alliances</span>
        </button>
        <button
          onClick={() => { setSubTab('mandates'); setSearchQuery(''); }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
            subTab === 'mandates' ? 'bg-white text-slate-800 shadow-xs border border-slate-200' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Database className="h-3.5 w-3.5 text-emerald-600" />
          <span>Court Reentry Pipeline</span>
        </button>
      </div>

      {/* Database Seeder Button if empty */}
      {milestones.length === 0 && (
        <div className="bg-slate-50 border border-dashed border-slate-200 rounded-xl p-6 text-center space-y-3">
          <p className="text-xs text-slate-500 font-medium">Workforce database and pipeline indicators are unseeded in Firestore.</p>
          <button
            onClick={handleSeedDatabase}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg cursor-pointer flex items-center gap-1.5 mx-auto transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Seed Live Workforce Database</span>
          </button>
        </div>
      )}

      {/* Loading state indicator */}
      {loading && milestones.length > 0 && (
        <div className="flex justify-center items-center py-8">
          <RefreshCw className="h-5 w-5 text-emerald-600 animate-spin" />
          <span className="text-xs text-slate-500 ml-2">Syncing with Cloud Firestore...</span>
        </div>
      )}

      {/* Sub-Tab 1: PREPARATION CONTROL CENTER */}
      {subTab === 'prep' && milestones.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          {/* Milestones */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-emerald-600" />
                    Strategic Preparation Milestones for July 23 Webinar
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Track our organizational milestones as we update APWTH’s records and online learning platform structure.
                  </p>
                </div>
                
                <button
                  onClick={() => setShowAddTaskForm(!showAddTaskForm)}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg cursor-pointer flex items-center gap-1.5 transition-colors shrink-0"
                >
                  {showAddTaskForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  <span>{showAddTaskForm ? 'Cancel' : 'Add Task'}</span>
                </button>
              </div>

              {/* Add Task Form */}
              {showAddTaskForm && (
                <form onSubmit={handleAddTask} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3 animate-slideDown">
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-slate-400 block">Create Webinar Preparation Task</span>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Task Description</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Draft technology guidelines or scan IRS letter..."
                        value={newTaskDesc}
                        onChange={(e) => setNewTaskDesc(e.target.value)}
                        className="w-full text-xs px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Category</label>
                      <select
                        value={newTaskCategory}
                        onChange={(e) => setNewTaskCategory(e.target.value)}
                        className="w-full text-xs px-2 py-1.5 border border-slate-200 bg-white rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none font-medium"
                      >
                        <option value="Webinar Prep">Webinar Prep</option>
                        <option value="Compliance">Compliance</option>
                        <option value="Partnership">Partnership</option>
                        <option value="Outreach">Outreach</option>
                        <option value="Presentation Prep">Presentation Prep</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Target Date</label>
                      <input
                        type="date"
                        required
                        value={newTaskDate}
                        onChange={(e) => setNewTaskDate(e.target.value)}
                        className="w-full text-xs px-2 py-1 border border-slate-200 bg-white rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-md cursor-pointer transition-colors"
                    >
                      Save Task to Firestore
                    </button>
                  </div>
                </form>
              )}

              {/* Advanced Controls Bar */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="relative">
                  <Search className="absolute left-2 top-2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search tasks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full text-xs pl-7 pr-3 py-1 border border-slate-200 bg-white rounded-lg"
                  />
                </div>
                <div>
                  <select
                    value={milestoneCategoryFilter}
                    onChange={(e) => setMilestoneCategoryFilter(e.target.value)}
                    className="w-full text-xs px-2 py-1 border border-slate-200 bg-white rounded-lg focus:outline-none font-medium text-slate-600"
                  >
                    <option value="all">All Categories</option>
                    <option value="Webinar Prep">Webinar Prep</option>
                    <option value="Compliance">Compliance</option>
                    <option value="Partnership">Partnership</option>
                    <option value="Outreach">Outreach</option>
                    <option value="Presentation Prep">Presentation Prep</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <select
                    value={milestoneStatusFilter}
                    onChange={(e) => setMilestoneStatusFilter(e.target.value)}
                    className="w-full text-xs px-2 py-1 border border-slate-200 bg-white rounded-lg focus:outline-none font-medium text-slate-600"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
              </div>
              
              <div className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto pr-1">
                {filteredMilestones.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No tasks match the search or filter parameters.
                  </div>
                ) : (
                  filteredMilestones.map((m) => (
                    <div key={m.id} className="py-3 flex items-start justify-between gap-3 group">
                      <div className="flex items-start gap-3 flex-1">
                        <button 
                          onClick={() => handleToggleMilestone(m.id, m.completed)}
                          className="text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer mt-0.5 shrink-0"
                        >
                          {m.completed ? (
                            <CheckSquare className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                        <div className="space-y-1">
                          <span className={`text-xs block font-medium ${m.completed ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                            {m.task}
                          </span>
                          <div className="flex items-center gap-2 text-[10px]">
                            <span className="text-slate-400 font-semibold uppercase tracking-wider">{m.category}</span>
                            <span className="text-slate-300">•</span>
                            <span className="text-slate-500 font-mono">Due: {m.targetDate}</span>
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteMilestone(m.id)}
                        className="text-slate-300 hover:text-red-500 transition-colors cursor-pointer p-1 shrink-0 opacity-0 group-hover:opacity-100 focus:opacity-100"
                        title="Delete Task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Strategic Questions */}
            <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-800">Pre-Drafted Strategic Webinar Inquiries</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Positioning APWTH as a technology-enabled community partner. Use these structured queries during the live Q&A session:
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] leading-relaxed text-slate-600">
                  <span className="font-bold text-slate-700 block mb-1">Q1: On-the-Job Training Partnerships</span>
                  "Can nonprofit organizations, especially those providing digital self-sufficiency, become certified AJCC OJT employer and recruitment referral partners?"
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] leading-relaxed text-slate-600">
                  <span className="font-bold text-slate-700 block mb-1">Q2: Virtual Curriculum Readiness</span>
                  "Are self-paced structured courses completed on phones/tablets recognized as valid pre-employment workforce preparation before OJT placement?"
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] leading-relaxed text-slate-600">
                  <span className="font-bold text-slate-700 block mb-1">Q3: Community Grants for CBOs</span>
                  "Are there dedicated funding pathways or community-based grants for organizations delivering virtual curriculum to young parent cohorts?"
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-[11px] leading-relaxed text-slate-600">
                  <span className="font-bold text-slate-700 block mb-1">Q4: Church & Location Hubs</span>
                  "How can churches and local references (like Compton Ave Faith Temple) collaborate with AJCC offices through APWTH's centralized interface?"
                </div>
              </div>
            </div>
          </div>

          {/* AJCC Overview card */}
          <div className="space-y-4">
            <div className="bg-emerald-950 text-emerald-100 p-5 rounded-2xl space-y-4 border border-emerald-800 shadow-sm">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-emerald-900 border border-emerald-700 rounded-full text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                ⭐ AJCC Partnership Guidelines
              </div>
              <h4 className="font-extrabold text-white text-base tracking-tight leading-snug">
                Pomona Valley America's Job Center of California (AJCC)
              </h4>
              <p className="text-xs text-emerald-200/90 leading-relaxed">
                The AJCC Business Services Team works with local employers on skill preparation and talent acquisition with substantial reimbursement support.
              </p>

              <div className="space-y-2 text-xs border-t border-emerald-800/85 pt-3">
                <div className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <div>
                    <span className="font-bold block text-white">Wage Reimbursement</span>
                    OJT wage reimbursement offsets up to 50% of wages (or $7,500 maximum limit) per qualifying candidate.
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <div>
                    <span className="font-bold block text-white">Paid Internships</span>
                    Workforce funds support paid internships and transitional jobs for eligible court-mandated or youth cohorts.
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-emerald-400 font-bold">✓</span>
                  <div>
                    <span className="font-bold block text-white">Work Opportunity Tax Credit</span>
                    Up to $9,600 in tax incentives for employers hiring veterans, ex-felons, or long-term welfare recipients.
                  </div>
                </div>
              </div>
            </div>

            {/* Preparation Pitch */}
            <div className="bg-slate-900 text-white p-5 rounded-2xl space-y-3 border border-slate-800">
              <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-400 font-bold block">Central Organization Narrative · Est. 2006</span>
              <p className="text-xs text-slate-300 leading-relaxed font-serif italic">
                "A Place Where There’s Hope™ (APWTH™), founded in 2006 by Tami Spencer™, is an established California 501(c)(3) nonprofit (NPI# 1770386245 · D&amp;B Listed) delivering multi-city &amp; multi-state digital self-sufficiency, Youth Programs, Construction Trades, OJT placements, paid internships, and employer partnerships."
              </p>
            </div>

            {/* Call Conversion Status card for Webinar Checklist */}
            <div className="bg-white p-5 border border-slate-200 rounded-2xl space-y-4 shadow-sm">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 flex items-center gap-1">
                <Phone className="h-3.5 w-3.5 text-emerald-600 animate-pulse" />
                Linked Call Conversion Tracker
              </span>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-800">Webinar Ad Leads Intake</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Real-time Google Voice voicemail transcriptions and conversion pipelines connected to your checklist tasks.
                </p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl">
                  <span className="block text-[18px] font-extrabold text-slate-800">{inquiries.length}</span>
                  <span className="text-[9px] text-slate-400 uppercase font-bold">Total Calls Logged</span>
                </div>
                <div className="bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl">
                  <span className="block text-[18px] font-extrabold text-emerald-700">
                    {inquiries.filter(i => i.status === 'Enrolled').length}
                  </span>
                  <span className="text-[9px] text-emerald-600 uppercase font-bold">Enrolled Yield</span>
                </div>
              </div>

              <button
                onClick={() => setSubTab('leads')}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Manage Call Conversion Center</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub-Tab 2: GOOGLE VOICE LEADS & AD CONVERSION CENTER */}
      {subTab === 'leads' && (
        <div className="space-y-6">
          {/* KPI Dashboard */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 border border-slate-200 rounded-xl text-center space-y-1">
              <span className="block text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Total Incoming Calls</span>
              <span className="block text-xl font-bold text-slate-800">{totalCalls}</span>
            </div>
            <div className="bg-white p-4 border border-slate-200 rounded-xl text-center space-y-1">
              <span className="block text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Qualified Leads</span>
              <span className="block text-xl font-bold text-indigo-600">{qualifiedLeads}</span>
            </div>
            <div className="bg-white p-4 border border-slate-200 rounded-xl text-center space-y-1">
              <span className="block text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Enrolled Conversions</span>
              <span className="block text-xl font-bold text-emerald-600">{enrolledConversions}</span>
            </div>
            <div className="bg-white p-4 border border-slate-200 rounded-xl text-center space-y-1">
              <span className="block text-[10px] text-emerald-600 uppercase tracking-wider font-semibold">Conversion Yield</span>
              <span className="block text-xl font-extrabold text-emerald-700">{yieldRate}%</span>
            </div>
          </div>

          {/* Action Header bar */}
          <div className="bg-white p-4 border border-slate-200 rounded-xl flex flex-col md:flex-row gap-4 justify-between items-center">
            {/* Voices selection */}
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
                <Volume2 className="h-4 w-4 text-emerald-600" />
                Select Voice for Transcript Player:
              </span>
              <select
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 w-full sm:w-64 font-medium"
              >
                {voices.map(voice => (
                  <option key={voice.name} value={voice.name}>
                    {voice.name} ({voice.lang})
                  </option>
                ))}
              </select>
            </div>

            {/* Sim / manual buttons */}
            <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
              <button
                onClick={() => setShowAddLeadForm(!showAddLeadForm)}
                className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm justify-center transition-colors"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>{showAddLeadForm ? 'Cancel Form' : 'Log Manual Call'}</span>
              </button>
              <button
                onClick={handleSimulateVoicemail}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer shadow-sm justify-center transition-colors"
              >
                <Phone className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
                <span>Simulate Call</span>
              </button>
            </div>
          </div>

          {/* Manual Lead Input Form */}
          {showAddLeadForm && (
            <form onSubmit={handleAddCallLead} className="p-5 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-4 animate-slideDown">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <UserPlus className="h-4 w-4 text-emerald-600" />
                  Log New Call Conversion (Google Voice / Ad Lead Intake)
                </span>
                <button type="button" onClick={() => setShowAddLeadForm(false)} className="text-slate-400 hover:text-slate-600">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Caller Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Marcus Smith"
                    value={newLeadName}
                    onChange={(e) => setNewLeadName(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Phone Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 909-555-1234"
                    value={newLeadPhone}
                    onChange={(e) => setNewLeadPhone(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Status State</label>
                  <select
                    value={newLeadStatus}
                    onChange={(e) => setNewLeadStatus(e.target.value as any)}
                    className="w-full text-xs px-2 py-1.5 border border-slate-200 bg-white rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none font-medium text-slate-600"
                  >
                    <option value="New">New Lead</option>
                    <option value="Qualified">Qualified</option>
                    <option value="Enrolled">Enrolled Conversion</option>
                    <option value="Follow-Up">Needs Follow-Up</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Target Program</label>
                  <select
                    value={newLeadProgram}
                    onChange={(e) => setNewLeadProgram(e.target.value)}
                    className="w-full text-xs px-2 py-1.5 border border-slate-200 bg-white rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none font-medium text-slate-600"
                  >
                    <option value="Court Mandate - Prop 36">Court Mandate - Prop 36</option>
                    <option value="Certified Anger Management">Certified Anger Management</option>
                    <option value="Structured Parenting">Structured Parenting</option>
                    <option value="Domestic Violence Intervention">Domestic Violence Intervention</option>
                    <option value="Other">Other Workforce Class</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Lead Source</label>
                  <select
                    value={newLeadSource}
                    onChange={(e) => setNewLeadSource(e.target.value)}
                    className="w-full text-xs px-2 py-1.5 border border-slate-200 bg-white rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none font-medium text-slate-600"
                  >
                    <option value="Google Ads (Pomona Class)">Google Ads (Pomona Class)</option>
                    <option value="Google Ads (Ganesha Clinic)">Google Ads (Ganesha Clinic)</option>
                    <option value="Organic Search (Compton)">Organic Search (Compton)</option>
                    <option value="Partner Referral (Ganesha)">Partner Referral (Ganesha)</option>
                    <option value="Pastor Abraham Church">Pastor Abraham Church</option>
                    <option value="County Agency Intake">County Agency Intake</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Staff Intake Notes</label>
                  <input
                    type="text"
                    placeholder="e.g. Needs immediate court letter..."
                    value={newLeadNotes}
                    onChange={(e) => setNewLeadNotes(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase">Voicemail / Message Transcript Text</label>
                  <textarea
                    rows={2}
                    placeholder="Provide a summary of what the caller left in their voicemail or discussed on the phone..."
                    value={newLeadTranscript}
                    onChange={(e) => setNewLeadTranscript(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 border border-slate-200 bg-white rounded-lg focus:ring-1 focus:ring-emerald-500 focus:outline-none font-sans"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg cursor-pointer transition-colors"
                >
                  Save Call Log to Firestore
                </button>
              </div>
            </form>
          )}

          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search incoming logs by caller name, number, or assigned class..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-9 pr-4 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Lead list */}
          {filteredInquiries.length === 0 ? (
            <div className="bg-white p-8 text-center rounded-xl border border-slate-200 text-xs text-slate-400">
              No Google Voice leads found matching search query. Click the simulation button above to generate a caller.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredInquiries.map((inq) => (
                <div key={inq.id} className="bg-white p-4 border border-slate-200 rounded-2xl space-y-3 hover:shadow-md transition-all relative group">
                  <div className="flex items-start justify-between pr-6">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">{inq.callerName}</h4>
                      <span className="text-[10px] text-slate-500 font-mono">{inq.phoneNumber}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                        inq.status === 'New' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                        inq.status === 'Qualified' ? 'bg-indigo-100 text-indigo-800 border border-indigo-200' :
                        'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}>
                        {inq.status}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {new Date(inq.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Delete button */}
                  <button
                    onClick={() => handleDeleteCallLead(inq.id)}
                    className="absolute top-4 right-4 text-slate-300 hover:text-red-500 transition-colors cursor-pointer opacity-0 group-hover:opacity-100 focus:opacity-100"
                    title="Delete Call Log"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  {/* Transcript content player */}
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-200/60 pb-1.5 mb-1.5">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">Google Voice Transcript</span>
                      <button
                        onClick={() => handleSpeakText(inq.id, inq.transcript)}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                          isPlayingId === inq.id ? 'bg-emerald-600 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                        } cursor-pointer transition-colors`}
                      >
                        {isPlayingId === inq.id ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                        <span>{isPlayingId === inq.id ? 'Mute' : 'Listen Narration'}</span>
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed font-sans">
                      {inq.transcript}
                    </p>
                  </div>

                  {/* Program / Source / Notes metadata */}
                  <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 font-mono">
                    <div>
                      <span className="block font-bold uppercase text-[8px] text-slate-400">Target Program</span>
                      <span className="text-slate-700">{inq.program}</span>
                    </div>
                    <div>
                      <span className="block font-bold uppercase text-[8px] text-slate-400">Lead Conversion Source</span>
                      <span className="text-slate-700 font-semibold">{inq.leadSource}</span>
                    </div>
                    <div className="col-span-2 border-t border-slate-100 pt-1.5">
                      <span className="block font-bold uppercase text-[8px] text-slate-400">Staff Intake Notes</span>
                      <span className="text-slate-600 font-sans">{inq.notes}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 3: COMPLIANCE DOCUMENT SORTING (A, B, C) */}
      {subTab === 'compliance' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <FolderOpen className="h-4.5 w-4.5 text-emerald-600" />
                  Structured Compliance Folder Sorting (FTB Reinstatement & operational proof)
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  We separate, classify, and organize files across three distinct folders to ensure a spotless paperwork profile for state records and future grant proposals. <strong>Folder B contains historical records verifying our continuously active community operations since 2021.</strong>
                </p>
              </div>
              
              <button
                onClick={() => setShowScanner(!showScanner)}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg cursor-pointer flex items-center gap-1.5 transition-colors shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{showScanner ? 'Close Scanner' : 'Launch OCR Scanner'}</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between border-t border-slate-100 pt-3">
              {/* Search */}
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search scanned compliance letters..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs pl-8 pr-4 py-1.5 border border-slate-200 rounded-lg bg-white"
                />
              </div>

              {/* Folder Selector */}
              <div className="flex gap-1.5 w-full sm:w-auto">
                <button
                  onClick={() => setFolderFilter('all')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer ${
                    folderFilter === 'all' ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  All Folders
                </button>
                <button
                  onClick={() => setFolderFilter('A')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer ${
                    folderFilter === 'A' ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-indigo-600 hover:bg-slate-50'
                  }`}
                >
                  Folder A (FTB Master)
                </button>
                <button
                  onClick={() => setFolderFilter('B')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer ${
                    folderFilter === 'B' ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-200 text-emerald-600 hover:bg-slate-50'
                  }`}
                >
                  Folder B (Operational Proof)
                </button>
                <button
                  onClick={() => setFolderFilter('C')}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded-lg border transition-all cursor-pointer ${
                    folderFilter === 'C' ? 'bg-slate-500 border-slate-500 text-white' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  Folder C (Obsolete/Dupes)
                </button>
              </div>
            </div>
          </div>

          {/* OCR Scanner Simulator Card */}
          {showScanner && (
            <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-4 animate-slideDown">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-emerald-600" />
                  Intelligent OCR Scanner & Folder Classification Engine
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Simulates real-time character extraction</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left controls: Select file / template */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase">Option A: Select From Form Templates</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => { setSelectedScanTemplate('template1'); setCustomScanFile(null); }}
                        className={`p-2 text-left rounded-lg border text-xs transition-all cursor-pointer ${
                          selectedScanTemplate === 'template1' && !customScanFile ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <span className="block font-bold">FTB Reinstatement</span>
                        <span className="block text-[9px] text-slate-400 mt-0.5">Folder A target</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSelectedScanTemplate('template2'); setCustomScanFile(null); }}
                        className={`p-2 text-left rounded-lg border text-xs transition-all cursor-pointer ${
                          selectedScanTemplate === 'template2' && !customScanFile ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <span className="block font-bold">Pomona Grant '21-'22</span>
                        <span className="block text-[9px] text-slate-400 mt-0.5">Folder B operational proof</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSelectedScanTemplate('template3'); setCustomScanFile(null); }}
                        className={`p-2 text-left rounded-lg border text-xs transition-all cursor-pointer ${
                          selectedScanTemplate === 'template3' && !customScanFile ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <span className="block font-bold">AJCC OJT Agreement</span>
                        <span className="block text-[9px] text-slate-400 mt-0.5">Folder B subsidy agreement</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSelectedScanTemplate('template4'); setCustomScanFile(null); }}
                        className={`p-2 text-left rounded-lg border text-xs transition-all cursor-pointer ${
                          selectedScanTemplate === 'template4' && !customScanFile ? 'bg-slate-100 border-slate-300 text-slate-800 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <span className="block font-bold">Legacy Mailchimp Doc</span>
                        <span className="block text-[9px] text-slate-400 mt-0.5">Folder C obsolete sync</span>
                      </button>
                    </div>
                  </div>

                  {/* Drag and Drop File selector */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase">Option B: Upload Custom Document</label>
                    <div className="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-xl p-4 text-center space-y-2 bg-slate-50 transition-colors relative">
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setCustomScanFile(file);
                            setCustomScanText(`File selected: ${file.name} (${Math.round(file.size / 1024)} KB)`);
                          }
                        }}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <Upload className="h-6 w-6 text-slate-400 mx-auto" />
                      <div>
                        <span className="text-xs font-bold block text-slate-700">
                          {customScanFile ? customScanFile.name : 'Choose file or drag here'}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">Supports PDF, PNG, JPG</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={handleStartScan}
                      className="w-full py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg cursor-pointer flex items-center justify-center gap-2 shadow-xs transition-all disabled:opacity-55"
                    >
                      {isScanning ? (
                        <>
                          <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          <span>Scanning with OCR ({scanProgress}%)...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Start Intelligent OCR Scan</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Right display: OCR Extracted proposals */}
                <div className="bg-slate-950 text-slate-300 rounded-xl p-4 flex flex-col justify-between font-mono text-xs border border-slate-800 min-h-[220px]">
                  {isScanning && (
                    <div className="flex-1 flex flex-col justify-center items-center space-y-3">
                      <div className="w-12 h-12 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
                      <span className="text-emerald-400 font-bold text-[10px] tracking-wider animate-pulse uppercase">Extracting metadata from PDF layer...</span>
                      <div className="w-full bg-slate-800 rounded-full h-1.5 max-w-[200px]">
                        <div className="bg-emerald-500 h-1.5 rounded-full transition-all duration-150" style={{ width: `${scanProgress}%` }} />
                      </div>
                    </div>
                  )}

                  {!isScanning && !scannedResult && (
                    <div className="flex-1 flex flex-col justify-center items-center text-center p-4 text-slate-500 font-sans">
                      <Search className="h-8 w-8 text-slate-600 mb-2" />
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Classification Terminal Empty</span>
                      <p className="text-[10px] text-slate-500 font-sans leading-relaxed mt-1 max-w-[250px]">
                        Select a letter template or drag a custom file and trigger the OCR process.
                      </p>
                    </div>
                  )}

                  {!isScanning && scannedResult && (
                    <div className="space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                          <span className="text-emerald-400 font-extrabold text-[10px] uppercase tracking-widest">✔ OCR PARSING COMPLETE</span>
                          <span className="text-[9px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-1.5 py-0.5 rounded font-bold uppercase">Proposing Folder {scannedResult.folder}</span>
                        </div>
                        
                        <div className="space-y-1 text-[11px]">
                          <div className="flex justify-between">
                            <span className="text-slate-500 font-bold uppercase text-[9px]">File Name:</span>
                            <span className="text-slate-200 text-right max-w-[180px] truncate">{scannedResult.name}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500 font-bold uppercase text-[9px]">Suggested Folder:</span>
                            <span className="text-slate-200">Folder {scannedResult.folder}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500 font-bold uppercase text-[9px]">Ingress Date:</span>
                            <span className="text-slate-200">{scannedResult.syncDate}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500 font-bold uppercase text-[9px]">OCR Status:</span>
                            <span className="text-emerald-400 font-bold">{scannedResult.status}</span>
                          </div>
                          <div className="pt-1.5 border-t border-slate-900">
                            <span className="text-slate-500 font-bold uppercase text-[9px] block mb-1">Generated Abstract:</span>
                            <p className="text-slate-300 font-sans leading-relaxed text-[10px] italic">
                              "{scannedResult.description}"
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={handleSaveScannedDoc}
                          className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg cursor-pointer transition-colors flex items-center justify-center gap-1.5 font-sans"
                        >
                          <Check className="h-4 w-4" />
                          <span>Commit Classified Document</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* List documents */}
          {filteredComplianceDocs.length === 0 ? (
            <div className="bg-white p-8 text-center rounded-xl border border-slate-200 text-xs text-slate-400">
              No compliance documents located matching folder selection.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredComplianceDocs.map((doc) => (
                <div key={doc.id} className="bg-white p-5 border border-slate-200 rounded-2xl flex flex-col justify-between hover:shadow-md transition-shadow relative">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-bold text-xs text-white ${
                          doc.folder === 'A' ? 'bg-indigo-600' :
                          doc.folder === 'B' ? 'bg-emerald-600' :
                          'bg-slate-500'
                        }`}>
                          {doc.folder}
                        </div>
                        <div>
                          <h4 className="text-xs font-bold text-slate-800 leading-tight line-clamp-1">{doc.name}</h4>
                          <span className="text-[9px] font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded uppercase tracking-wider">
                            {doc.folder === 'A' ? 'Folder A - FTB Master Compliance' :
                             doc.folder === 'B' ? 'Folder B - Operational & Partnerships' :
                             'Folder C - Exclude / Obsolete'}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteComplianceDoc(doc.id)}
                        className="text-slate-300 hover:text-red-500 transition-colors p-1 cursor-pointer shrink-0"
                        title="Delete Document"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                      {doc.description}
                    </p>

                    <div className="p-2 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between text-[10px] font-mono text-slate-500">
                      <span>Sync Date: {doc.syncDate}</span>
                      <span className="font-semibold text-emerald-600">✓ {doc.status}</span>
                    </div>
                  </div>

                  {/* Actions: Move Folder */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Re-Classify Document:</span>
                    <div className="flex gap-1">
                      {doc.folder !== 'A' && (
                        <button 
                          onClick={() => handleChangeFolder(doc.id, 'A')}
                          className="px-2 py-0.5 text-[9px] bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-md font-semibold border border-indigo-100 transition-colors cursor-pointer"
                        >
                          To Folder A
                        </button>
                      )}
                      {doc.folder !== 'B' && (
                        <button 
                          onClick={() => handleChangeFolder(doc.id, 'B')}
                          className="px-2 py-0.5 text-[9px] bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-md font-semibold border border-emerald-100 transition-colors cursor-pointer"
                        >
                          To Folder B
                        </button>
                      )}
                      {doc.folder !== 'C' && (
                        <button 
                          onClick={() => handleChangeFolder(doc.id, 'C')}
                          className="px-2 py-0.5 text-[9px] bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-md font-semibold border border-slate-200 transition-colors cursor-pointer"
                        >
                          To Folder C
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 4: PARTNER ALLIANCE DIRECTORY */}
      {subTab === 'partners' && (
        <div className="space-y-4">
          <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Building className="h-4.5 w-4.5 text-emerald-600" />
              Certified Partner Alliance Directory
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              We track local Continuation Schools, Adult Schools, Trade/Vocational programs, churches, and social service offices to route referrals securely for court diversion and family self-sufficiency.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between border-t border-slate-100 pt-3">
              {/* Search */}
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search partners by school name, contact..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs pl-8 pr-4 py-1.5 border border-slate-200 rounded-lg bg-white"
                />
              </div>

              {/* Category selector */}
              <select
                value={partnerCategoryFilter}
                onChange={(e) => setPartnerCategoryFilter(e.target.value)}
                className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 w-full sm:w-48"
              >
                <option value="all">All Categories</option>
                <option value="Continuation School">Continuation Schools</option>
                <option value="Adult School">Adult Schools</option>
                <option value="Trade/Vocational School">Trade/Vocational Schools</option>
                <option value="Church">Churches</option>
                <option value="County Agency">County Agencies</option>
              </select>
            </div>
          </div>

          {/* Partner list */}
          {filteredPartners.length === 0 ? (
            <div className="bg-white p-8 text-center rounded-xl border border-slate-200 text-xs text-slate-400">
              No partners match category or search.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPartners.map((partner) => (
                <div key={partner.id} className="bg-white p-4 border border-slate-200 rounded-2xl flex flex-col justify-between hover:shadow-md transition-shadow relative">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[9px] font-bold text-slate-600 uppercase tracking-wider font-mono">
                        {partner.category}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                        partner.sponsorshipStatus === 'Active Partner' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                        partner.sponsorshipStatus === 'Opportunity' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                        'bg-amber-50 text-amber-700 border border-amber-100'
                      }`}>
                        {partner.sponsorshipStatus}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold text-slate-800 leading-snug line-clamp-2">{partner.name}</h4>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">{partner.serviceArea}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 p-2 bg-slate-50 border border-slate-100 rounded-xl text-[10px]">
                      <div>
                        <span className="block text-[8px] uppercase text-slate-400 font-bold">Liaison Contact</span>
                        <span className="text-slate-700 font-medium">{partner.contactPerson}</span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[8px] uppercase text-slate-400 font-bold">Total Referrals</span>
                        <span className="text-slate-800 font-extrabold text-xs">{partner.referralCount}</span>
                      </div>
                    </div>

                    <p className="text-[10px] text-slate-500 leading-relaxed italic">
                      Notes: {partner.notes}
                    </p>
                  </div>

                  {/* Actions: +1 referral count */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
                    <button
                      onClick={() => handleIncrementReferral(partner.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer transition-colors border border-emerald-100"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Increment Referrals</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 5: COURT REENTRY PIPE & LOGS */}
      {subTab === 'mandates' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          {/* Main mandates manager */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    <Database className="h-4.5 w-4.5 text-emerald-600" />
                    Active Reentry Court Mandates &amp; Trackers
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Monitor court cases, ledger tuition payments, track audio narrative progress, and check compliance states for participant court filings.
                  </p>
                </div>
                
                <button
                  onClick={handleExportRosterCSV}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg cursor-pointer flex items-center gap-1.5 transition-colors shrink-0 shadow-xs"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>Export Roster CSV</span>
                </button>
              </div>

              {/* Advanced search and filter grids */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2 text-3.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search name or docket..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full text-xs pl-8 pr-4 py-1.5 border border-slate-200 rounded-lg bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <select
                    value={mandateClassFilter}
                    onChange={(e) => setMandateClassFilter(e.target.value)}
                    className="w-full text-xs px-2 py-1.5 border border-slate-200 bg-white rounded-lg focus:outline-none font-medium text-slate-600"
                  >
                    <option value="all">All Certified Classes</option>
                    <option value="Anger Management">Anger Management</option>
                    <option value="Structured Parenting">Structured Parenting</option>
                    <option value="Domestic Violence">Domestic Violence</option>
                    <option value="Workforce Class">Workforce Class</option>
                  </select>
                </div>
                <div>
                  <select
                    value={mandateComplianceFilter}
                    onChange={(e) => setMandateComplianceFilter(e.target.value)}
                    className="w-full text-xs px-2 py-1.5 border border-slate-200 bg-white rounded-lg focus:outline-none font-medium text-slate-600"
                  >
                    <option value="all">All Compliance Statuses</option>
                    <option value="ACTIVE_REENTRY_MONITORING">ACTIVE_REENTRY_MONITORING</option>
                    <option value="COMPLETED_SUCCESS">COMPLETED_SUCCESS</option>
                    <option value="TERMINATED_NON_COMPLIANT">TERMINATED_NON_COMPLIANT</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Mandates list */}
            {filteredMandates.length === 0 ? (
              <div className="bg-white p-8 text-center rounded-xl border border-slate-200 text-xs text-slate-400">
                No active court mandates found. Use 'Seed Database' to load sample dockets.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredMandates.map((m) => (
                  <div key={m.id} className="bg-white p-5 border border-slate-200 rounded-2xl space-y-4 hover:shadow-xs transition-shadow relative">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-800">{m.participantName}</h4>
                        <span className="text-[10px] font-mono text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded mt-0.5 inline-block border border-indigo-100">
                          Docket: {m.docketCaseNumber}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                          m.complianceAuditValidated === 'ACTIVE_REENTRY_MONITORING' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                          m.complianceAuditValidated === 'COMPLETED_SUCCESS' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                          'bg-red-50 text-red-700 border border-red-200'
                        } border`}>
                          {m.complianceAuditValidated}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {new Date(m.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-sans">
                      <div>
                        <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Assigned Certified Class</span>
                        <span className="text-slate-800 font-semibold">{m.assignedCertifiedClass}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Syllabus Narrative Progress</span>
                        <div className="space-y-1">
                          <span className="text-slate-800 font-semibold font-mono">{m.audioCoachingNarrativesProgressPct}% Completed</span>
                          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden border border-slate-200/60">
                            <div className="bg-emerald-500 h-full transition-all" style={{ width: `${m.audioCoachingNarrativesProgressPct}%` }} />
                          </div>
                        </div>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Audio Compliance Played</span>
                        <span className="text-slate-800 font-semibold font-mono">{m.audioCoachingPlayCount} sessions ({m.audioGuideMayaComplianceHeard})</span>
                      </div>
                      <div>
                        <span className="block text-[9px] text-slate-400 font-bold uppercase tracking-wider">Ledger Tuition Balance</span>
                        <span className="text-slate-800 font-semibold font-mono">${m.amountPaid} Paid / ${m.estimatedProgramTotal} Total</span>
                      </div>
                    </div>

                    {/* Court validation & audit controller */}
                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/60 flex flex-wrap gap-2 items-center justify-between">
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                        <span className="font-bold">Completion Certificate Issued:</span>
                        <span className={`px-1.5 py-0.5 rounded font-bold ${m.isCompletionCertificateIssued === 'Yes' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                          {m.isCompletionCertificateIssued}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          onClick={() => handlePayAmount(m.id, m.amountPaid)}
                          className="px-2.5 py-1 text-[10px] font-bold bg-white border border-slate-200 rounded hover:bg-slate-100 hover:border-slate-300 text-slate-700 transition-colors cursor-pointer"
                        >
                          💵 Pay $20
                        </button>
                        <button
                          onClick={() => handleIncrementProgress(m.id, m.audioCoachingNarrativesProgressPct)}
                          className="px-2.5 py-1 text-[10px] font-bold bg-white border border-slate-200 rounded hover:bg-slate-100 hover:border-slate-300 text-slate-700 transition-colors cursor-pointer"
                        >
                          Listen Progress (+10%)
                        </button>
                        <button
                          onClick={() => handleCycleCompliance(m.id, m.complianceAuditValidated)}
                          className="px-2.5 py-1 text-[10px] font-bold bg-white border border-slate-200 rounded hover:bg-slate-100 hover:border-slate-300 text-slate-700 transition-colors cursor-pointer"
                        >
                          Cycle Compliance State
                        </button>
                        <button
                          onClick={() => handleToggleCertify(m.id, m.isCompletionCertificateIssued)}
                          className="px-2.5 py-1 text-[10px] font-bold bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100 text-emerald-700 transition-colors cursor-pointer"
                        >
                          🎓 Certify Complete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Webhook terminal logger column */}
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-white space-y-4 shadow-md font-mono text-[11px]">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <span className="font-bold flex items-center gap-1.5 text-slate-200">
                  <Terminal className="h-4 w-4 text-emerald-400" />
                  Pipeline Logs Register
                </span>
                <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-bold">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                  ● LIVE
                </span>
              </div>

              <div className="space-y-2 max-h-[250px] overflow-y-auto font-mono scrollbar-thin">
                {terminalLogs.map((log) => (
                  <div key={log.id} className="space-y-0.5">
                    <span className="text-slate-500 font-sans">[{log.timestamp}]</span>{' '}
                    <span className={`font-bold ${
                      log.type === 'SUCCESS' ? 'text-emerald-400' :
                      log.type === 'WARNING' ? 'text-amber-400' :
                      log.type === 'PAYLOAD' ? 'text-blue-400 font-light whitespace-pre-wrap' :
                      'text-slate-300'
                    }`}>
                      {log.message}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end">
                <button
                  onClick={handleSimulateWebhook}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded text-[10px] font-bold cursor-pointer transition-colors"
                >
                  Simulate Ingress Payload
                </button>
              </div>
            </div>

            {/* Quick reference block */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">External Webhook Config</span>
              <p className="text-xs text-slate-500 leading-relaxed">
                External platforms (e.g., local county court docket sync services or Stripe) can trigger database additions securely using an authorized API key and payload signature.
              </p>
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-[10px] font-mono text-slate-600 space-y-1">
                <div><strong>Method:</strong> POST</div>
                <div><strong>Route:</strong> /api/webhook/court-mandate</div>
                <div><strong>Auth:</strong> Bearer Sec_Token_A147_992</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
