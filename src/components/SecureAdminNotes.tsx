import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from 'firebase/firestore';
import { Submission } from '../types';
import { 
  Lock, Unlock, ShieldCheck, Key, Plus, Trash2, Search, Filter, 
  Calendar, User, FileText, AlertCircle, Eye, EyeOff, ShieldAlert,
  Clock, CheckCircle2, ChevronDown, Check, RefreshCw, X, Download
} from 'lucide-react';

export interface EncryptedAdminNote {
  id: string;
  participantId: string;
  participantName: string;
  category: string;
  sensitivity: 'Confidential' | 'Restricted' | 'High Priority';
  encryptedPayload: string; // Base64 ciphertext
  iv: string;               // Base64 IV
  salt: string;             // Base64 salt
  authorEmail: string;
  createdAt: string;
  followUpDate?: string;
  // Decrypted fields populated in memory when unlocked:
  decryptedTitle?: string;
  decryptedContent?: string;
}

interface SecureAdminNotesProps {
  participants: Submission[];
  selectedClientId?: string | null;
  onClearSelectedClient?: () => void;
}

const CATEGORIES = [
  'Court Progress Update',
  'Case Management Review',
  'Crisis / Sobriety Check',
  'Behavioral Intervention',
  'Family & Custody Notes',
  'Administrative & Billing',
  'Privileged Legal Memo'
];

// Web Crypto PBKDF2 + AES-GCM 256-bit helpers
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary_string = window.atob(base64);
  const len = binary_string.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary_string.charCodeAt(i);
  }
  return bytes.buffer;
}

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptData(text: string, passphrase: string): Promise<{ ciphertext: string; iv: string; salt: string }> {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(passphrase, salt);
  const enc = new TextEncoder();
  const encrypted = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    enc.encode(text)
  );

  return {
    ciphertext: arrayBufferToBase64(encrypted),
    iv: arrayBufferToBase64(iv.buffer),
    salt: arrayBufferToBase64(salt.buffer)
  };
}

async function decryptData(ciphertext: string, iv: string, salt: string, passphrase: string): Promise<string> {
  const saltBuffer = new Uint8Array(base64ToArrayBuffer(salt));
  const ivBuffer = new Uint8Array(base64ToArrayBuffer(iv));
  const encryptedBuffer = base64ToArrayBuffer(ciphertext);
  const key = await deriveKey(passphrase, saltBuffer);

  const decrypted = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: ivBuffer },
    key,
    encryptedBuffer
  );

  const dec = new TextDecoder();
  return dec.decode(decrypted);
}

