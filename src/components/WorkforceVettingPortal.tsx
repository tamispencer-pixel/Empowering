import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, onSnapshot, addDoc, query, orderBy, limit } from 'firebase/firestore';
import { 
  UserCheck, ShieldCheck, Heart, AlertTriangle, CheckCircle2, 
  Briefcase, Search, Plus, Sparkles, Filter, Droplets, Users, FileText, BadgeCheck
} from 'lucide-react';
import { logSystemAction } from '../utils/logger';
import { BRAND } from '../constants/branding';
import { isVerifiedAdmin } from '../utils/firebaseSecurity';

export interface VettedCandidate {
  id?: string;
  fullName: string;
  phone: string;
  email: string;
  assignedFacilityType: 'Facility Maintenance' | 'Bath House Attendant' | 'Sanitation & Linen Operator' | 'Hospitality & Guest Check-In' | 'Site Security & Peacekeeper';
  housingStatus: 'Unhoused / In Transition' | 'Formerly Unhoused' | 'APWTH Re-entry Housing Resident' | 'Local Community Resident';
  vettingStage: 'Initial Intake' | 'Behavioral Screening Passed' | 'Background Review' | 'Conduct Code Signed' | 'Active Training' | 'Deployed on Shift';
  behavioralAssessmentNotes: string;
  conductAgreementSigned: boolean;
  spiritualSupportRequested: boolean;
  assignedProperty: string;
  dateScreened: string;
  status: 'Approved' | 'In Review' | 'Needs Follow-Up' | 'Disqualified';
}

export const INITIAL_CANDIDATES: VettedCandidate[] = [
  {
    fullName: "Darnell Washington",
    phone: "(310) 555-0182",
    email: "dwashington.la@gmail.com",
    assignedFacilityType: "Facility Maintenance",
    housingStatus: "Formerly Unhoused",
    vettingStage: "Deployed on Shift",
    behavioralAssessmentNotes: "Demonstrates calm, respectful demeanor. Completed 30 days transitional living with zero behavioral incidents. Skilled in facility repairs and commercial sanitization.",
    conductAgreementSigned: true,
    spiritualSupportRequested: true,
    assignedProperty: "Manchester Community Bath House (Inglewood)",
    dateScreened: "2026-11-04",
    status: "Approved"
  },
  {
    fullName: "Marcus 'Trey' Johnson",
    phone: "(323) 555-0941",
    email: "trey.j.reentry@outlook.com",
    assignedFacilityType: "Sanitation & Linen Operator",
    housingStatus: "APWTH Re-entry Housing Resident",
    vettingStage: "Active Training",
    behavioralAssessmentNotes: "Prop 36 graduate with perfect attendance. Shows deep humility and desire to give back. Signed code of conduct adhering to peaceful conflict resolution.",
    conductAgreementSigned: true,
    spiritualSupportRequested: true,
    assignedProperty: "Century Blvd Community Bath House (Inglewood)",
    dateScreened: "2026-11-06",
    status: "Approved"
  },
  {
    fullName: "Angela Marie Morales",
    phone: "(310) 555-8321",
    email: "a.morales.inglewood@yahoo.com",
    assignedFacilityType: "Hospitality & Guest Check-In",
    housingStatus: "Local Community Resident",
    vettingStage: "Deployed on Shift",
    behavioralAssessmentNotes: "Former medical receptionist. Exceptional empathy and hospitality. Experienced in de-escalation, welcoming unhoused participants with love and respect.",
    conductAgreementSigned: true,
    spiritualSupportRequested: true,
    assignedProperty: "Crenshaw Blvd Community Wellness Center",
    dateScreened: "2026-10-29",
    status: "Approved"
  },
  {
    fullName: "Kenneth Ray Brooks",
    phone: "(424) 555-7120",
    email: "kbrooks.workforce@gmail.com",
    assignedFacilityType: "Site Security & Peacekeeper",
    housingStatus: "Unhoused / In Transition",
    vettingStage: "Conduct Code Signed",
    behavioralAssessmentNotes: "Currently residing at transitional shelter. Fully cleared behavioral assessment: gentle, firm, respectful. Pledged to uphold prayer-guided, non-belligerent atmosphere.",
    conductAgreementSigned: true,
    spiritualSupportRequested: false,
    assignedProperty: "Prairie Ave Community & Youth Pavilion",
    dateScreened: "2026-11-08",
    status: "In Review"
  }
];

