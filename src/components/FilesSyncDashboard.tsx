import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, addDoc, query, orderBy } from 'firebase/firestore';
import { 
  FileText, FileSpreadsheet, FileCheck, Cloud, RefreshCw, 
  Plus, Trash2, ExternalLink, Search, CheckCircle, 
  Clock, AlertCircle, Sparkles, File, ShieldCheck
} from 'lucide-react';

interface FileSyncRecord {
  id: string;
  fileName: string;
  fileType: 'Court Agreement' | 'Intake Template' | 'Housing Roster' | 'Program Curriculum' | 'General Policy';
  syncUrl: string;
  lastSynced: string;
  status: 'Synced' | 'Pending Sync' | 'Failed';
  uploadedBy: string;
  description: string;
}

interface FilesSyncDashboardProps {
  downloadProtect?: boolean;
  onInterceptDownload?: (fileName: string, url: string) => void;
}

export default function FilesSyncDashboard({ downloadProtect = false, onInterceptDownload }: FilesSyncDashboardProps) {
  const [files, setFiles] = useState<FileSyncRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [syncingId, setSyncingId] = useState<string | null>(null);
  
  // Form state for adding new sync records
  const [showAddForm, setShowAddForm] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileType, setNewFileType] = useState<FileSyncRecord['fileType']>('Court Agreement');
  const [newSyncUrl, setNewSyncUrl] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Subscribe to real-time synchronized files
  useEffect(() => {
    const q = query(collection(db, 'files_sync'), orderBy('lastSynced', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: FileSyncRecord[] = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as FileSyncRecord);
      });
      setFiles(data);
      setLoading(false);
    }, (error) => {
      console.error("Error subscribing to files sync:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleAddFile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!newFileName.trim()) {
      setFormError('Please enter a valid file name.');
      return;
    }
    if (!newSyncUrl.trim() || !newSyncUrl.startsWith('http')) {
      setFormError('Please enter a valid URL starting with http:// or https://');
      return;
    }

    const newRecord = {
      fileName: newFileName,
      fileType: newFileType,
      syncUrl: newSyncUrl,
      lastSynced: new Date().toLocaleString(),
      status: 'Synced' as const,
      uploadedBy: 'System Admin',
      description: newDescription || 'No additional details provided.'
    };

    try {
      await addDoc(collection(db, 'files_sync'), newRecord);
      // Reset form
      setNewFileName('');
      setNewFileType('Court Agreement');
      setNewSyncUrl('');
      setNewDescription('');
      setShowAddForm(false);
    } catch (err: any) {
      console.error("Error adding sync file:", err);
      setFormError('Failed to add file record to Firestore. Verify rules.');
    }
  };

  const handleDeleteFile = async (id: string) => {
    if (!confirm("Are you sure you want to stop syncing and delete this file record? This will remove its synchronization profile from Firestore.")) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'files_sync', id));
    } catch (err) {
      console.error("Error deleting sync file:", err);
      alert("Failed to delete record. Verify authorization.");
    }
  };

  const handleManualSync = async (id: string) => {
    setSyncingId(id);
    // Simulate real cloud sync handshake, then update Firestore
    setTimeout(async () => {
      try {
        const docRef = doc(db, 'files_sync', id);
        await updateDoc(docRef, {
          lastSynced: new Date().toLocaleString(),
          status: 'Synced'
        });
      } catch (err) {
        console.error("Sync update failed:", err);
      } finally {
        setSyncingId(null);
      }
    }, 1200);
  };

  // Seed default items if empty
  const handleSeedDefaults = async () => {
    const defaults = [
      {
        fileName: "California Prop 36 Referral Protocol",
        fileType: "Court Agreement" as const,
        syncUrl: "https://drive.google.com/drive/folders/apwth-prop36-court",
        lastSynced: new Date().toLocaleString(),
        status: "Synced" as const,
        uploadedBy: "APWTH™ Administration",
        description: "Official judicial referral process for county diverted participants requiring certified anger management."
      },
      {
        fileName: "Confidential Transitional Housing Cohort Allocation",
        fileType: "Housing Roster" as const,
        syncUrl: "https://sheets.google.com/spreadsheets/apwth-housing-live",
        lastSynced: new Date().toLocaleString(),
        status: "Synced" as const,
        uploadedBy: "Supervisor Vance",
        description: "Live occupancy allocation, room layouts, and affordable landlord verification files."
      },
      {
        fileName: "Certified Domestic Violence 52-Week Program Curriculum",
        fileType: "Program Curriculum" as const,
        syncUrl: "https://docs.google.com/document/apwth-domestic-violence-52w",
        lastSynced: new Date().toLocaleString(),
        status: "Synced" as const,
        uploadedBy: "APWTH™ Administration",
        description: "State-certified material covering boundaries, cycle identification, and participant progress scoring."
      }
    ];

    try {
      for (const item of defaults) {
        await addDoc(collection(db, 'files_sync'), item);
      }
    } catch (err) {
      console.error("Error seeding:", err);
    }
  };

  // Filter files list
  const filteredFiles = files.filter(f => {
    const matchesSearch = 
      f.fileName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || f.fileType === filterType;
    return matchesSearch && matchesType;
  });

  const getFileTypeIcon = (type: FileSyncRecord['fileType']) => {
    switch (type) {
      case 'Court Agreement':
        return <FileCheck className="h-5 w-5 text-indigo-600" />;
      case 'Housing Roster':
        return <FileSpreadsheet className="h-5 w-5 text-emerald-600" />;
      case 'General Policy':
        return <FileText className="h-5 w-5 text-slate-600" />;
      default:
        return <File className="h-5 w-5 text-amber-600" />;
    }
  };

  return (
    <div className="space-y-6 confidential-roster" onContextMenu={(e) => e.preventDefault()}>
      {/* Top Banner Status */}
      <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex items-start gap-3 shadow-sm">
        <Cloud className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5 animate-pulse" />
        <div className="text-sm">
          <span className="font-semibold block flex items-center gap-1.5">
            Real-Time Firestore Sync Active
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping inline-block" />
          </span>
          <p className="mt-1 text-emerald-700">
            All administrative court documents, intake guidelines, and local housing sheets are synchronizing automatically with Firestore database <span className="font-mono text-xs text-emerald-900 bg-emerald-100/60 px-1.5 py-0.5 rounded">ai-studio-f05a8669</span>.
          </p>
        </div>
      </div>

      {/* Header and Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold font-sans text-slate-800 tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            Administrative Documents Sync
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage links and centralize critical program templates in a secure, authenticated, and synchronized portal.
          </p>
        </div>
        
        <div className="flex gap-2">
          {files.length === 0 && (
            <button
              onClick={handleSeedDefaults}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1 cursor-pointer transition-all"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Seed Official Templates</span>
            </button>
          )}
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
          >
            <Plus className="h-4 w-4" />
            <span>Sync New File</span>
          </button>
        </div>
      </div>

      {/* Synchronize New File Form */}
      {showAddForm && (
        <form onSubmit={handleAddFile} className="bg-white p-5 border border-slate-200 rounded-xl space-y-4 animate-fade-in shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-2">Sync Profile Creator</h3>
          
          {formError && (
            <div className="flex items-start gap-1.5 text-xs text-red-600 bg-red-50 p-2.5 rounded-lg border border-red-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Document Name</label>
              <input 
                type="text" 
                placeholder="e.g. 2026 Anger Management Syllabus"
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Document Type</label>
              <select
                value={newFileType}
                onChange={(e) => setNewFileType(e.target.value as FileSyncRecord['fileType'])}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white focus:outline-none"
              >
                <option value="Court Agreement">Court Agreement</option>
                <option value="Intake Template">Intake Template</option>
                <option value="Housing Roster">Housing Roster</option>
                <option value="Program Curriculum">Program Curriculum</option>
                <option value="General Policy">General Policy</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Secure Synchronization URL (Google Drive, Sheets, etc.)</label>
              <input 
                type="text" 
                placeholder="https://docs.google.com/document/..."
                value={newSyncUrl}
                onChange={(e) => setNewSyncUrl(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Description / Security Notes</label>
              <textarea 
                placeholder="Add brief details regarding synchronization requirements, court specifications, or authorized readers..."
                rows={2}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500 bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-md text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-semibold cursor-pointer"
            >
              Confirm Synchronization
            </button>
          </div>
        </form>
      )}

      {/* Filter and Search */}
      <div className="bg-white p-3.5 border border-slate-200 rounded-xl flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search documents by title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-4 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
          />
        </div>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 w-full sm:w-auto"
        >
          <option value="all">All Document Profiles</option>
          <option value="Court Agreement">Court Agreements</option>
          <option value="Intake Template">Intake Templates</option>
          <option value="Housing Roster">Housing Rosters</option>
          <option value="Program Curriculum">Program Curriculums</option>
          <option value="General Policy">General Policies</option>
        </select>
      </div>

      {/* Table / Grid */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <RefreshCw className="h-6 w-6 text-emerald-600 animate-spin" />
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-xl border border-slate-200 text-slate-400 text-xs">
          {files.length === 0 ? (
            <div className="space-y-3">
              <p>No document profiles are currently mapped to Firestore.</p>
              <button 
                onClick={handleSeedDefaults}
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              >
                Bootstrap Default Official Templates
              </button>
            </div>
          ) : (
            <p>No document profiles found matching your search term.</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredFiles.map((file) => (
            <div 
              key={file.id} 
              className="bg-white p-5 border border-slate-200 rounded-2xl flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden"
            >
              <div className="space-y-3">
                {/* File Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                      {getFileTypeIcon(file.fileType)}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 leading-tight line-clamp-1">{file.fileName}</h4>
                      <span className="text-[10px] font-semibold text-slate-400 bg-slate-100/60 px-1.5 py-0.5 rounded uppercase tracking-wider">{file.fileType}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleManualSync(file.id)}
                      disabled={syncingId === file.id}
                      className="p-1.5 text-slate-400 hover:text-emerald-600 rounded hover:bg-slate-50 transition-colors cursor-pointer"
                      title="Trigger Cloud Source Synchronizer"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${syncingId === file.id ? 'animate-spin text-emerald-600' : ''}`} />
                    </button>
                    <button
                      onClick={() => handleDeleteFile(file.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-slate-50 transition-colors cursor-pointer"
                      title="Remove Synchronization"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Description */}
                <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                  {file.description}
                </p>

                {/* Sync status pills */}
                <div className="p-2.5 bg-slate-50 rounded-xl space-y-1.5 border border-slate-100 text-[10px] text-slate-500 font-mono">
                  <div className="flex items-center justify-between">
                    <span>Sync Status:</span>
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                      <CheckCircle className="h-3 w-3" /> {file.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Last Handshake:</span>
                    <span className="text-slate-600 font-medium flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {file.lastSynced}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Uploaded By:</span>
                    <span className="text-slate-600 font-medium">{file.uploadedBy}</span>
                  </div>
                </div>
              </div>

              {/* Action Link */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 flex items-center gap-1 font-sans">
                  🔒 Cloud Enclave Sync Active
                </span>
                {downloadProtect && onInterceptDownload ? (
                  <button
                    onClick={() => onInterceptDownload(file.fileName, file.syncUrl)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 hover:bg-emerald-100 hover:text-emerald-800 transition-colors rounded-lg cursor-pointer"
                  >
                    <span>Open Synced File</span>
                    <ExternalLink className="h-3 w-3" />
                  </button>
                ) : (
                  <a
                    href={file.syncUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 hover:bg-emerald-100 hover:text-emerald-800 transition-colors rounded-lg cursor-pointer"
                  >
                    <span>Open Synced File</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
