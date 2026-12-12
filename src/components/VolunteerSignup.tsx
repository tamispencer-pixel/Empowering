import React, { useState } from 'react';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { ProgramStatus } from '../types';
import { Send, CheckCircle2, Heart, Shield, Clock, Flame, Truck, Users, Award, AlertTriangle } from 'lucide-react';
import { BRAND } from '../constants/branding';
import CredentialTrustBar from './CredentialTrustBar';

export default function VolunteerSignup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cityState, setCityState] = useState('');
  const [role, setRole] = useState<'Volunteer' | 'Counselor' | 'Both'>('Volunteer');
  const [qualifications, setQualifications] = useState('');
  const [availability, setAvailability] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Disaster Ready & Emergency Relief Deployment State
  const [disasterReadyInterest, setDisasterReadyInterest] = useState(false);
  const [deploymentWeeks, setDeploymentWeeks] = useState<'1-2 weeks' | '2-4 weeks' | '4+ weeks' | 'As needed'>('2-4 weeks');
  const [selectedEmergencySkills, setSelectedEmergencySkills] = useState<string[]>([]);
  const [certificationsOrBadges, setCertificationsOrBadges] = useState('');

  const emergencySkillOptions = [
    'Shelter Management & Intake',
    'Crisis Counseling & Psychological First Aid',
    'Food / Relief Supply Distribution',
    'Logistics, Trucking & Transport',
    'Medical / First Aid / CPR Certified',
    'Language Translation / Bilingual',
    'Administrative & Case Documentation',
    'Youth & Elderly Care Support'
  ];

  const toggleEmergencySkill = (skill: string) => {
    setSelectedEmergencySkills(prev => 
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      setError("Please check the declaration box to consent to information verification.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const volunteerData = {
      name: name.trim().slice(0, 120),
      email: email.trim().toLowerCase().slice(0, 160),
      phone: phone.trim().slice(0, 40),
      cityState: cityState.trim().slice(0, 120),
      role,
      qualifications: qualifications.trim().slice(0, 2000),
      availability: availability.trim().slice(0, 200),
      consent: true,
      dateSubmitted: new Date().toISOString().split('T')[0],
      status: 'Pending' as ProgramStatus,
      // Disaster Relief Deployment Info
      disasterReadyInterest: Boolean(disasterReadyInterest),
      deploymentWeeks: disasterReadyInterest ? deploymentWeeks : '',
      emergencySkills: disasterReadyInterest ? selectedEmergencySkills.slice(0, 12) : [],
      certificationsOrBadges: disasterReadyInterest ? certificationsOrBadges.trim().slice(0, 400) : ''
    };

    try {
      await addDoc(collection(db, 'volunteers'), volunteerData);
      setSuccess(true);
      // Reset form fields
      setName('');
      setEmail('');
      setPhone('');
      setCityState('');
      setRole('Volunteer');
      setQualifications('');
      setAvailability('');
      setConsent(false);
      setDisasterReadyInterest(false);
      setSelectedEmergencySkills([]);
      setCertificationsOrBadges('');
    } catch (err: any) {
      console.error("Error submitting volunteer form:", err);
      setError("We encountered an issue submitting your application. Please check your network and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4">
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-8 text-center shadow-sm space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-emerald-100 rounded-full text-emerald-600 mb-2">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <h2 className="text-2xl font-bold font-sans text-slate-800 tracking-tight">
            Application Submitted Successfully!
          </h2>
          <p className="text-slate-600 max-w-md mx-auto text-sm leading-relaxed">
            Thank you for applying to support <span className="font-semibold text-slate-800">{BRAND.name} ({BRAND.acronym})</span>. Your credentials and availability are securely transmitted to {BRAND.adminLabel}.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4 text-xs text-slate-500 font-sans">
            <div className="flex items-center gap-1">
              <Shield className="h-4 w-4 text-slate-400" /> Secure Encryption Active
            </div>
            <div className="hidden sm:block text-slate-300">•</div>
            <div className="flex items-center gap-1">
              <Clock className="h-4 w-4 text-slate-400" /> Response within 48-72 business hours
            </div>
          </div>
          <button
            onClick={() => setSuccess(false)}
            className="mt-6 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold cursor-pointer transition-colors shadow-sm inline-flex items-center gap-2"
          >
            <Heart className="h-4 w-4" />
            <span>Apply for Another Role</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 md:p-8 shadow-sm">
      <div className="border-b border-slate-100 pb-5 mb-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="relative shrink-0">
          <img
            src="/apwth_heart_logo.png"
            alt={`${BRAND.name} Logo`}
            className="h-14 w-14 object-contain rounded-xl p-0.5 bg-white border border-slate-200 shadow-xs"
          />
          <span className="absolute -top-1 -right-1 bg-white border border-slate-200 rounded px-0.5 text-[8px] font-bold text-slate-700">™</span>
        </div>
        <div className="space-y-1">
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 block">
            {BRAND.name} ({BRAND.acronym}) · Est. {BRAND.foundedYear}
          </span>
          <h1 className="text-2xl font-bold font-sans text-slate-800 tracking-tight flex items-center gap-2">
            Volunteer &amp; Counselor Application
          </h1>
          <CredentialTrustBar tone="light" compact className="pt-0.5" />
          <p className="text-sm text-slate-500 pt-1 leading-relaxed">
            Join our multi-city supportive framework ({BRAND.serviceReach.laCountyCities.join(', ')}) and multi-state network ({BRAND.serviceReach.multiStates.join(', ')}). Applications are private, secured, and reviewed under strict confidentiality.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-100 text-red-700 text-sm rounded-lg flex items-start gap-2">
          <Shield className="h-5 w-5 shrink-0 mt-0.5 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. John Doe"
              className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. john@example.com"
              className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              Telephone Number *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. (510) 555-0100"
              className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
              City &amp; State *
            </label>
            <input
              type="text"
              required
              value={cityState}
              onChange={(e) => setCityState(e.target.value)}
              placeholder="e.g. Oakland, CA"
              className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Role Requested *
          </label>
          <div className="grid grid-cols-3 gap-3">
            {(['Volunteer', 'Counselor', 'Both'] as const).map((r) => (
              <label
                key={r}
                className={`flex items-center justify-center p-3 border rounded-lg text-sm font-medium cursor-pointer transition-all ${
                  role === r
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-semibold'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                }`}
              >
                <input
                  type="radio"
                  name="role"
                  value={r}
                  checked={role === r}
                  onChange={() => setRole(r)}
                  className="sr-only"
                />
                <span>{r}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Qualifications, Licenses &amp; Experience *
          </label>
          <textarea
            required
            rows={4}
            value={qualifications}
            onChange={(e) => setQualifications(e.target.value)}
            placeholder="Please detail your educational background, active state licensing (e.g. LMFT, LCSW, CADC), or general volunteer experience."
            className="w-full px-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white resize-none"
          />
        </div>

        {/* Disaster Ready & Emergency Relief Deployment Register */}
        <div className="p-5 border-2 border-emerald-300/80 rounded-2xl bg-gradient-to-br from-emerald-50/70 via-teal-50/40 to-slate-50 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-600 text-white flex items-center gap-1 shadow-2xs">
                  <Flame className="h-3 w-3" /> Federal &amp; Disaster Ready
                </span>
                <span className="text-[11px] font-semibold text-emerald-800">
                  Emergency Relief Assistant Roster
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-800 tracking-tight">
                Participate in Emergency Relief &amp; Deployment Missions
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed max-w-xl">
                When active disasters strike, APWTH puts in requests to send trained personnel out on federal and community relief assignments. Would you like to be placed on our active deployment list to receive training and be deployed for multiple weeks?
              </p>
            </div>

            <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
              <input
                type="checkbox"
                checked={disasterReadyInterest}
                onChange={(e) => setDisasterReadyInterest(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
            </label>
          </div>

          {disasterReadyInterest && (
            <div className="pt-4 border-t border-emerald-200/80 space-y-4 animate-fade-in">
              <div>
                <label className="block text-xs font-bold text-emerald-950 uppercase tracking-wider mb-2">
                  Emergency Deployment Availability (Weeks you can be deployed out) *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['1-2 weeks', '2-4 weeks', '4+ weeks', 'As needed'] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setDeploymentWeeks(w)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-all cursor-pointer text-center ${
                        deploymentWeeks === w
                          ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-emerald-500'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-emerald-950 uppercase tracking-wider mb-2">
                  Relief &amp; Skill Capabilities (Select all that apply)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {emergencySkillOptions.map((skill) => {
                    const isSelected = selectedEmergencySkills.includes(skill);
                    return (
                      <button
                        key={skill}
                        type="button"
                        onClick={() => toggleEmergencySkill(skill)}
                        className={`py-2 px-3 rounded-lg text-xs font-medium border text-left flex items-center justify-between transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-100/90 text-emerald-900 border-emerald-400 font-semibold'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span>{skill}</span>
                        {isSelected && <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-emerald-950 uppercase tracking-wider mb-1.5">
                  Prior Federal Badges, FEMA Certifications, or Licenses (Optional)
                </label>
                <input
                  type="text"
                  value={certificationsOrBadges}
                  onChange={(e) => setCertificationsOrBadges(e.target.value)}
                  placeholder="e.g. FEMA ICS-100/700, Red Cross Shelter Badges, Commercial Driver's License (CDL), EMT"
                  className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
              </div>

              <div className="p-3 bg-emerald-100/60 border border-emerald-300 rounded-xl text-[11px] text-emerald-900 flex items-center gap-2">
                <Truck className="h-4 w-4 text-emerald-700 shrink-0" />
                <span>You will be entered into APWTH's official Disaster Ready roster for federal training scheduling and rapid deployment notification.</span>
              </div>
            </div>
          )}
        </div>

        <div className="relative flex items-start p-4 border border-slate-200 rounded-xl bg-slate-50 hover:bg-slate-100/50 transition-colors">
          <div className="flex items-center h-5">
            <input
              id="consent"
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="h-4 w-4 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500"
            />
          </div>
          <div className="ml-3 text-sm">
            <label htmlFor="consent" className="font-medium text-slate-700 select-none cursor-pointer">
              Applicant Declaration *
            </label>
            <p className="text-slate-500 text-xs mt-0.5 leading-relaxed">
              I certify that all details submitted are truthful. I consent to having {BRAND.name} ({BRAND.acronym}) administrators verify my background credentials under our{' '}
              <a href="#privacy" className="text-emerald-700 font-semibold underline">Privacy Policy</a> and{' '}
              <a href="#terms" className="text-emerald-700 font-semibold underline">Terms &amp; Conditions</a>.
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold flex items-center gap-2 cursor-pointer shadow-sm transition-colors"
          >
            {submitting ? 'Submitting...' : 'Submit Application'}
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