export default function SecureAdminNotes({
  participants,
  selectedClientId,
  onClearSelectedClient
}: SecureAdminNotesProps) {
  const [passphrase, setPassphrase] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Firestore raw notes
  const [rawNotes, setRawNotes] = useState<EncryptedAdminNote[]>([]);
  const [decryptedNotes, setDecryptedNotes] = useState<EncryptedAdminNote[]>([]);
  const [loading, setLoading] = useState(true);

  // New Note Form
  const [showNewModal, setShowNewModal] = useState(false);
  const [participantId, setParticipantId] = useState(selectedClientId || '');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [sensitivity, setSensitivity] = useState<'Confidential' | 'Restricted' | 'High Priority'>('Confidential');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [saving, setSaving] = useState(false);

  // Filter & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterSensitivity, setFilterSensitivity] = useState('all');

  const currentUser = auth.currentUser;

  // Sync selectedClientId if provided
  useEffect(() => {
    if (selectedClientId) {
      setParticipantId(selectedClientId);
    }
  }, [selectedClientId]);

  // Load from Firestore
  useEffect(() => {
    const q = query(collection(db, 'admin_secure_notes'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      const items: EncryptedAdminNote[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as EncryptedAdminNote);
      });
      setRawNotes(items);
      setLoading(false);
    }, (error) => {
      console.warn('admin_secure_notes collection listening error:', error);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  // When passphrase and rawNotes change, re-decrypt if unlocked
  useEffect(() => {
    if (!isUnlocked || !passphrase) return;

    const decryptAll = async () => {
      const decryptedList: EncryptedAdminNote[] = [];
      for (const note of rawNotes) {
        try {
          const rawPlain = await decryptData(note.encryptedPayload, note.iv, note.salt, passphrase);
          const parsed = JSON.parse(rawPlain);
          decryptedList.push({
            ...note,
            decryptedTitle: parsed.title || 'Untitled Confidential Note',
            decryptedContent: parsed.content || ''
          });
        } catch {
          decryptedList.push({
            ...note,
            decryptedTitle: '[Decryption Failed - Invalid Key]',
            decryptedContent: 'Unable to decrypt this record with the provided passphrase.'
          });
        }
      }
      setDecryptedNotes(decryptedList);
    };

    decryptAll();
  }, [isUnlocked, passphrase, rawNotes]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase.trim()) {
      setUnlockError('Please enter an encryption passphrase.');
      return;
    }

    setUnlockError(null);
    try {
      // Test encrypt/decrypt to ensure Web Crypto is ready
      const test = await encryptData('test_handshake', passphrase);
      const dec = await decryptData(test.ciphertext, test.iv, test.salt, passphrase);
      if (dec !== 'test_handshake') {
        throw new Error('Key validation mismatch');
      }

      setIsUnlocked(true);
      // Auto-decrypt
      const decryptedList: EncryptedAdminNote[] = [];
      for (const note of rawNotes) {
        try {
          const rawPlain = await decryptData(note.encryptedPayload, note.iv, note.salt, passphrase);
          const parsed = JSON.parse(rawPlain);
          decryptedList.push({
            ...note,
            decryptedTitle: parsed.title || 'Untitled Confidential Note',
            decryptedContent: parsed.content || ''
          });
        } catch {
          decryptedList.push({
            ...note,
            decryptedTitle: '[Decryption Failed - Key Mismatch]',
            decryptedContent: 'Cannot decrypt record with this passphrase.'
          });
        }
      }
      setDecryptedNotes(decryptedList);
    } catch (err: any) {
      setUnlockError('Failed to initialize cryptographic session: ' + (err.message || 'Error'));
    }
  };

  const handleLockSession = () => {
    setIsUnlocked(false);
    setPassphrase('');
    setDecryptedNotes([]);
    setUnlockError(null);
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      alert('Please provide a subject title and note content.');
      return;
    }

    const matchedParticipant = participants.find(p => p.id === participantId);
    const participantName = matchedParticipant ? matchedParticipant.name : 'General Client Note';

    setSaving(true);
    try {
      const payloadString = JSON.stringify({
        title: title.trim(),
        content: content.trim()
      });

      const { ciphertext, iv, salt } = await encryptData(payloadString, passphrase);

      await addDoc(collection(db, 'admin_secure_notes'), {
        participantId: participantId || 'unassigned',
        participantName,
        category,
        sensitivity,
        encryptedPayload: ciphertext,
        iv,
        salt,
        authorEmail: currentUser?.email || 'admin@apwth.org',
        createdAt: new Date().toISOString(),
        followUpDate: followUpDate || null
      });

      setTitle('');
      setContent('');
      setFollowUpDate('');
      setShowNewModal(false);
    } catch (err: any) {
      alert('Error encrypting and saving note: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteNote = async (id: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this encrypted administrative note?')) return;
    try {
      await deleteDoc(doc(db, 'admin_secure_notes', id));
    } catch (err: any) {
      alert('Error deleting note: ' + err.message);
    }
  };

  // Filter notes based on search, category, sensitivity, and selected participant
  const notesToDisplay = (isUnlocked ? decryptedNotes : rawNotes).filter(note => {
    if (selectedClientId && note.participantId !== selectedClientId) {
      return false;
    }
    if (filterCategory !== 'all' && note.category !== filterCategory) {
      return false;
    }
    if (filterSensitivity !== 'all' && note.sensitivity !== filterSensitivity) {
      return false;
    }
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchParticipant = note.participantName.toLowerCase().includes(term);
      const matchCategory = note.category.toLowerCase().includes(term);
      const matchTitle = note.decryptedTitle?.toLowerCase().includes(term);
      const matchContent = note.decryptedContent?.toLowerCase().includes(term);
      return matchParticipant || matchCategory || (matchTitle ?? false) || (matchContent ?? false);
    }
    return true;
  });

  const selectedParticipantObj = selectedClientId ? participants.find(p => p.id === selectedClientId) : null;

  return (
    <div className="space-y-6">
      {/* Top Banner / Security Shield Header */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-xl border border-indigo-900/40">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 flex items-center gap-1 font-mono">
                <Lock className="h-3 w-3" /> Zero-Knowledge AES-GCM 256
              </span>
              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Staff Privileged
              </span>
            </div>
            <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2">
              Secure Administrator Client Notes
            </h2>
            <p className="text-xs md:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Confidential, client-side encrypted notes for court progress, behavioral consultations, and privileged staff annotations. Notes are encrypted in your browser before saving.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-stretch md:self-auto">
            {isUnlocked ? (
              <>
                <button
                  id="btn-lock-secure-notes"
                  onClick={handleLockSession}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-rose-600/90 hover:bg-rose-600 text-white flex items-center gap-1.5 shadow transition-colors cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Lock Cryptographic Session</span>
                </button>
                <button
                  id="btn-new-admin-note"
                  onClick={() => setShowNewModal(true)}
                  className="px-3.5 py-2 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Confidential Note</span>
                </button>
              </>
            ) : (
              <div className="text-xs text-amber-300 flex items-center gap-1.5 bg-amber-950/60 border border-amber-800/60 px-3 py-2 rounded-lg">
                <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
                <span>Vault currently locked. Enter passphrase below to decrypt.</span>
              </div>
            )}
          </div>
        </div>

        {/* Selected Client Filter Badge */}
        {selectedClientId && (
          <div className="mt-4 pt-4 border-t border-indigo-900/50 flex items-center justify-between bg-indigo-950/40 px-3.5 py-2 rounded-xl">
            <div className="flex items-center gap-2 text-xs">
              <User className="h-4 w-4 text-indigo-400" />
              <span className="text-indigo-200">Filtered to Client:</span>
              <span className="font-bold text-white bg-indigo-900 px-2 py-0.5 rounded border border-indigo-700">
                {selectedParticipantObj ? selectedParticipantObj.name : selectedClientId}
              </span>
              {selectedParticipantObj && (
                <span className="text-slate-400 text-[11px]">({selectedParticipantObj.program})</span>
              )}
            </div>
            {onClearSelectedClient && (
              <button
                onClick={onClearSelectedClient}
                className="text-xs text-indigo-300 hover:text-white flex items-center gap-1 px-2 py-1 rounded hover:bg-indigo-900/60 transition-colors cursor-pointer"
              >
                <X className="h-3 w-3" />
                <span>View All Client Notes</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Lock / Unlock Authorization Card */}
      {!isUnlocked && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm max-w-xl mx-auto space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
              <Key className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">Unlock Administrative Vault</h3>
              <p className="text-xs text-slate-500">
                Provide your administrator encryption passphrase to decrypt confidential client notes in memory.
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Security Key / Passphrase
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  placeholder="Enter administrator encryption passphrase"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="flex items-center justify-between mt-1.5 text-[11px]">
                <span className="text-slate-400">Passphrase is never transmitted or saved on servers.</span>
                <button
                  type="button"
                  onClick={() => setPassphrase('apwth-admin-secure-2024')}
                  className="text-indigo-600 hover:text-indigo-800 font-medium underline cursor-pointer"
                >
                  Use Organization Key
                </button>
              </div>
            </div>

            {unlockError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{unlockError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Unlock className="h-4 w-4" />
              <span>Decrypt &amp; Access Notes</span>
            </button>
          </form>
        </div>
      )}

      {/* Main Notes List & Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Controls Toolbar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={isUnlocked ? "Search client, note title, or decrypted notes..." : "Search client or category..."}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all">All Note Categories</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>

            <select
              value={filterSensitivity}
              onChange={(e) => setFilterSensitivity(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all">All Sensitivity Levels</option>
              <option value="Confidential">Confidential</option>
              <option value="Restricted">Restricted</option>
              <option value="High Priority">High Priority</option>
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-700">{notesToDisplay.length}</span> notes
            {isUnlocked && (
              <span className="inline-flex items-center gap-1 text-emerald-600 font-medium bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                <CheckCircle2 className="h-3 w-3" /> Decrypted &amp; Unlocked
              </span>
            )}
          </div>
        </div>

        {/* Notes Items */}
        <div className="divide-y divide-slate-100">
          {loading ? (
            <div className="p-8 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
              <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
              <span>Loading encrypted records...</span>
            </div>
          ) : notesToDisplay.length === 0 ? (
            <div className="p-12 text-center text-slate-400 space-y-2">
              <FileText className="h-10 w-10 mx-auto text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">No administrator notes found</p>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {selectedClientId
                  ? 'No notes exist for this selected participant yet. Click "New Confidential Note" to add one.'
                  : 'No notes match the selected filters or search terms.'}
              </p>
              {isUnlocked && (
                <button
                  onClick={() => setShowNewModal(true)}
                  className="mt-3 px-3 py-1.5 text-xs font-semibold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg border border-indigo-200 transition-colors inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create First Note</span>
                </button>
              )}
            </div>
          ) : (
            notesToDisplay.map((note) => {
              const sensitivityColor = 
                note.sensitivity === 'High Priority' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                note.sensitivity === 'Restricted' ? 'bg-amber-50 text-amber-800 border-amber-200' :
                'bg-indigo-50 text-indigo-700 border-indigo-200';

              return (
                <div key={note.id} className="p-5 hover:bg-slate-50/60 transition-colors space-y-3">
                  {/* Note Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        {note.participantName}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-slate-100 text-slate-700 border border-slate-200">
                        {note.category}
                      </span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border uppercase tracking-wider ${sensitivityColor}`}>
                        {note.sensitivity}
                      </span>
                      {note.followUpDate && (
                        <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-amber-600" />
                          Follow-up: {note.followUpDate}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Clock className="h-3 w-3" />
                      <span>{new Date(note.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                      <span>by {note.authorEmail}</span>
                      <button
                        onClick={() => handleDeleteNote(note.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Delete note"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Note Body */}
                  {isUnlocked ? (
                    <div className="bg-slate-50/80 rounded-xl p-4 border border-slate-200/80 space-y-2">
                      <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                        <FileText className="h-4 w-4 text-indigo-600" />
                        {note.decryptedTitle}
                      </h4>
                      <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed font-sans">
                        {note.decryptedContent}
                      </p>
                    </div>
                  ) : (
                    <div className="bg-slate-100 rounded-xl p-3 border border-slate-200 flex items-center justify-between gap-3 text-xs text-slate-500">
                      <div className="flex items-center gap-2 font-mono text-[11px] text-slate-600 truncate">
                        <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">Ciphertext: {note.encryptedPayload.slice(0, 48)}...</span>
                      </div>
                      <span className="shrink-0 text-[10px] uppercase font-bold text-indigo-600 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                        Encrypted
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Modal for Creating New Confidential Note */}
      {showNewModal && isUnlocked && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2 text-indigo-700">
                <Lock className="h-5 w-5" />
                <h3 className="font-bold text-base text-slate-800">Add Confidential Client Note</h3>
              </div>
              <button
                onClick={() => setShowNewModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateNote} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Participant / Client
                </label>
                <select
                  value={participantId}
                  onChange={(e) => setParticipantId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="unassigned">-- General Administrative Note (Not Client-Specific) --</option>
                  {participants.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.program}) - {p.email}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Sensitivity Level
                  </label>
                  <select
                    value={sensitivity}
                    onChange={(e) => setSensitivity(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="Confidential">Confidential</option>
                    <option value="Restricted">Restricted</option>
                    <option value="High Priority">High Priority</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Note Subject / Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Court Docket Review &amp; Counseling Attendance"
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Confidential Content &amp; Case Observations
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={5}
                  placeholder="Enter detailed administrative notes, clinical observations, case manager feedback, or privileged updates..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Follow-Up Due Date (Optional)
                </label>
                <input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-3 text-xs text-indigo-900 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-indigo-600 shrink-0" />
                <span>Payload will be encrypted with your AES-GCM 256 key before being transmitted to Firestore.</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>{saving ? 'Encrypting & Saving...' : 'Encrypt & Save Note'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