export default function WorkforceVettingPortal() {
  const [candidates, setCandidates] = useState<VettedCandidate[]>(INITIAL_CANDIDATES);
  const [loading, setLoading] = useState(true);
  const [filterStage, setFilterStage] = useState<string>('all');
  const [filterFacility, setFilterFacility] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formRole, setFormRole] = useState<VettedCandidate['assignedFacilityType']>('Facility Maintenance');
  const [formHousing, setFormHousing] = useState<VettedCandidate['housingStatus']>('Unhoused / In Transition');
  const [formProperty, setFormProperty] = useState('Manchester Community Bath House (Inglewood)');
  const [formNotes, setFormNotes] = useState('');
  const [formConductAgreed, setFormConductAgreed] = useState(true);
  const [formPrayerSupport, setFormPrayerSupport] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let unsubSnapshot: (() => void) | undefined;
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      if (unsubSnapshot) {
        unsubSnapshot();
        unsubSnapshot = undefined;
      }
      const verified = isVerifiedAdmin(fbUser);
      setIsAdmin(verified);
      if (!verified) {
        setCandidates(INITIAL_CANDIDATES);
        setLoading(false);
        return;
      }

      const q = query(collection(db, 'facility_staffing_vetting'), orderBy('fullName', 'asc'), limit(200));
      unsubSnapshot = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const list: VettedCandidate[] = [];
          snapshot.forEach((d) => {
            list.push({ id: d.id, ...d.data() } as VettedCandidate);
          });
          setCandidates(list);
        } else {
          setCandidates(INITIAL_CANDIDATES);
        }
        setLoading(false);
      }, () => {
        setCandidates(INITIAL_CANDIDATES);
        setLoading(false);
      });
    });

    return () => {
      unsubAuth();
      if (unsubSnapshot) unsubSnapshot();
    };
  }, []);

  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isVerifiedAdmin(auth.currentUser)) {
      setActionNotice("Administrator sign-in is required to save workforce screening records.");
      return;
    }
    if (!formName || !formPhone) {
      setActionNotice("Please provide the candidate's name and contact phone number.");
      return;
    }

    if (!formConductAgreed) {
      setActionNotice("Candidate must sign and agree to the Non-Belligerent Peaceful Conduct Code before intake can be completed.");
      return;
    }

    setSubmitting(true);
    const newCandidate: VettedCandidate = {
      fullName: formName.trim().slice(0, 120),
      phone: formPhone.trim().slice(0, 40),
      email: formEmail.trim().slice(0, 160),
      assignedFacilityType: formRole,
      housingStatus: formHousing,
      vettingStage: 'Behavioral Screening Passed',
      behavioralAssessmentNotes: (formNotes || "Screened by APWTH Administration. Acknowledged behavioral charter and commitment to maintaining respectful community facility environment.").slice(0, 1000),
      conductAgreementSigned: formConductAgreed,
      spiritualSupportRequested: formPrayerSupport,
      assignedProperty: formProperty.trim().slice(0, 160),
      dateScreened: new Date().toISOString().split('T')[0],
      status: 'Approved'
    };

    try {
      await addDoc(collection(db, 'facility_staffing_vetting'), newCandidate);
      await logSystemAction(`Workforce maintenance candidate vetted: ${formName}`, 'Workforce', `Role: ${formRole}`);
      setActionNotice(`Candidate "${formName}" successfully screened and added to workforce roster!`);
      setTimeout(() => setActionNotice(null), 5000);
      setShowAddModal(false);
      setFormName('');
      setFormPhone('');
      setFormEmail('');
      setFormNotes('');
    } catch (err) {
      console.warn("Adding to Firestore failed:", err);
      setActionNotice("Unable to save candidate record. Verify administrator permissions.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCandidates = candidates.filter(cand => {
    const matchesStage = filterStage === 'all' || cand.vettingStage === filterStage;
    const matchesFacility = filterFacility === 'all' || cand.assignedFacilityType === filterFacility;
    const matchesSearch = 
      cand.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cand.assignedProperty.toLowerCase().includes(searchTerm.toLowerCase()) ||
      cand.behavioralAssessmentNotes.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStage && matchesFacility && matchesSearch;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white rounded-3xl p-6 md:p-8 shadow-xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="text-[11px] font-mono font-bold text-emerald-300 flex items-center gap-2">
            <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
            <span>{BRAND.name} ({BRAND.acronym}) · Workforce &amp; Construction Trades · NPI# {BRAND.identifiers.npi}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold font-sans tracking-tight text-white flex items-center gap-2">
            Facility Maintenance Staffing &amp; Vetting Roster
          </h1>
          <p className="text-xs md:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Established {BRAND.foundedYear} · {BRAND.name} ({BRAND.acronym}). Creating dignified employment for unhoused, youth, construction trades, and community participants maintaining LA County bath houses and recovery centers across {BRAND.serviceReach.laCountyCities.join(', ')} and {BRAND.serviceReach.multiStates.join(', ')}.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          {isAdmin && (
            <button
              onClick={() => setShowAddModal(true)}
              className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Screen New Candidate</span>
            </button>
          )}
          <a
            href="#gis-properties"
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-all border border-slate-700 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Briefcase className="h-4 w-4 text-emerald-400" />
            <span>GIS Property Hub</span>
          </a>
        </div>
      </div>

      {actionNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2 shadow-xs animate-fadeIn">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{actionNotice}</span>
        </div>
      )}

      {/* 4-Tier Behavioral Vetting Standards Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              The APWTH Dignity &amp; Behavioral Standards Charter
            </h3>
            <p className="text-xs text-slate-500">
              Guiding employment transition with high expectations, structured accountability, and Christian love
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
              <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px]">1</span>
              <span>Peaceful Demeanor</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              No belligerent, aggressive, or chaotic behavior. Every worker must be a stabilizing presence for vulnerable visitors.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-100 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-sky-900">
              <span className="w-5 h-5 rounded-full bg-sky-600 text-white flex items-center justify-center text-[10px]">2</span>
              <span>Sanitation &amp; Pride</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Maintain pristine community suites, clean towel service, and hygienic facility standards with commercial-grade diligence.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-purple-50/60 border border-purple-100 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-purple-900">
              <span className="w-5 h-5 rounded-full bg-purple-600 text-white flex items-center justify-center text-[10px]">3</span>
              <span>Sobriety &amp; Safety</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Drug-free shift adherence and safety checks. Paired with certified counselors for relapse prevention support.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-100 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <span className="w-5 h-5 rounded-full bg-amber-600 text-white flex items-center justify-center text-[10px]">4</span>
              <span>Spiritual Covering</span>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Covered by prayer warriors from local partner churches. Led by love, faith, and Holy Spirit guidance.
            </p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <select
            value={filterFacility}
            onChange={(e) => setFilterFacility(e.target.value)}
            className="text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Maintenance Roles</option>
            <option value="Facility Maintenance">Facility Maintenance</option>
            <option value="Bath House Attendant">Bath House Attendant</option>
            <option value="Sanitation & Linen Operator">Sanitation &amp; Linen Operator</option>
            <option value="Hospitality & Guest Check-In">Hospitality &amp; Guest Check-In</option>
            <option value="Site Security & Peacekeeper">Site Security &amp; Peacekeeper</option>
          </select>

          <select
            value={filterStage}
            onChange={(e) => setFilterStage(e.target.value)}
            className="text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">All Vetting Stages</option>
            <option value="Deployed on Shift">Deployed on Shift</option>
            <option value="Active Training">Active Training</option>
            <option value="Conduct Code Signed">Conduct Code Signed</option>
            <option value="Behavioral Screening Passed">Behavioral Screening Passed</option>
          </select>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search candidate name, assigned site..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
          />
        </div>
      </div>

      {/* Vetted Candidates Table */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xs">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Active Staffing Candidates ({filteredCandidates.length})
          </span>
          <span className="text-[10px] text-slate-400 font-mono">
            Directly Linked to LA County Community Facilities
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5">Candidate / Contact</th>
                <th className="px-5 py-3.5">Assigned Facility Role</th>
                <th className="px-5 py-3.5">Assigned Location</th>
                <th className="px-5 py-3.5">Housing Status</th>
                <th className="px-5 py-3.5">Vetting Stage</th>
                <th className="px-5 py-3.5">Conduct &amp; Behavioral Notes</th>
                <th className="px-5 py-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCandidates.map((cand, idx) => (
                <tr key={cand.id || idx} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="font-bold text-slate-800 text-xs">{cand.fullName}</div>
                    <div className="text-[11px] text-slate-500 font-mono mt-0.5">{cand.phone}</div>
                    <div className="text-[10px] text-slate-400">{cand.email}</div>
                  </td>

                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg">
                      <Briefcase className="h-3.5 w-3.5 text-emerald-600" />
                      {cand.assignedFacilityType}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-xs font-medium text-slate-700">
                    {cand.assignedProperty}
                  </td>

                  <td className="px-5 py-4">
                    <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                      {cand.housingStatus}
                    </span>
                  </td>

                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                      <BadgeCheck className="h-3 w-3 text-emerald-600" />
                      {cand.vettingStage}
                    </span>
                  </td>

                  <td className="px-5 py-4 max-w-xs">
                    <p className="text-[11px] text-slate-600 leading-snug line-clamp-2">
                      {cand.behavioralAssessmentNotes}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-[10px]">
                      {cand.conductAgreementSigned && (
                        <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                          ✓ Conduct Code Signed
                        </span>
                      )}
                      {cand.spiritualSupportRequested && (
                        <span className="text-amber-700 font-bold flex items-center gap-0.5">
                          ✝ Prayer Covered
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-600 text-white">
                      {cand.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Candidate Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800 text-base">Candidate Behavioral Screening &amp; Intake</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCandidate} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    placeholder="Candidate full name"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    placeholder="(310) 555-0199"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Assigned Maintenance Role</label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-medium"
                  >
                    <option value="Facility Maintenance">Facility Maintenance</option>
                    <option value="Bath House Attendant">Bath House Attendant</option>
                    <option value="Sanitation & Linen Operator">Sanitation &amp; Linen Operator</option>
                    <option value="Hospitality & Guest Check-In">Hospitality &amp; Guest Check-In</option>
                    <option value="Site Security & Peacekeeper">Site Security &amp; Peacekeeper</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Housing &amp; Program Status</label>
                  <select
                    value={formHousing}
                    onChange={(e) => setFormHousing(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-medium"
                  >
                    <option value="Unhoused / In Transition">Unhoused / In Transition</option>
                    <option value="Formerly Unhoused">Formerly Unhoused</option>
                    <option value="APWTH Re-entry Housing Resident">APWTH Re-entry Housing Resident</option>
                    <option value="Local Community Resident">Local Community Resident</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Assigned Community Facility</label>
                <input
                  type="text"
                  placeholder="e.g. Manchester Community Bath House (Inglewood)"
                  value={formProperty}
                  onChange={(e) => setFormProperty(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Behavioral Assessment &amp; Demeanor Notes</label>
                <textarea
                  rows={3}
                  placeholder="Verify peaceful demeanor, respectful tone, ability to follow guidance, and non-belligerent conduct..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>

              <div className="space-y-2 p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 text-xs text-slate-700">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formConductAgreed}
                    onChange={(e) => setFormConductAgreed(e.target.checked)}
                    className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="font-semibold text-emerald-950">
                    Mandatory Code of Conduct: Candidate has been vetted and explicitly agrees to uphold a peaceful, safe, non-belligerent environment free of erratic, disruptive, or hostile actions.
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={formPrayerSupport}
                    onChange={(e) => setFormPrayerSupport(e.target.checked)}
                    className="rounded text-amber-600 focus:ring-amber-500"
                  />
                  <span className="text-slate-700">
                    Connect candidate with APWTH Church Prayer Warrior covering &amp; spiritual mentorship.
                  </span>
                </label>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold cursor-pointer transition-colors shadow-xs"
                >
                  {submitting ? 'Screening...' : 'Approve & Assign Candidate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
