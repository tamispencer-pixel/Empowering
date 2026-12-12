import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, onSnapshot, addDoc, query, orderBy, limit } from 'firebase/firestore';
import { 
  Heart, Sparkles, Send, CheckCircle2, ShieldCheck, Clock, 
  MessageCircle, Users, BookOpen, AlertCircle, Share2, Flame, Award, Filter
} from 'lucide-react';
import { logSystemAction } from '../utils/logger';
import { BRAND } from '../constants/branding';
import { isVerifiedAdmin } from '../utils/firebaseSecurity';

export interface PrayerItem {
  id?: string;
  requesterName: string;
  requesterPhone?: string;
  requesterEmail?: string;
  isAnonymous: boolean;
  prayerCategory: 'Healing & Restoration' | 'Freedom from Addiction' | 'Family & Children' | 'Job & Housing Provision' | 'Peace of Mind & Spiritual Protection' | 'Emergency Mission Protection';
  prayerRequestText: string;
  assignedPrayerWarrior?: string;
  intercessionStatus: 'Received' | 'Prayer Warriors Interceding' | 'Covered in Prayer' | 'Answered Praise Report';
  timestamp: string;
  isUrgent: boolean;
  prayerCount?: number;
}

export const INITIAL_PRAYERS: PrayerItem[] = [
  {
    requesterName: "Marcus T.",
    isAnonymous: false,
    prayerCategory: "Freedom from Addiction",
    prayerRequestText: "Praying for permanent strength and sobriety as I begin my maintenance training shift at the new bath house. Lord, keep my mind steady and free from old temptations.",
    assignedPrayerWarrior: "Sister Evelyn & Faith Community Intercessors (Inglewood)",
    intercessionStatus: "Prayer Warriors Interceding",
    timestamp: "Today at 2:15 PM",
    isUrgent: true,
    prayerCount: 14
  },
  {
    requesterName: "Anonymous Sister",
    isAnonymous: true,
    prayerCategory: "Family & Children",
    prayerRequestText: "Asking God for peaceful reunification with my children as I complete my court parenting curriculum. May the Holy Spirit soften all hearts with love and grace.",
    assignedPrayerWarrior: "Elder Joseph • Compton Prayer Ministry",
    intercessionStatus: "Prayer Warriors Interceding",
    timestamp: "Today at 11:30 AM",
    isUrgent: false,
    prayerCount: 22
  },
  {
    requesterName: "David K.",
    isAnonymous: false,
    prayerCategory: "Job & Housing Provision",
    prayerRequestText: "Looking for an open door for permanent rental housing near Inglewood so I can maintain my facility work and attend church regularly.",
    assignedPrayerWarrior: "Pastor Thomas & Intercessory Team",
    intercessionStatus: "Answered Praise Report",
    timestamp: "Yesterday",
    isUrgent: false,
    prayerCount: 31
  },
  {
    requesterName: "Unhoused Brother on Manchester Blvd",
    isAnonymous: false,
    prayerCategory: "Peace of Mind & Spiritual Protection",
    prayerRequestText: "Asking for prayer against anxiety, confusion, and fear on the streets. Thankful for the hot showers and dignity center coming to Manchester.",
    assignedPrayerWarrior: "Brother Raymond & Street Ministry Team",
    intercessionStatus: "Prayer Warriors Interceding",
    timestamp: "Yesterday",
    isUrgent: true,
    prayerCount: 19
  }
];

export const CHURCH_PARTNERS = [
  {
    name: "Greater Hope Missionary Baptist Church",
    location: "Inglewood, CA (Near Market St)",
    pastor: "Pastor L. Jenkins",
    prayerLead: "Sister Evelyn M.",
    ministryFocus: "Street Ministry, Bath House Outreach, Recovery Support"
  },
  {
    name: "Holy Spirit Tabernacle of Praise",
    location: "South Los Angeles, CA (Crenshaw Corridor)",
    pastor: "Bishop C. Daniels",
    prayerLead: "Elder Joseph B.",
    ministryFocus: "Intercessory Prayer Chains, Job Readiness, Family Restoration"
  },
  {
    name: "Compton Faith & Healing Fellowship",
    location: "Compton, CA (Rosecrans Ave)",
    pastor: "Visiting Partner Clergy Team",
    prayerLead: "Deaconess Clara R.",
    ministryFocus: "Court Diversion Mentorship, Reentry Covering, Food & Hygiene Distribution"
  }
];

