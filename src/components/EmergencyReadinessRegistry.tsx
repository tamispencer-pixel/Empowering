import React, { useState } from 'react';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { EmergencyRegistrant } from '../types';
import { logSystemAction } from '../utils/logger';
import { 
  Flame, Shield, Clock, CheckCircle2, Send, AlertTriangle, 
  MapPin, Phone, Mail, Award, Truck, Check, Heart, HelpCircle
} from 'lucide-react';
import { BRAND } from '../constants/branding';

export default function EmergencyReadinessRegistry() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [cityState, setCityState] = useState('');
  const [deploymentAvailability, setDeploymentAvailability] = useState<EmergencyRegistrant['deploymentAvailability']>('2-4 weeks');
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [certificationsOrLicenses, setCertificationsOrLicenses] = useState('');
  const [notes, setNotes] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const skillOptions = [
    'Emergency Shelter Operation & Intake',
    'Crisis Counseling & Psychological First Aid',
    'Food Supply & Essential Goods Distribution',
    'Logistics, Trucking & Ground Transport',
    'Medical Care / First Aid / CPR Certified',
    'Bilingual Translation & Outreach',
    'Administrative Disaster Case Management',
    'Aging at Home & Senior Vulnerability Care',
    'Search, Rescue & Site Support Coordination'
  ];

  const toggleSkill = (skill: string) => {
    setSelectedSkills(prev => 
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      setError("Please check the declaration box to consent to emergency readiness verification.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const registrantData = {
      fullName: fullName.trim().slice(0, 120),
      email: email.trim().toLowerCase().slice(0, 160),
      phone: phone.trim().slice(0, 40),
      cityState: cityState.trim().slice(0, 120),
      deploymentAvailability,
      emergencySkills: selectedSkills.slice(0, 12),
      certificationsOrLicenses: certificationsOrLicenses.trim().slice(0, 400),
      notes: notes.trim().slice(0, 1500),
      consent: true,
      dateSubmitted: new Date().toISOString().split('T')[0],
      status: 'Registered' as const
    };

    try {
      const docRef = await addDoc(collection(db, 'emergency_registrants'), registrantData);
      
      // Chronological system log in Firestore
      await logSystemAction(
        `Emergency Registrant signed up: ${fullName.trim()}`,
        'Registry',
        `Availability: ${deploymentAvailability} • Skills: ${selectedSkills.join(', ') || 'General'}`
      );

      setSuccess(true);
      // Reset form fields
      setFullName('');
      setEmail('');
      setPhone('');
      setCityState('');
      setDeploymentAvailability('2-4 weeks');
      setSelectedSkills([]);
      setCertificationsOrLicenses('');
      setNotes('');
      setConsent(false);
    } catch (err: any) {
      console.error("Error submitting to emergency_registrants collection:", err);
      setError("We encountered an issue submitting your emergency registration. Please check your network and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 animate-fade-in">
        <div className="bg-white border-2 border-emerald-500 rounded-3xl p-8 text-center space-y-5 shadow-lg">
          <div className="h-16 w-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle2 className="h-8 w-8 text-emerald-600" />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full text-xs font-mono font-semibold uppercase tracking-wider">
            Registration Confirmed • Stored in Database
          </span>
          <h2 className="text-2xl font-bold font-sans text-slate-800 tracking-tight">
            You Are Registered for Emergency Relief &amp; Disaster Missions!
          </h2>
          <p className="text-slate-600 max-w-md mx-auto text-xs leading-relaxed">
            Thank you for stepping forward to support our community and federal partners during critical incidents. Your profile has been stored in our <strong>emergency_registrants</strong> database. When training windows or emergency declarations arise, our team will coordinate your deployment requirements.
          </p>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600 max-w-lg mx-auto text-left space-y-2">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <Truck className="h-4 w-4 text-emerald-600" />
              <span>Next Steps in the Deployment Pipeline</span>
            </div>
            <p>1. Background and credential review by {BRAND.adminLabel}.</p>
            <p>2. FEMA and Red Cross prerequisite training scheduling.</p>
            <p>3. Direct mobilization alert when active relief deployments are authorized.</p>
          </div>

          <button
            onClick={() => setSuccess(false)}
            className="mt-4 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-sm inline-flex items-center gap-2"
          >
            <Flame className="h-4 w-4" />
            <span>Submit Another Registration</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-3xl p-6 md:p-10 shadow-sm animate-fade-in space-y-8">
      {/* Header Banner */}
      <div className="border-b border-slate-100 pb-6 flex flex-col md:flex-row md:items-center gap-4">
        <div className="h-14 w-14 bg-gradient-to-tr from-amber-600 to-amber-500 rounded-2xl flex items-center justify-center text-white shadow-md shrink-0">
          <Flame className="h-7 w-7" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-wider text-amber-800">
            <span>{BRAND.name} ({BRAND.acronym}) · Est. {BRAND.foundedYear}</span>
            <span>·</span>
            <span>NPI# {BRAND.identifiers.npi}</span>
            <span>·</span>
            <span>{BRAND.identifiers.dnb}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold font-sans text-slate-800 tracking-tight mt-1">
            Emergency Readiness Registry
          </h1>
          <p className="text-xs md:text-sm text-slate-500 mt-1 leading-relaxed">
            Register with {BRAND.name} ({BRAND.acronym}) for disaster relief, crisis intervention, and multi-city/multi-state emergency deployments across {BRAND.serviceReach.laCountyCities.join(', ')} and {BRAND.serviceReach.multiStates.join(', ')}. Personnel receive federal training scheduling and mobilization alerts.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Contact Info */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">
            1. Registrant Identification &amp; Contact Details
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Marcus Washington"
                className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. mwashington@example.com"
                className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Telephone Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. (310) 555-0199"
                className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                City &amp; State *
              </label>
              <input
                type="text"
                required
                value={cityState}
                onChange={(e) => setCityState(e.target.value)}
                placeholder="e.g. Compton, CA or Los Angeles, CA"
                className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>
          </div>
        </div>

        {/* Deployment Availability */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">
            2. Deployment Availability &amp; Mission Duration
          </h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Select how many consecutive weeks you would be prepared to deploy to an active disaster site or regional emergency shelter.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {(['1-2 weeks', '2-4 weeks', '4+ weeks', 'As needed', 'Local Only'] as const).map((duration) => (
              <button
                key={duration}
                type="button"
                onClick={() => setDeploymentAvailability(duration)}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer text-center ${
                  deploymentAvailability === duration
                    ? 'bg-amber-600 text-white border-amber-600 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-amber-500 hover:bg-white'
                }`}
              >
                {duration}
              </button>
            ))}
          </div>
        </div>

        {/* Skills & Experience */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 font-mono">
            3. Disaster Skills &amp; Specialized Capabilities
          </h3>
          <p className="text-xs text-slate-500">
            Select the areas where you have background, licenses, or desire to receive federal relief training:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {skillOptions.map((skill) => {
              const isSelected = selectedSkills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleSkill(skill)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-medium border text-left flex items-center justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-amber-50 text-amber-950 border-amber-400 font-bold'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span>{skill}</span>
                  {isSelected ? (
                    <CheckCircle2 className="h-4 w-4 text-amber-600 shrink-0" />
                  ) : (
                    <div className="h-4 w-4 border border-slate-300 rounded-full shrink-0"></div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Certifications & Badges */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <label className="block text-xs font-bold text-slate-700">
            FEMA Badges, Professional Licenses, or Certifications (Optional)
          </label>
          <input
            type="text"
            value={certificationsOrLicenses}
            onChange={(e) => setCertificationsOrLicenses(e.target.value)}
            placeholder="e.g. FEMA ICS-100 / 700 / 800, Red Cross Badges, CDL, EMT, RN, CADC Counselor"
            className="w-full px-3.5 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
          />
        </div>

        {/* Additional Notes */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <label className="block text-xs font-bold text-slate-700">
            Special Notes or Mobility Preferences
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Please share any specific languages spoken, vehicle accessibility, or scheduling considerations."
            className="w-full px-3.5 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white resize-none"
          />
        </div>

        {/* Declaration and Consent */}
        <div className="relative flex items-start p-4 border border-slate-200 rounded-2xl bg-slate-50 hover:bg-slate-100/60 transition-colors">
          <div className="flex items-center h-5">
            <input
              id="emergency-consent"
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="h-4 w-4 text-amber-600 border-slate-300 rounded focus:ring-amber-500 cursor-pointer"
            />
          </div>
          <div className="ml-3 text-xs">
            <label htmlFor="emergency-consent" className="font-bold text-slate-800 select-none cursor-pointer">
              Readiness Declaration &amp; Information Verification *
            </label>
            <p className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">
              I consent to having {BRAND.name} ({BRAND.acronym}) administrators store my contact details in the <strong>emergency_registrants</strong> database and verify my credentials under our{' '}
              <a href="#privacy" className="text-emerald-700 font-semibold underline">Privacy Policy</a> &amp;{' '}
              <a href="#terms" className="text-emerald-700 font-semibold underline">Terms</a>.
            </p>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-2 flex items-center justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-8 py-3 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer shadow-md transition-all uppercase tracking-wider"
          >
            {submitting ? 'Registering Profile...' : 'Complete Emergency Registration'}
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
