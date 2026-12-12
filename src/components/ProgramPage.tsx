import React, { useState } from 'react';
import { 
  ExternalLink, ShieldCheck, Bookmark, ArrowRight, HeartHandshake, Briefcase, 
  Home, Calendar, Clock, MapPin, Phone, Mail, Award, CheckCircle2,
  Sparkles, Lock, FileText, Building2, Shield, Heart, Share2, HelpCircle
} from 'lucide-react';
import { db } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import CandidSeal from './CandidSeal';
import AdminOperationsCard from './AdminOperationsCard';
import CredentialTrustBar from './CredentialTrustBar';
import { BRAND } from '../constants/branding';
import { normalizeProgramName } from '../utils/firebaseSecurity';

interface ProgramPageProps {
  programKey: 'prop36' | 'housing' | 'employment' | 'domestic-violence' | 'parenting' | 'services';
}

export default function ProgramPage({ programKey }: ProgramPageProps) {
  const googleFormUrl = "https://docs.google.com/forms/d/e/1FAIpQLSfVGOZwsgz_rBYz7MIqBL1PGEHHqUAFGga7PDpzqf3DkRBzOw/viewform?usp=dialog";
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingName, setBookingName] = useState('');
  const [bookingEmail, setBookingEmail] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split('T')[0]);
  const [bookingTime, setBookingTime] = useState('10:00');
  const [bookingSubmitted, setBookingSubmitted] = useState(false);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = bookingName.trim().slice(0, 120);
    const cleanEmail = (bookingEmail.trim() || 'appointment-request@apwth.org').toLowerCase().slice(0, 160);
    const cleanPhone = bookingPhone.trim().slice(0, 40);
    if (!cleanName || !cleanPhone) return;

    try {
      await addDoc(collection(db, 'submissions'), {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        program: normalizeProgramName(getProgramData().title),
        dateSubmitted: new Date().toISOString().split('T')[0],
        preferredDate: bookingDate.slice(0, 20),
        preferredTime: bookingTime.slice(0, 30),
        status: 'Pending',
        source: `Program Page (${programKey})`.slice(0, 80)
      });
    } catch (err) {
      console.warn('Program booking submission fallback:', err);
    }
    setBookingSubmitted(true);
  };

  const getProgramData = () => {
    switch (programKey) {
      case 'housing':
        return {
          title: "Sober & Transitional Living Facility • Real Estate, Housing & Aging at Home",
          subtitle: "Licensed Residential Living • Compton & Los Angeles Administrative Base • Safe Haven & Supportive Re-Entry",
          tagline: "Serving Low-Income, Pregnant & Parenting Women with Young Children, Re-Entry Candidates, and Aging at Home Families",
          description: `Stable housing is the foundation of hope. ${BRAND.name} (${BRAND.acronym}) operates licensed residential living with administrative headquarters located in Compton, CA (${BRAND.headquarters.address}), serving LA County multi-cities and CA, OH, FL, AZ, MS. Residence locations remain strictly confidential for resident privacy and safety.`,
          buttonText: "Start Housing Intake",
          amenities: [
            "Private & Semi-Private Bedrooms with Walk-in Closets",
            "Family & Group Activity Living Spaces",
            "Full Laundry Facility & Modern Kitchen",
            "On-site Administrative Office & Private Consultation Rooms",
            "Aging at Home Support & Essential Home Delivery Care",
            "Prime Accessibility: Direct transit connections, freeways, schools & medical facilities"
          ],
          benefits: [
            "Resident-sponsored case management assistance & individualized recovery planning",
            "On-site alcohol & substance recovery counseling and weekly 12-step support cohorts",
            "Aging at Home & Home Delivery Care assistance for vulnerable seniors and family elders",
            "Domestic violence safety training, trauma recovery, and crisis intervention",
            "Parenting education, early childhood bonding, and family stabilization classes",
            "Job readiness counseling, resume building, and vocational employment placement",
            "Financial literacy, personal budgeting, credit repair, and independent homeownership referrals",
            "Family outings, educational field trips, cultural events, and spiritual enrichment"
          ],
          icon: <Home className="h-10 w-10 text-emerald-600" />
        };
      case 'prop36':
        return {
          title: "Prop 36 & Anger Management Program",
          subtitle: "Court-approved online courses and classes for diversionary behavioral health integration.",
          tagline: "Certified Court Diversion & Clinical Progress Letters",
          description: "Our program offers court-approved online courses and classes for Prop 36 & Anger Management to support individuals in completing their mandated diversion requirements. We provide a structured, evidence-based pathway with flexible online and in-person session models.",
          buttonText: "Start Prop 36 Intake",
          amenities: [
            "Live Interactive Remote Classes & Digital CBT Workbooks",
            "Weekly Clinical Counselor Progress Verifications",
            "Official Court Filing Proof of Enrollment & Docket Letters",
            "Flexible Scheduling for Working Adults"
          ],
          benefits: [
            "Licensed and Court-approved certification of completion",
            "Flexible online courses and interactive remote classes tailored for busy schedules",
            "Dedicated licensed clinical counselors & progress reports for court files",
            "Cognitive-Behavioral Therapy (CBT) modules and digital workbook reviews"
          ],
          icon: <ShieldCheck className="h-10 w-10 text-emerald-600" />
        };
      case 'domestic-violence':
        return {
          title: "Domestic Violence Intervention",
          subtitle: "Empowerment, education, and safe confidential intervention.",
          tagline: "Trauma-Informed Healing & Personal Empowerment",
          description: "A secure, non-judgmental container designed for safety, accountability, and trauma-informed healing. Our curriculum helps participants break generational cycles, develop emotional regulation, and find pathways forward.",
          buttonText: "Request Confidential Support",
          amenities: [
            "Confidential Cohort Rooms & Safe Group Spaces",
            "Individual Trauma Counseling & Safety Planning",
            "Court-Certified Batterer's Intervention & Victim Advocacy",
            "Emergency Housing & Referral Placement Support"
          ],
          benefits: [
            "Confidential intake, screening, and peer-led support cohorts",
            "Accredited curricula covering cycle of violence, power & control, and safe relationships",
            "Dedicated advocacy, resource referrals, and customized safety planning",
            "Supportive group counseling led by certified domestic violence counselors"
          ],
          icon: <HeartHandshake className="h-10 w-10 text-emerald-600 animate-pulse" />
        };
      case 'parenting':
        return {
          title: "Mandatory & Supportive Parenting Classes",
          subtitle: "Co-parenting, child development, and family stabilization.",
          tagline: "Certified by Court & Department of Children and Family Services (DCFS)",
          description: "Whether court-ordered or self-referred, our parenting class curriculum helps families construct constructive boundaries, improve communication, and support healthy early child development stages.",
          buttonText: "Register for Parenting Class",
          amenities: [
            "12-Week Structured Course Curriculum",
            "Parenting Chore & Household Structure Logs",
            "DCFS & Family Court Recognized Progress Verification",
            "Parent Peer Circles & Co-Parenting Workshops"
          ],
          benefits: [
            "Comprehensive curriculum covering trauma-informed positive parenting",
            "Official Certificate of Completion satisfying Social Services and court guidelines",
            "Practical skills in co-parenting, boundary-setting, and positive reinforcement",
            "Supportive group discussions with peer parents"
          ],
          icon: <Bookmark className="h-10 w-10 text-emerald-600" />
        };
      case 'employment':
        return {
          title: "Employment, OJT & Mentorship",
          subtitle: "On-the-Job Training, life skills, and executive mentorship.",
          tagline: "Partnered with Local Business Leaders & AJCC Workforce Centers",
          description: "Build career readiness, practice vocational skills, and connect with direct on-the-job training (OJT) opportunities. We match candidates with local business leaders for direct professional mentorship.",
          buttonText: "Join Employment & Mentorship",
          amenities: [
            "Direct Paid OJT Wage Reimbursement Placement Partnerships",
            "Professional Headshot & Resume Development Studio",
            "One-on-One Mentorship with Certified Business Coaches",
            "Transportation & Vocational Attire Assistance"
          ],
          benefits: [
            "Resume building, professional portrait shoots, and rigorous mock interviews",
            "Direct connections with local partner employers offering paid OJT placements",
            "1-on-1 executive mentorship from certified business coaches and leaders",
            "Vocational certifications, digital literacy classes, and soft skill seminars"
          ],
          icon: <Briefcase className="h-10 w-10 text-emerald-600" />
        };
      default:
        return {
          title: "General Intake & Essential Services",
          subtitle: "Holistic care management and central resource navigation.",
          tagline: "Your Central Front Door to Comprehensive Community Support",
          description: "If you need immediate assistance or are unsure which specific program fits your current situation, our centralized general intake is the perfect starting point. We coordinate across all sectors to guide your intake process.",
          buttonText: "Start Here – Request Services",
          amenities: [
            "Dedicated Personal Care Coordinator",
            "Multi-Program Coordinated Assessments",
            "Emergency Transportation Vouchers & Gas Cards",
            "Community Resource & Partner Referrals"
          ],
          benefits: [
            "One-on-one professional care coordination and resource assessment",
            "Unified referral pathway into housing, parenting, or diversionary programs",
            "Comprehensive Transportation Assistance (gas cards, vehicle maintenance, registration support)",
            "Direct connections to mental health resources and medical advocates"
          ],
          icon: <ArrowRight className="h-10 w-10 text-emerald-600" />
        };
    }
  };

  const data = getProgramData();

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-12">
      {/* Intro Hero Section with Warm Brown Telescope Figure Emblem */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 md:p-10 shadow-sm relative overflow-hidden">
        {/* Subtle decorative background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

        <div className="flex flex-col md:flex-row items-center md:items-start gap-6 relative z-10">
          {/* Official Heart & Hands Organization Logo */}
          <div className="shrink-0 relative">
            <img
              src="/apwth_heart_logo.png"
              alt={`${BRAND.name} Logo`}
              className="h-16 w-16 md:h-20 md:w-20 object-contain rounded-2xl p-1 bg-white border border-slate-200 shadow-sm"
            />
            <span className="absolute -top-1.5 -right-1.5 bg-white border border-slate-200 rounded px-1 text-[9px] font-bold text-slate-700 shadow-2xs">™</span>
          </div>

          <div className="space-y-2.5 flex-1 text-center md:text-left">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 font-mono">
              {BRAND.name} ({BRAND.acronym}) · 501(c)(3) · Est. {BRAND.foundedYear}
            </div>
            <CredentialTrustBar tone="light" compact className="justify-center md:justify-start" />

            <h1 className="text-2xl md:text-4xl font-extrabold font-sans text-slate-800 tracking-tight leading-tight">
              {data.title}
            </h1>

            <p className="text-base md:text-lg text-emerald-800 font-medium font-sans leading-relaxed">
              {data.subtitle}
            </p>

            <p className="text-xs md:text-sm text-slate-500 font-sans italic">
              "{data.tagline}" · {BRAND.taglines.secondChance}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Core Description & Amenities */}
        <div className="md:col-span-2 space-y-6">
          {/* About Curriculum / Facility */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Building2 className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-800 tracking-tight">
                Program Mission &amp; Overview
              </h2>
            </div>
            <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">
              {data.description}
            </p>
          </div>

          {/* Program Amenities & Facility Details */}
          {data.amenities && (
            <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Home className="h-5 w-5 text-emerald-600" />
                <h2 className="text-lg font-bold text-slate-800 tracking-tight">
                  Facility Amenities &amp; Environment
                </h2>
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data.amenities.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-emerald-600 font-bold text-sm shrink-0">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Key Services & Benefits */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Award className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-slate-800 tracking-tight">
                Comprehensive Supportive Services
              </h2>
            </div>
            <ul className="space-y-3">
              {data.benefits.map((benefit, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-slate-600 leading-relaxed">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Official Location, Campaign Hashtags, Key Codes & Contracts */}
          <AdminOperationsCard compact />
        </div>

        {/* Sidebar Dual Intake: Google Form + Appointment Booking + Trust Badges */}
        <div className="space-y-6">
          {/* Dual Action Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 text-white space-y-5 shadow-lg flex flex-col justify-between">
            <div className="space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 font-mono block">
                Official Intake &amp; Appointments
              </span>
              <h3 className="text-lg font-bold tracking-tight">
                Start Your Intake or Schedule a Visit
              </h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Choose the best option for your schedule: fill out our safe registration form or schedule a one-on-one consultation with our intake team.
              </p>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-slate-800">
              {/* Button 1: Google Form Intake */}
              <a
                href={googleFormUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md uppercase tracking-wider text-center"
              >
                <span>{data.buttonText}</span>
                <ExternalLink className="h-4 w-4" />
              </a>

              {/* Button 2: Appointment Booking Link */}
              <button
                type="button"
                onClick={() => setShowBookingModal(true)}
                className="w-full py-3.5 px-4 bg-slate-800 hover:bg-slate-700 text-emerald-300 hover:text-white border border-slate-700 hover:border-emerald-500 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm uppercase tracking-wider text-center"
              >
                <Calendar className="h-4 w-4 text-emerald-400" />
                <span>Schedule Intake Appointment</span>
              </button>

              <span className="block text-[10px] text-center text-slate-500 mt-2 font-mono">
                🔒 Encrypted Data Transfer • Confidential Routing
              </span>
            </div>
          </div>

          {/* Candid Platinum Transparency Seal */}
          <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-3 text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono block">
              Verified 501(c)(3) Transparency
            </span>
            <div className="flex justify-center py-1">
              <CandidSeal variant="badge" />
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Recognized with the <strong>Platinum Transparency Seal</strong> for organizational excellence, public reporting, and audited accountability.
            </p>
          </div>

          {/* Privacy & Copyright Notice */}
          <div className="bg-slate-50 border border-slate-200/90 rounded-3xl p-5 shadow-sm space-y-2 text-slate-500 text-[11px] leading-relaxed">
            <div className="flex items-center gap-1.5 font-bold text-slate-700">
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              <span>Strict Privacy &amp; Trademark Notice</span>
            </div>
            <p>
              All participant records, court evaluations, and housing inquiries are strictly protected under federal and California privacy statutes (NPI# {BRAND.identifiers.npi}). {BRAND.antiFraudNotice}
            </p>
            <div className="flex items-center gap-2 text-[10px] font-semibold text-emerald-700 pt-0.5">
              <a href="#privacy" className="hover:underline">Privacy Policy</a>
              <span aria-hidden="true">·</span>
              <a href="#terms" className="hover:underline">Terms &amp; Conditions</a>
            </div>
            <p className="pt-1 text-[10px] text-slate-400 font-mono">
              {BRAND.copyrightNotice}
            </p>
          </div>
        </div>
      </div>

      {/* Appointment Booking Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2 text-emerald-700">
                <Calendar className="h-5 w-5" />
                <h3 className="font-bold text-base text-slate-800">Schedule an Intake Consultation</h3>
              </div>
              <button
                type="button"
                onClick={() => { setShowBookingModal(false); setBookingSubmitted(false); }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {bookingSubmitted ? (
              <div className="text-center py-6 space-y-3">
                <div className="h-12 w-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h4 className="text-base font-bold text-slate-800">Appointment Request Received!</h4>
                <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                  Thank you, <strong>{bookingName}</strong>. Our intake specialist will contact you at <strong>{bookingPhone || bookingEmail}</strong> to confirm your slot for <strong>{bookingDate} at {bookingTime}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => { setShowBookingModal(false); setBookingSubmitted(false); }}
                  className="mt-4 px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookingSubmit} className="space-y-4">
                <p className="text-xs text-slate-500 leading-relaxed">
                  Schedule a private phone, Zoom, or on-site consultation regarding our <strong>{data.title}</strong> services.
                </p>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={bookingName}
                    onChange={(e) => setBookingName(e.target.value)}
                    placeholder="Enter full name"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={bookingPhone}
                      onChange={(e) => setBookingPhone(e.target.value)}
                      placeholder="(323) 000-0000"
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={bookingEmail}
                      onChange={(e) => setBookingEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Preferred Date
                    </label>
                    <input
                      type="date"
                      required
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Preferred Time
                    </label>
                    <select
                      value={bookingTime}
                      onChange={(e) => setBookingTime(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                    >
                      <option value="09:00 AM">09:00 AM</option>
                      <option value="10:00 AM">10:00 AM</option>
                      <option value="11:30 AM">11:30 AM</option>
                      <option value="01:00 PM">01:00 PM</option>
                      <option value="02:30 PM">02:30 PM</option>
                      <option value="04:00 PM">04:00 PM</option>
                      <option value="05:30 PM">05:30 PM (Evening)</option>
                    </select>
                  </div>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-[11px] text-emerald-900 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                  <span>Your request is dispatched directly to {BRAND.adminLabel} ({BRAND.acronym}).</span>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowBookingModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg shadow-md transition-all cursor-pointer"
                  >
                    Confirm Appointment Request
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