export default function PrayerWarriorNetwork() {
  const [prayers, setPrayers] = useState<PrayerItem[]>(INITIAL_PRAYERS);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isAnon, setIsAnon] = useState(false);
  const [category, setCategory] = useState<PrayerItem['prayerCategory']>('Healing & Restoration');
  const [requestText, setRequestText] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let unsubSnapshot: (() => void) | undefined;
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      if (unsubSnapshot) {
        unsubSnapshot();
        unsubSnapshot = undefined;
      }
      if (!isVerifiedAdmin(fbUser)) {
        setPrayers(INITIAL_PRAYERS);
        setLoading(false);
        return;
      }

      const q = query(collection(db, 'prayer_requests'), orderBy('timestamp', 'desc'), limit(200));
      unsubSnapshot = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const list: PrayerItem[] = [];
          snapshot.forEach((d) => {
            list.push({ id: d.id, ...d.data() } as PrayerItem);
          });
          setPrayers(list);
        } else {
          setPrayers(INITIAL_PRAYERS);
        }
        setLoading(false);
      }, () => {
        setPrayers(INITIAL_PRAYERS);
        setLoading(false);
      });
    });

    return () => {
      unsubAuth();
      if (unsubSnapshot) unsubSnapshot();
    };
  }, []);

  const handleSubmitPrayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestText.trim()) {
      setActionNotice("Please share your prayer request so our prayer warriors can stand in agreement with you.");
      return;
    }

    setSubmitting(true);
    const newPrayer: PrayerItem = {
      requesterName: (isAnon ? "Anonymous Believer" : (name.trim() || "Community Member")).slice(0, 120),
      requesterPhone: (isAnon ? "" : phone.trim()).slice(0, 40),
      requesterEmail: (isAnon ? "" : email.trim()).slice(0, 160),
      isAnonymous: isAnon,
      prayerCategory: category,
      prayerRequestText: requestText.trim().slice(0, 1500),
      assignedPrayerWarrior: "APWTH Church Prayer Warrior Network",
      intercessionStatus: "Prayer Warriors Interceding",
      timestamp: new Date().toISOString(),
      isUrgent,
      prayerCount: 1
    };

    try {
      await addDoc(collection(db, 'prayer_requests'), newPrayer);
      await logSystemAction(`New prayer request submitted: ${category}`, 'Spiritual Care', `Urgent: ${isUrgent}`);
      setActionNotice("Your prayer request has been received. Our church prayer warriors are interceding on your behalf in the Holy Spirit!");
      setTimeout(() => setActionNotice(null), 6000);
      setShowSubmitModal(false);
      setName('');
      setPhone('');
      setEmail('');
      setRequestText('');
      setIsUrgent(false);
    } catch (err) {
      console.warn("Adding prayer to Firestore failed, adding locally:", err);
      setPrayers(prev => [newPrayer, ...prev]);
      setActionNotice("Your prayer request has been placed on the prayer wall.");
      setTimeout(() => setActionNotice(null), 6000);
      setShowSubmitModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleIncrementPrayer = (id?: string) => {
    setPrayers(prev => prev.map(p => {
      if (p.id === id || (!p.id && p.prayerRequestText === id)) {
        return { ...p, prayerCount: (p.prayerCount || 0) + 1 };
      }
      return p;
    }));
    setActionNotice("Amen! Your prayer of agreement has been added.");
    setTimeout(() => setActionNotice(null), 3000);
  };

  const filteredPrayers = prayers.filter(p => {
    if (filterCategory === 'all') return true;
    return p.prayerCategory === filterCategory;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-amber-950 text-white rounded-3xl p-6 md:p-8 shadow-xl border border-amber-900/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="text-xs font-mono font-bold text-amber-300 flex items-center gap-2">
            <Heart className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
            <span>Led by Love and the Holy Spirit · {BRAND.name} ({BRAND.acronym}) · Est. {BRAND.foundedYear}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold font-sans tracking-tight text-white flex items-center gap-2">
            Spiritual Care &amp; Prayer Warrior Wall
          </h1>
          <p className="text-xs md:text-sm text-slate-300 max-w-2xl leading-relaxed">
            "{BRAND.name} is led by love and the Holy Spirit." Partnering with local churches across Compton, Inglewood, and Greater Los Angeles multi-city corridors to surround every participant, worker, and guest in faithful prayer.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <button
            onClick={() => setShowSubmitModal(true)}
            className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="h-4 w-4" />
            <span>Submit Prayer Request</span>
          </button>
          <a
            href="#gis-properties"
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-all border border-slate-700 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span>GIS Bath Houses</span>
          </a>
        </div>
      </div>

      {actionNotice && (
        <div className="p-3.5 bg-amber-50 border border-amber-300 text-amber-950 rounded-xl text-xs flex items-center gap-2 shadow-xs animate-fadeIn">
          <CheckCircle2 className="h-4 w-4 text-amber-700 shrink-0" />
          <span className="font-semibold">{actionNotice}</span>
        </div>
      )}

      {/* Scripture & Foundation Card */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-3xl p-6 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-1 text-center md:text-left">
          <span className="text-[10px] uppercase font-mono font-bold tracking-widest text-amber-800">
            Scriptural Anchor • Romans 15:13
          </span>
          <p className="text-sm md:text-base font-serif italic text-amber-950">
            "May the God of hope fill you with all joy and peace as you trust in Him, so that you may overflow with hope by the power of the Holy Spirit."
          </p>
          <p className="text-xs text-amber-800/90 font-medium">
            Standing together for healing, clean hearts, peaceful minds, and community restoration.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-center px-4 py-2 bg-white rounded-2xl border border-amber-200 shadow-2xs">
            <span className="block text-xl font-black text-amber-900">{prayers.length}</span>
            <span className="text-[10px] text-slate-500 font-bold">Active Prayers</span>
          </div>
          <div className="text-center px-4 py-2 bg-white rounded-2xl border border-amber-200 shadow-2xs">
            <span className="block text-xl font-black text-emerald-800">
              {prayers.reduce((sum, p) => sum + (p.prayerCount || 1), 0)}
            </span>
            <span className="text-[10px] text-slate-500 font-bold">Prayers Lifted</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Prayer Wall & Church Partner Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Prayer Requests Wall */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-amber-600" />
              <h3 className="text-sm font-bold text-slate-800">Active Intercession Requests</h3>
            </div>

            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="text-xs font-semibold border border-slate-200 rounded-xl px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="all">All Prayer Needs</option>
                <option value="Healing & Restoration">Healing &amp; Restoration</option>
                <option value="Freedom from Addiction">Freedom from Addiction</option>
                <option value="Family & Children">Family &amp; Children</option>
                <option value="Job & Housing Provision">Job &amp; Housing Provision</option>
                <option value="Peace of Mind & Spiritual Protection">Peace of Mind &amp; Protection</option>
              </select>
            </div>
          </div>

          <div className="space-y-3.5">
            {filteredPrayers.map((prayer, idx) => {
              const isUrgent = prayer.isUrgent;
              return (
                <div
                  key={prayer.id || idx}
                  className={`p-5 rounded-2xl border transition-all ${
                    isUrgent
                      ? 'bg-amber-50/40 border-amber-300 shadow-2xs'
                      : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center text-xs font-bold shrink-0">
                        ✝
                      </div>
                      <div>
                        <span className="text-xs font-bold text-slate-900 block">
                          {prayer.requesterName}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {prayer.timestamp}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isUrgent && (
                        <span className="text-[9px] font-bold bg-amber-600 text-white px-2 py-0.5 rounded-full uppercase tracking-wider">
                          Urgent Prayer
                        </span>
                      )}
                      <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                        {prayer.prayerCategory}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed font-sans mt-2 whitespace-pre-wrap">
                    "{prayer.prayerRequestText}"
                  </p>

                  <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
                    <div className="flex items-center gap-1 text-slate-600 font-medium">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Covered by: <strong>{prayer.assignedPrayerWarrior || 'Faith Partner Warriors'}</strong></span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleIncrementPrayer(prayer.id || prayer.prayerRequestText)}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold rounded-lg cursor-pointer transition-colors self-start sm:self-auto"
                    >
                      <Heart className="h-3.5 w-3.5 fill-amber-600 text-amber-600" />
                      <span>Stand in Agreement ({prayer.prayerCount || 1})</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Local Church Partners Directory */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <Users className="h-4 w-4 text-amber-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Partner Churches &amp; Prayer Warriors
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Local congregations standing in continuous prayer for APWTH participants, court-mandated counseling attendees, and bath house staff.
            </p>

            <div className="space-y-3">
              {CHURCH_PARTNERS.map((church, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <h4 className="text-xs font-bold text-slate-800 leading-snug">{church.name}</h4>
                  <div className="text-[10px] text-slate-500 font-mono">{church.location}</div>
                  <div className="text-[10px] text-slate-600">
                    <span className="font-semibold text-slate-700">Pastor:</span> {church.pastor} • <span className="font-semibold text-slate-700">Prayer:</span> {church.prayerLead}
                  </div>
                  <div className="text-[9px] text-amber-800 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-100 mt-1 inline-block">
                    {church.ministryFocus}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 text-center">
              <button
                onClick={() => setShowSubmitModal(true)}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Submit Confidential Request</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Submit Prayer Request Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-amber-600 fill-amber-600" />
                <h3 className="font-bold text-slate-800 text-base">Submit Confidential Prayer Request</h3>
              </div>
              <button
                onClick={() => setShowSubmitModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmitPrayer} className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="flex items-center gap-2 cursor-pointer pb-1">
                  <input
                    type="checkbox"
                    checked={isAnon}
                    onChange={(e) => setIsAnon(e.target.checked)}
                    className="rounded text-amber-600 focus:ring-amber-500"
                  />
                  <span className="font-semibold text-slate-700">Keep my request anonymous</span>
                </label>
              </div>

              {!isAnon && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Your Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Brother Thomas"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Phone Number (Optional)</label>
                    <input
                      type="tel"
                      placeholder="(310) 555-0199"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Prayer Need Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white font-medium"
                >
                  <option value="Healing & Restoration">Healing &amp; Restoration</option>
                  <option value="Freedom from Addiction">Freedom from Addiction &amp; Sobriety</option>
                  <option value="Family & Children">Family &amp; Children Reunification</option>
                  <option value="Job & Housing Provision">Job &amp; Housing Provision</option>
                  <option value="Peace of Mind & Spiritual Protection">Peace of Mind &amp; Spiritual Protection</option>
                  <option value="Emergency Mission Protection">Emergency Mission &amp; Disaster Relief</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Your Prayer Request *</label>
                <textarea
                  rows={4}
                  placeholder="Share what is on your heart... Our prayer warriors will pray in the Holy Spirit with love, compassion, and complete confidentiality."
                  value={requestText}
                  onChange={(e) => setRequestText(e.target.value)}
                  className="w-full p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
                  required
                />
              </div>

              <div className="flex items-center gap-2 p-2.5 bg-amber-50 rounded-xl border border-amber-200">
                <input
                  type="checkbox"
                  id="urgent-check"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                  className="rounded text-amber-600 focus:ring-amber-500"
                />
                <label htmlFor="urgent-check" className="font-bold text-amber-950 text-xs cursor-pointer">
                  Urgent intercession needed immediately (alert local church prayer chains)
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black rounded-xl cursor-pointer transition-colors shadow-xs"
                >
                  {submitting ? 'Submitting...' : 'Send to Prayer Warriors'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
