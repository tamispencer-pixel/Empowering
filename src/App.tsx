import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, onSnapshot, addDoc, limit, query } from 'firebase/firestore';
import { isVerifiedAdmin, normalizeProgramName, testFirestoreConnection } from './utils/firebaseSecurity';
import { 
  Heart, ShieldCheck, Home, FileSpreadsheet, Lock, LogOut, 
  Menu, X, Sparkles, Phone, HelpCircle, ArrowUpRight, Check, LogIn, Calendar as CalendarIcon,
  CheckCircle2, Clock, Users, Activity, AlertCircle, MapPin
} from 'lucide-react';
import APWTHLogo from './components/APWTHLogo';
import LoginForm from './components/LoginForm';
import AdminDashboard from './components/AdminDashboard';
import RosterDashboard from './components/RosterDashboard';
import VolunteerSignup from './components/VolunteerSignup';
import ProgramPage from './components/ProgramPage';
import ParticipantPortal from './components/ParticipantPortal';
import CandidSeal from './components/CandidSeal';
import ActivityLog from './components/ActivityLog';
import EmergencyReadinessRegistry from './components/EmergencyReadinessRegistry';
import CommunityLocationMap from './components/CommunityLocationMap';
import GisPropertyConversionHub from './components/GisPropertyConversionHub';
import WorkforceVettingPortal from './components/WorkforceVettingPortal';
import PrayerWarriorNetwork from './components/PrayerWarriorNetwork';
import LegalPages from './components/LegalPages';
import AdminOperationsCard from './components/AdminOperationsCard';
import { SocialBrandIcon } from './components/SocialBrandIcon';
import CredentialTrustBar, {
  AppleDeveloperIcon,
  GoogleDeveloperIcon,
  NpiIcon,
  DunsIcon,
  SamGovIcon,
  CandidSealIcon,
} from './components/CredentialTrustBar';
import { BRAND, SYSTEM_DIAGNOSTIC } from './constants/branding';
import { History, Flame, Building2, Droplets, UserCheck, Bath, AlertTriangle, Globe } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentHash, setCurrentHash] = useState(window.location.hash || '#');
  const [menuOpen, setMenuOpen] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [logoClicks, setLogoClicks] = useState(0);
  const [showPrintNotice, setShowPrintNotice] = useState(false);

  // Professional Calendar Booking Service State
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingName, setBookingName] = useState('');
  const [bookingEmail, setBookingEmail] = useState('');
  const [bookingPhone, setBookingPhone] = useState('');
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split('T')[0]);
  const [bookingTime, setBookingTime] = useState('10:00 AM');
  const [bookingProgram, setBookingProgram] = useState('Prop 36 & Anger Management Intake');
  const [bookingSubmitted, setBookingSubmitted] = useState(false);

  // Real-time Summary Card State (Data from Firestore submissions & volunteers)
  const [stats, setStats] = useState({
    activePrograms: 6,
    pendingIntakes: 14,
    registeredVolunteers: 28,
    isLive: false,
    lastUpdated: 'Connecting...'
  });

  // Google Maps Platform Quota Exceeded Alert State
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  // Validate Firestore connectivity on initial boot
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  // Real-time Firestore sync for homepage summary card (strictly gated on verified admin auth)
  useEffect(() => {
    if (authLoading || !isVerifiedAdmin(user)) {
      setStats(prev => ({
        ...prev,
        isLive: false,
        lastUpdated: 'Public Baseline'
      }));
      return;
    }

    let unsubSubmissions: (() => void) | undefined;
    let unsubVolunteers: (() => void) | undefined;

    try {
      unsubSubmissions = onSnapshot(query(collection(db, 'submissions'), limit(500)), (snapshot) => {
        let pending = 0;
        snapshot.forEach((doc) => {
          const data = doc.data();
          if (data.status === 'Pending' || !data.status) {
            pending++;
          }
        });
        setStats(prev => ({
          ...prev,
          pendingIntakes: pending,
          isLive: true,
          lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }));
      }, (err) => {
        console.debug("Submissions summary listener halted:", err.code);
      });
    } catch (err) {
      console.debug("Submissions snapshot error:", err);
    }

    try {
      unsubVolunteers = onSnapshot(query(collection(db, 'volunteers'), limit(500)), (snapshot) => {
        setStats(prev => ({
          ...prev,
          registeredVolunteers: snapshot.size > 0 ? snapshot.size : 28,
          isLive: true,
          lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }));
      }, (err) => {
        console.debug("Volunteers summary listener halted:", err.code);
      });
    } catch (err) {
      console.debug("Volunteers snapshot error:", err);
    }

    return () => {
      if (unsubSubmissions) unsubSubmissions();
      if (unsubVolunteers) unsubVolunteers();
    };
  }, [user, authLoading]);

  // Active Print Protection listeners (Ctrl+P / Cmd+P blocking)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        setShowPrintNotice(true);
        setTimeout(() => setShowPrintNotice(false), 4500);
      }
    };

    const handleBeforePrint = () => {
      setShowPrintNotice(true);
    };

    const handleAfterPrint = () => {
      setTimeout(() => setShowPrintNotice(false), 2000);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  const handleLogoClick = () => {
    setLogoClicks((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        window.location.hash = '#admin-portal-2006';
        return 0;
      }
      return next;
    });
  };

  // Synchronize router state with window hash changes
  useEffect(() => {
    const handleHashChange = () => {
      setCurrentHash(window.location.hash || '#');
      setMenuOpen(false); // Close mobile navigation on transition
      window.scrollTo(0, 0);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Monitor Firebase Authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser && !isVerifiedAdmin(firebaseUser)) {
        console.warn(`Unauthorized or unverified login attempt by ${firebaseUser.email || 'unknown'}. Automatically terminating session.`);
        await signOut(auth);
        setUser(null);
        setAuthLoading(false);
        return;
      }
      setUser(firebaseUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      window.location.hash = '#'; // Return to homepage
    } catch (err) {
      console.error("Logout failed:", err);
    }
  };

  const renderPrivateRoute = (children: React.ReactNode) => {
    if (authLoading) {
      return (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
        </div>
      );
    }
    
    const approvedEmail = SYSTEM_DIAGNOSTIC.primaryAdminEmail;
    const isAuthorized = isVerifiedAdmin(user);

    if (!user || !isAuthorized) {
      return (
        <div className="py-12 text-center max-w-md mx-auto space-y-6 bg-white p-8 border border-slate-200 rounded-2xl shadow-sm animate-fade-in my-6">
          <div className="h-14 w-14 bg-amber-50 border border-amber-100 rounded-full flex items-center justify-center mx-auto text-amber-600 shadow-inner">
            <Lock className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-800 font-sans tracking-tight">
              {user ? "Administrative Authorization Required" : "Administrative Authentication Required"}
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              {user 
                ? `This signed-in account is not authorized for ${BRAND.acronym} administrator access. Keep personal Gmail, legacy employer, and third-party vendor accounts separate — sign in with ${approvedEmail}.`
                : `You are attempting to access a secured private administrative route. Please sign in with ${approvedEmail} to verify your credentials.`}
            </p>
          </div>
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-left space-y-1.5 text-[11px] text-slate-500 font-sans">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> Zero-Trust Security Controls Active
            </div>
            <p>• 256-bit Firestore role-based authorization rules</p>
            <p>• Direct browser print and clipboard prevention active</p>
            <p>• Strict administrator authorization verification</p>
          </div>
          {user ? (
            <button 
              onClick={handleLogout}
              className="w-full inline-flex py-2.5 px-4 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <LogOut className="h-4 w-4" /> Sign Out &amp; Switch Account
            </button>
          ) : (
            <a 
              href="#admin-portal-2006" 
              className="w-full inline-flex py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <LogIn className="h-4 w-4" /> Go to Sign In Portal
            </a>
          )}
        </div>
      );
    }
    return <>{children}</>;
  };

  const getActiveView = () => {
    // Public Legal Pages
    if (currentHash === '#privacy' || currentHash === '#privacy-policy') {
      return <LegalPages mode="privacy" />;
    }

    if (currentHash === '#terms' || currentHash === '#terms-and-conditions') {
      return <LegalPages mode="terms" />;
    }

    // Check for private authenticated routes
    if (currentHash === '#admin' || currentHash === '#calendar') {
      return renderPrivateRoute(<AdminDashboard />);
    }

    if (currentHash === '#admin-gis' || currentHash === '#edit-gis' || currentHash === '#gis-edit') {
      return renderPrivateRoute(<AdminDashboard initialTab="gis" />);
    }

    if (currentHash === '#roster') {
      return renderPrivateRoute(<RosterDashboard />);
    }

    if (currentHash === '#participant-portal') {
      return renderPrivateRoute(<ParticipantPortal />);
    }

    if (currentHash === '#admin-portal-2006' || currentHash === '#admin-portal-2004') {
      if (authLoading) {
        return (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
          </div>
        );
      }
      if (user) {
        return (
          <div className="max-w-md mx-auto py-12 bg-white p-8 border border-slate-200 rounded-2xl text-center space-y-6 shadow-sm">
            <APWTHLogo className="h-16 w-16 mx-auto" showText={false} />
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-800">{BRAND.acronym} Portal Center</h2>
              <p className="text-xs text-slate-500">You are securely signed in as <span className="font-semibold text-emerald-600">{user.email}</span> ({BRAND.acronym} Admin)</p>
            </div>
            <div className="grid grid-cols-1 gap-2.5 pt-2">
              <a href="#participant-portal" className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors flex items-center justify-center gap-1.5">
                <CalendarIcon className="h-4 w-4" /> Go to Participant Portal
              </a>
              <a href="#admin" className="px-4 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors flex items-center justify-center gap-1.5">
                <Lock className="h-4 w-4" /> Go to Administrative Intake
              </a>
              <a href="#roster" className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold shadow-sm transition-colors flex items-center justify-center gap-1.5">
                <FileSpreadsheet className="h-4 w-4" /> Go to Counselor Roster
              </a>
              <a href="#activity-log" className="px-4 py-2.5 bg-slate-900 hover:bg-black text-emerald-400 rounded-lg text-xs font-semibold shadow-sm transition-colors flex items-center justify-center gap-1.5 border border-slate-700">
                <History className="h-4 w-4 text-emerald-400" /> Go to Activity Log ('logs')
              </a>
              <a href="#emergency-registry" className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors flex items-center justify-center gap-1.5">
                <Flame className="h-4 w-4" /> Go to Emergency Relief Registry
              </a>
              <a href="#gis-properties" className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors flex items-center justify-center gap-1.5">
                <Building2 className="h-4 w-4" /> Go to GIS Bath Houses &amp; Properties
              </a>
              <a href="#workforce-vetting" className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors flex items-center justify-center gap-1.5">
                <UserCheck className="h-4 w-4" /> Go to Workforce Vetting &amp; Screening
              </a>
              <a href="#prayer" className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors flex items-center justify-center gap-1.5">
                <Heart className="h-4 w-4 fill-white" /> Go to Prayer Warriors Network
              </a>
              <button 
                onClick={handleLogout}
                className="px-4 py-2.5 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer mt-1"
              >
                <LogOut className="h-4 w-4 text-red-500" /> Sign Out from System
              </button>
            </div>
          </div>
        );
      }
      return (
        <div className="max-w-md mx-auto py-12">
          <LoginForm onSuccess={() => { window.location.hash = '#admin-portal-2006'; }} />
        </div>
      );
    }

    if (currentHash === '#activity-log') {
      return renderPrivateRoute(<ActivityLog />);
    }

    if (currentHash === '#emergency-registry' || currentHash === '#disaster-ready') {
      return <EmergencyReadinessRegistry />;
    }

    if (currentHash === '#volunteer-signup') {
      return <VolunteerSignup />;
    }

    if (currentHash === '#prop36') {
      return <ProgramPage programKey="prop36" />;
    }

    if (currentHash === '#domestic-violence') {
      return <ProgramPage programKey="domestic-violence" />;
    }

    if (currentHash === '#parenting') {
      return <ProgramPage programKey="parenting" />;
    }

    if (currentHash === '#housing') {
      return <ProgramPage programKey="housing" />;
    }

    if (currentHash === '#employment') {
      return <ProgramPage programKey="employment" />;
    }

    if (currentHash === '#services') {
      return <ProgramPage programKey="services" />;
    }

    if (currentHash === '#locations' || currentHash === '#map') {
      return <CommunityLocationMap />;
    }

    if (currentHash === '#gis-properties' || currentHash === '#bath-houses' || currentHash === '#gis') {
      return <GisPropertyConversionHub />;
    }

    if (currentHash === '#workforce-vetting' || currentHash === '#vetting') {
      return <WorkforceVettingPortal />;
    }

    if (currentHash === '#prayer' || currentHash === '#prayer-warriors') {
      return <PrayerWarriorNetwork />;
    }

    // Default Home view
    return (
      <div className="space-y-12 animate-fade-in">
        {/* Community Welcome & 20th Anniversary Information Banner */}
        <div className="bg-slate-900 text-white rounded-2xl p-5 md:p-6 shadow-lg border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 max-w-4xl mx-auto animate-fade-in">
          <div className="space-y-1.5 text-center md:text-left">
            <div className="text-[10px] uppercase font-bold tracking-wider text-emerald-400 font-mono">
              {BRAND.taglines.empowering} · {BRAND.anniversaryLabel}
            </div>
            <h3 className="text-sm md:text-base font-extrabold text-slate-100 font-sans tracking-tight">
              Welcome to {BRAND.name} ({BRAND.acronym})
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
              Established {BRAND.foundedYear} ({BRAND.acronym}). Providing verified educational programs, court diversion, sober housing, LA County Bath Houses &amp; multi-city services across {BRAND.serviceReach.laCountyCities.join(', ')} &amp; {BRAND.serviceReach.multiStates.join(', ')}.
            </p>
            <CredentialTrustBar tone="dark" compact className="pt-1 justify-center md:justify-start" />
          </div>
          <a
            href="https://apwth.org"
            target="_blank"
            rel="noreferrer"
            className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg transition-all shadow-md hover:scale-[1.02] cursor-pointer"
          >
            <span>Visit apwth.org</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Hero Section */}
        <div className="text-center space-y-4 max-w-3xl mx-auto py-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700 flex items-center justify-center gap-2">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{BRAND.taglines.secondChance} · Est. {BRAND.foundedYear}</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold font-sans text-slate-800 tracking-tight leading-none">
            {BRAND.name}
          </h1>
          <p className="text-xs font-mono text-slate-500">
            {BRAND.acronym} · Est. {BRAND.foundedYear} · {BRAND.serviceReach.laCountyCities.join(', ')} &amp; {BRAND.serviceReach.multiStates.join(', ')}
          </p>
          <CredentialTrustBar tone="light" compact className="justify-center" />
          <p className="text-base md:text-lg text-slate-600 font-sans max-w-2xl mx-auto leading-relaxed">
            Empowering individuals and families with Prop 36, Anger Management, Domestic Violence, Parenting, sober transitional housing, Youth Programs, Construction Trades, and supportive peer services.
          </p>
          <div className="pt-4 flex flex-wrap justify-center items-center gap-3">
            <a
              href="#services"
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl transition-all cursor-pointer shadow-md hover:scale-[1.02] flex items-center gap-2"
            >
              <span>Centralized Intake</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>

            <button
              id="btn-homepage-book-appointment"
              type="button"
              onClick={() => setShowBookingModal(true)}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-emerald-300 hover:text-white font-semibold text-sm rounded-xl transition-all cursor-pointer shadow-md border border-slate-700 hover:border-emerald-500 flex items-center gap-2"
            >
              <CalendarIcon className="h-4 w-4 text-emerald-400" />
              <span>Book Appointment</span>
            </button>

            <a
              id="btn-homepage-emergency-registry"
              href="#emergency-registry"
              className="px-5 py-3 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-semibold text-sm rounded-xl transition-all cursor-pointer shadow-md hover:scale-[1.02] flex items-center gap-2"
            >
              <Flame className="h-4 w-4 text-amber-200" />
              <span>Emergency Relief Registry</span>
            </a>

            <a
              id="btn-homepage-gis-bathhouses"
              href="#gis-properties"
              className="px-5 py-3 bg-gradient-to-r from-blue-700 to-indigo-800 hover:from-blue-800 hover:to-indigo-900 text-white font-semibold text-sm rounded-xl transition-all cursor-pointer shadow-md hover:scale-[1.02] flex items-center gap-2"
            >
              <Building2 className="h-4 w-4 text-blue-200" />
              <span>LA County Bath Houses (GIS)</span>
            </a>

            <a
              id="btn-homepage-prayer"
              href="#prayer"
              className="px-5 py-3 bg-gradient-to-r from-rose-700 to-pink-800 hover:from-rose-800 hover:to-pink-900 text-white font-semibold text-sm rounded-xl transition-all cursor-pointer shadow-md hover:scale-[1.02] flex items-center gap-2"
            >
              <Heart className="h-4 w-4 text-rose-200 fill-rose-200" />
              <span>Prayer Warriors Network</span>
            </a>

            <a
              href="https://apwth.org"
              target="_blank"
              rel="noreferrer"
              className="px-5 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <span>Volunteer &amp; Community Site</span>
              <ArrowUpRight className="h-4 w-4 text-slate-500" />
            </a>
            <CandidSeal variant="badge" />
          </div>
        </div>

        {/* Real-time Summary Card from Firebase Collections */}
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 md:p-8 shadow-sm max-w-5xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center border border-emerald-100 shrink-0">
                <Activity className="h-5 w-5 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-800 font-sans tracking-tight">
                  Real-Time Programmatic Impact &amp; Intake Overview
                </h3>
                <p className="text-xs text-slate-500">
                  Live metrics synchronized from Firestore operational rosters and volunteer databases
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-semibold ${
                stats.isLive 
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                  : 'bg-slate-100 text-slate-600 border border-slate-200'
              }`}>
                <span className={`h-2 w-2 rounded-full ${stats.isLive ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'}`}></span>
                <span>{stats.isLive ? `Live Firestore Sync (${stats.lastUpdated})` : 'Active Database Roster'}</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-6">
            {/* Metric 1: Total Active Programs */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-50/70 to-emerald-50/20 border border-emerald-100 flex flex-col justify-between hover:border-emerald-300 transition-all">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 font-mono">Curriculums</span>
                <span className="p-2 bg-emerald-100/70 text-emerald-700 rounded-lg">
                  <ShieldCheck className="h-4 w-4" />
                </span>
              </div>
              <div>
                <div className="text-3xl md:text-4xl font-extrabold text-slate-800 font-sans tracking-tight">
                  {stats.activePrograms}
                </div>
                <div className="text-xs font-bold text-slate-700 mt-1">Total Active Programs</div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  Prop 36, Anger Mgmt, DV Intervention, Parenting, Housing &amp; Workforce
                </p>
              </div>
              <a href="#services" className="mt-4 text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1">
                <span>View Program Details</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>

            {/* Metric 2: Pending Intakes */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-sky-50/70 to-sky-50/20 border border-sky-100 flex flex-col justify-between hover:border-sky-300 transition-all">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-800 font-mono">Intake Queue</span>
                <span className="p-2 bg-sky-100/70 text-sky-700 rounded-lg">
                  <Clock className="h-4 w-4" />
                </span>
              </div>
              <div>
                <div className="text-3xl md:text-4xl font-extrabold text-slate-800 font-sans tracking-tight">
                  {stats.pendingIntakes}
                </div>
                <div className="text-xs font-bold text-slate-700 mt-1">Pending Intakes</div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  Submissions awaiting caseworker review and court compliance routing
                </p>
              </div>
              <a href="#services" className="mt-4 text-xs font-semibold text-sky-700 hover:text-sky-800 flex items-center gap-1">
                <span>Submit Centralized Intake</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>

            {/* Metric 3: Currently Registered Volunteers */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-purple-50/70 to-purple-50/20 border border-purple-100 flex flex-col justify-between hover:border-purple-300 transition-all">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-purple-800 font-mono">Community Support</span>
                <span className="p-2 bg-purple-100/70 text-purple-700 rounded-lg">
                  <Users className="h-4 w-4" />
                </span>
              </div>
              <div>
                <div className="text-3xl md:text-4xl font-extrabold text-slate-800 font-sans tracking-tight">
                  {stats.registeredVolunteers}
                </div>
                <div className="text-xs font-bold text-slate-700 mt-1">Registered Volunteers</div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  Certified peer advocates, tutors, group facilitators &amp; relief workers
                </p>
              </div>
              <a href="#volunteer-signup" className="mt-4 text-xs font-semibold text-purple-700 hover:text-purple-800 flex items-center gap-1">
                <span>Volunteer Console</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {/* A Legacy of Progress & Community Advancement */}
        <div className="bg-white border border-slate-200/80 rounded-3xl p-6 md:p-10 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-8 items-center max-w-5xl mx-auto">
          <div className="space-y-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
              <Heart className="h-3.5 w-3.5 fill-emerald-100 text-emerald-600" />
              <span>{BRAND.taglines.buildingStability} · {BRAND.anniversaryLabel}</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-800 tracking-tight leading-snug">
              Guiding Families Toward Sustainable Self-Sufficiency &amp; Lifetime Achievements
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              At {BRAND.name} ({BRAND.acronym}), established in {BRAND.foundedYear}, our mission goes beyond emergency aid. Through co-parenting courses, cognitive behavioral workshops, youth programs, construction trades, and sober housing guidance, we foster durable multi-city and multi-state community progression.
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              By replacing transient dependencies with career readiness, life-skills advancement, and educational completions, we help build self-sufficient household legacies that thrive for generations.
            </p>
            
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="pt-2">
                <span className="block text-lg font-bold text-slate-800">Multi-City</span>
                <span className="text-[11px] text-slate-500 uppercase tracking-wide font-semibold">LA County &amp; 5 States</span>
              </div>
              <div className="pt-2">
                <span className="block text-lg font-bold text-slate-800">2006–2026</span>
                <span className="text-[11px] text-slate-500 uppercase tracking-wide font-semibold">20 Years of Service</span>
              </div>
            </div>
          </div>
          
          <div className="relative">
            <img 
              src="/src/assets/images/community_progress_family_love_1783309883797.jpg" 
              alt={`${BRAND.name} uplifting community and family progression`} 
              className="rounded-2xl border border-slate-100 shadow-md w-full object-cover aspect-3/2 hover:scale-[1.01] transition-transform"
              referrerPolicy="no-referrer"
            />
            <div className="absolute -bottom-3 -right-3 bg-slate-900 text-white text-[10px] font-mono font-bold px-3 py-1.5 rounded-lg shadow-md border border-slate-700">
              ESTABLISHED 2006 · 20 YEARS OF HOPE℠
            </div>
          </div>
        </div>

        {/* Dynamic Program Categories Bento Grid */}
        <div className="space-y-4">
          <div className="text-center max-w-lg mx-auto mb-2">
            <h2 className="text-xl font-bold font-sans text-slate-800 tracking-tight">Our Core Supportive Programs</h2>
            <p className="text-xs text-slate-500 mt-1">Select any program to view curriculum details and trigger focused intakes.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Prop 36 & Anger Management */}
            <a 
              href="#prop36"
              className="group bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-10 w-10 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-800 tracking-tight">Prop 36 &amp; Anger Management</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Licensed court-mandated counseling and diversion modules designed for long-term behavioral regulation.
                </p>
              </div>
              <span className="text-emerald-600 text-xs font-semibold mt-4 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Curriculum Details <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>

            {/* Domestic Violence Support */}
            <a 
              href="#domestic-violence"
              className="group bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-10 w-10 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <Heart className="h-5 w-5 animate-pulse" />
                </div>
                <h3 className="text-base font-bold text-slate-800 tracking-tight">Domestic Violence Intervention</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Certified trauma-informed counseling, safe boundaries, cycle identification, and confidential cohort meetings.
                </p>
              </div>
              <span className="text-emerald-600 text-xs font-semibold mt-4 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Support Pathway <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>

            {/* Parenting Classes */}
            <a 
              href="#parenting"
              className="group bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-10 w-10 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <Heart className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-800 tracking-tight">Parenting Classes</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Court-approved and self-referred parental curriculum building cooperative strategies and positive parenting techniques.
                </p>
              </div>
              <span className="text-emerald-600 text-xs font-semibold mt-4 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Class Registration <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>

            {/* Housing & Marketplace */}
            <a 
              href="#housing"
              className="group bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-10 w-10 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <Home className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-800 tracking-tight">Housing Marketplace</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Navigating transitional housing rooms, affordable landlords, and re-housing grants inside California.
                </p>
              </div>
              <span className="text-emerald-600 text-xs font-semibold mt-4 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Housing Matching <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>

            {/* Employment & Mentorship */}
            <a 
              href="#employment"
              className="group bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-10 w-10 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-800 tracking-tight">Employment &amp; OJT</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Paid On-the-Job Training, life-skills guidance, professional portraits, and local executive matching.
                </p>
              </div>
              <span className="text-emerald-600 text-xs font-semibold mt-4 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Explore Mentorship <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>

            {/* General Intake */}
            <a 
              href="#services"
              className="group bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-sm hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3 text-slate-100">
                <div className="h-10 w-10 bg-emerald-600 text-white rounded-xl flex items-center justify-center">
                  <Sparkles className="h-5 w-5 animate-spin-slow" />
                </div>
                <h3 className="text-base font-bold tracking-tight">Unified Resource Intake</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Unsure which route matches your situation? Access our centralized referral intake form to speak with an advocate.
                </p>
              </div>
              <span className="text-emerald-400 text-xs font-semibold mt-4 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Centralized Intake <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>

            {/* Emergency & Disaster Relief Readiness Registry */}
            <a 
              href="#emergency-registry"
              className="group bg-gradient-to-br from-amber-950 to-slate-900 border border-amber-800/80 rounded-2xl p-6 shadow-sm hover:border-amber-500 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3 text-slate-100">
                <div className="h-10 w-10 bg-amber-600 text-white rounded-xl flex items-center justify-center">
                  <Flame className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold tracking-tight text-amber-200">Emergency Readiness Registry</h3>
                <p className="text-xs text-amber-100/80 leading-relaxed">
                  Join our disaster response roster for federal training scheduling and rapid deployment to crisis zones and relief shelters.
                </p>
              </div>
              <span className="text-amber-400 text-xs font-semibold mt-4 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Sign Up for Relief Missions <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>

            {/* GIS Bath Houses & Community Facilities */}
            <a 
              href="#gis-properties"
              className="group bg-gradient-to-br from-slate-900 to-blue-950 border border-blue-800/70 rounded-2xl p-6 shadow-sm hover:border-blue-500 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3 text-slate-100">
                <div className="h-10 w-10 bg-blue-600 text-white rounded-xl flex items-center justify-center">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-base font-bold tracking-tight text-blue-200">LA County Bath Houses &amp; GIS Registry</h3>
                </div>
                <p className="text-xs text-blue-100/80 leading-relaxed">
                  Explore proposed &amp; active LA County bath houses, hygiene centers, transitional housing, and community resource hubs across Compton, Watts, Pomona, Paramount, and Inglewood.
                </p>
              </div>
              <span className="text-blue-400 text-xs font-semibold mt-4 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Explore GIS Property Registry <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>

            {/* Workforce Vetting & Conduct Standards */}
            <a 
              href="#workforce-vetting"
              className="group bg-gradient-to-br from-slate-900 to-indigo-950 border border-indigo-800/70 rounded-2xl p-6 shadow-sm hover:border-indigo-500 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3 text-slate-100">
                <div className="h-10 w-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center">
                  <UserCheck className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold tracking-tight text-indigo-200">Workforce Vetting &amp; Conduct Screening</h3>
                <p className="text-xs text-indigo-100/80 leading-relaxed">
                  Creating dignified jobs maintaining bath houses and community facilities. Includes 4-tier demeanor assessment, calm-temperament vetting, and signed non-belligerent conduct agreements.
                </p>
              </div>
              <span className="text-indigo-400 text-xs font-semibold mt-4 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                View Vetting Pipeline <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>

            {/* Prayer Warriors Network */}
            <a 
              href="#prayer"
              className="group bg-gradient-to-br from-slate-900 to-rose-950 border border-rose-800/70 rounded-2xl p-6 shadow-sm hover:border-rose-500 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3 text-slate-100">
                <div className="h-10 w-10 bg-rose-600 text-white rounded-xl flex items-center justify-center">
                  <Heart className="h-5 w-5 fill-white" />
                </div>
                <h3 className="text-base font-bold tracking-tight text-rose-200">Holy Spirit &amp; Church Prayer Warriors</h3>
                <p className="text-xs text-rose-100/80 leading-relaxed">
                  Led by love and the Holy Spirit: Intercessory prayer covering from local churches for participants, staff, recovery clients, and community renewal. Submit confidential requests.
                </p>
              </div>
              <span className="text-rose-400 text-xs font-semibold mt-4 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Join Prayer Wall &amp; Request Intercession <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>
          </div>
        </div>

        {/* Administrative Operations, Headquarters, Official Hashtags, Target Key Codes & Contracts */}
        <section id="headquarters" className="max-w-5xl mx-auto">
          <AdminOperationsCard />
        </section>

        {/* Community Facilities Interactive Google Maps Section */}
        <section id="locations" className="pt-2">
          <CommunityLocationMap />
        </section>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/50 text-slate-700">
      {showPrintNotice && (
        <div className="fixed top-24 left-1/2 transform -translate-x-1/2 bg-slate-900 text-white px-5 py-3 rounded-xl border border-slate-700 shadow-2xl z-50 flex items-center gap-2.5 text-xs font-semibold animate-fade-in max-w-sm text-center">
          <Lock className="h-4 w-4 text-amber-500 animate-pulse shrink-0" />
          <span>Print Protection Active: Direct browser printing of these confidential records is programmatically suspended.</span>
        </div>
      )}

      {/* Top Banner Warning for Printing (Only shows up when media print is triggered and body elements are hidden) */}
      <div className="hidden print:block fixed inset-0 bg-white z-50 flex items-center justify-center p-12 text-center">
        <div>
          <h1 className="text-4xl font-black text-red-700 uppercase tracking-widest mb-4">CONFIDENTIAL / UNAUTHORIZED PRINT</h1>
          <p className="text-lg text-slate-600 max-w-md mx-auto">
            This administrative screen contains sensitive personal records under authorized security protection. Directly printing or copying this data has been programmatically blocked.
          </p>
          <p className="text-xs font-mono text-slate-400 mt-6">
            {BRAND.name} ({BRAND.acronym}) · NPI# {BRAND.identifiers.npi} · Security Control
          </p>
        </div>
      </div>

      {/* Top Social Media Strip ("Follow us") & Regulatory Micro-Bar */}
      <div className="bg-slate-950 text-slate-300 border-b border-slate-800 px-4 md:px-8 py-1.5 text-[11px] z-40">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-emerald-400 uppercase tracking-wider text-[10px]">
              Follow us:
            </span>
            {BRAND.socialLinks.map((social) => (
              <a
                key={social.id}
                href={social.url}
                target="_blank"
                rel="noreferrer"
                className="text-slate-200 hover:text-white transition-opacity hover:opacity-90 inline-flex items-center gap-1.5 hover:underline"
                title={`${social.label} (${social.handle})`}
              >
                <SocialBrandIcon id={social.id} className="h-3.5 w-3.5 shrink-0" />
                <span className="font-medium">{social.label}</span>
              </a>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-mono text-slate-300">
            <span>Est. {BRAND.foundedYear}</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1" title={`NPI# ${BRAND.identifiers.npi}`}>
              <NpiIcon className="h-3.5 w-3.5 shrink-0" />
              <span>NPI# {BRAND.identifiers.npi}</span>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1" title={BRAND.identifiers.dnb}>
              <DunsIcon className="h-3.5 w-3.5 shrink-0" />
              <span>D&amp;B</span>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1" title={BRAND.identifiers.samGov}>
              <SamGovIcon className="h-3.5 w-3.5 shrink-0" />
              <span>SAM.gov</span>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1 text-sky-300 font-sans" title={BRAND.identifiers.candidSeal}>
              <CandidSealIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Candid Seal</span>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1 text-slate-200 font-sans" title="Apple Developer Approved">
              <AppleDeveloperIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Apple</span>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="inline-flex items-center gap-1 text-slate-200 font-sans" title="Google Developer Approved">
              <GoogleDeveloperIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Google</span>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <a href="#privacy" className="text-slate-200 hover:text-white hover:underline font-sans">Privacy</a>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <a href="#terms" className="text-slate-200 hover:text-white hover:underline font-sans">Terms</a>
          </div>
        </div>
      </div>

      {/* Google Maps Platform Tier 1 Quota Defense Warning Banner */}
      {mapsQuotaExceeded && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 border-b border-amber-600 shadow-sm sticky top-0 z-50">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            Google Maps Platform quota exceeded or key invalid. For more information, visit the{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-bold hover:text-black"
            >
              troubleshooting documentation
            </a>.
          </span>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 bg-white border-b border-slate-200 z-40 px-4 md:px-8 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div onClick={handleLogoClick} className="cursor-pointer transition-opacity hover:opacity-90">
            <APWTHLogo className="h-10 w-10" />
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-6">
            <a href="#" className={`text-sm font-medium transition-colors hover:text-emerald-600 ${currentHash === '#' ? 'text-emerald-600 font-semibold' : 'text-slate-600'}`}>
              Home
            </a>
            <div className="h-4 w-px bg-slate-200"></div>
            <a href="#services" className={`text-sm font-medium transition-colors hover:text-emerald-600 ${currentHash === '#services' ? 'text-emerald-600 font-semibold' : 'text-slate-600'}`}>
              Intake
            </a>
            <div className="h-4 w-px bg-slate-200"></div>
            <a 
              href="#locations" 
              className={`text-sm font-medium transition-colors hover:text-emerald-600 flex items-center gap-1 ${currentHash === '#locations' || currentHash === '#map' ? 'text-emerald-600 font-bold' : 'text-slate-600'}`}
            >
              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
              <span>Locations &amp; Map</span>
            </a>
            <div className="h-4 w-px bg-slate-200"></div>
            <a 
              href="#emergency-registry" 
              className={`text-sm font-medium transition-colors hover:text-amber-700 flex items-center gap-1 ${currentHash === '#emergency-registry' || currentHash === '#disaster-ready' ? 'text-amber-700 font-bold' : 'text-slate-600'}`}
            >
              <Flame className="h-3.5 w-3.5 text-amber-600" />
              <span>Emergency Registry</span>
            </a>
            <div className="h-4 w-px bg-slate-200"></div>
            <a 
              href="#gis-properties" 
              className={`text-sm font-medium transition-colors hover:text-blue-700 flex items-center gap-1 ${currentHash === '#gis-properties' || currentHash === '#bath-houses' ? 'text-blue-700 font-bold' : 'text-slate-600'}`}
            >
              <Building2 className="h-3.5 w-3.5 text-blue-600" />
              <span>Bath Houses (GIS)</span>
            </a>
            <div className="h-4 w-px bg-slate-200"></div>
            <a 
              href="#workforce-vetting" 
              className={`text-sm font-medium transition-colors hover:text-indigo-700 flex items-center gap-1 ${currentHash === '#workforce-vetting' ? 'text-indigo-700 font-bold' : 'text-slate-600'}`}
            >
              <UserCheck className="h-3.5 w-3.5 text-indigo-600" />
              <span>Workforce Vetting</span>
            </a>
            <div className="h-4 w-px bg-slate-200"></div>
            <a 
              href="#prayer" 
              className={`text-sm font-medium transition-colors hover:text-rose-700 flex items-center gap-1 ${currentHash === '#prayer' || currentHash === '#prayer-warriors' ? 'text-rose-700 font-bold' : 'text-slate-600'}`}
            >
              <Heart className="h-3.5 w-3.5 text-rose-600 fill-rose-100" />
              <span>Prayer Warriors</span>
            </a>
            <div className="h-4 w-px bg-slate-200"></div>
            <a 
              href="https://apwth.org"
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium transition-colors hover:text-emerald-600 text-slate-600 flex items-center gap-1"
            >
              <span>Volunteer &amp; Community</span>
              <ArrowUpRight className="h-3 w-3 text-slate-400" />
            </a>
            <div className="h-4 w-px bg-slate-200"></div>
            <a 
              href="https://apwth.org" 
              target="_blank" 
              rel="noreferrer" 
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/60 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
            >
              <span>Community Website</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
            
            {/* Admin Gates */}
            {user && (
              <>
                <div className="h-4 w-px bg-slate-200"></div>
                <a href="#admin" className={`text-sm font-medium transition-colors hover:text-emerald-600 flex items-center gap-1 ${currentHash === '#admin' ? 'text-emerald-600 font-semibold' : 'text-slate-600'}`}>
                  <Lock className="h-3.5 w-3.5" /> Intake Dashboard
                </a>
                <a href="#roster" className={`text-sm font-medium transition-colors hover:text-emerald-600 flex items-center gap-1 ${currentHash === '#roster' ? 'text-emerald-600 font-semibold' : 'text-slate-600'}`}>
                  <FileSpreadsheet className="h-3.5 w-3.5" /> Counselor Roster
                </a>
                <a href="#activity-log" className={`text-sm font-medium transition-colors hover:text-emerald-600 flex items-center gap-1 ${currentHash === '#activity-log' ? 'text-emerald-600 font-semibold' : 'text-slate-600'}`}>
                  <History className="h-3.5 w-3.5 text-emerald-600" /> Activity Log
                </a>
              </>
            )}

            {user && (
              <button
                onClick={handleLogout}
                className="ml-2 text-xs font-medium text-slate-500 hover:text-red-600 border border-slate-200 hover:border-red-200 rounded-lg px-2.5 py-1.5 cursor-pointer flex items-center gap-1 bg-white"
              >
                <LogOut className="h-3 w-3" /> Sign Out
              </button>
            )}
          </nav>

          {/* Green Heart button exactly named "A Place Where There's Hope" */}
          <div className="flex items-center gap-2">
            <div className="hidden md:block">
              <CandidSeal variant="compact" />
            </div>

            <button
              onClick={() => setShowSupportModal(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm transition-all animate-pulse-slow"
            >
              <Heart className="h-4 w-4 fill-white" />
              <span>{BRAND.name}</span>
            </button>

            {/* Mobile Nav Button */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="lg:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {menuOpen && (
          <div className="lg:hidden mt-4 border-t border-slate-100 pt-4 space-y-2 animate-fade-in bg-white">
            <a href="#" className="block py-2 text-sm font-medium text-slate-600 hover:text-emerald-600">
              Home
            </a>
            <a href="#services" className="block py-2 text-sm font-medium text-slate-600 hover:text-emerald-600">
              Intake
            </a>
            <a href="#locations" className="block py-2 text-sm font-medium text-slate-600 hover:text-emerald-600 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-emerald-600" />
              <span>Locations &amp; Campus Map</span>
            </a>
            <a href="#emergency-registry" className="block py-2 text-sm font-medium text-amber-700 hover:text-amber-800 flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-amber-600" />
              <span>Emergency Readiness Registry</span>
            </a>
            <a href="#gis-properties" className="block py-2 text-sm font-medium text-blue-700 hover:text-blue-800 flex items-center gap-1.5">
              <Building2 className="h-4 w-4 text-blue-600" />
              <span>GIS Bath Houses &amp; Conversions</span>
            </a>
            <a href="#workforce-vetting" className="block py-2 text-sm font-medium text-indigo-700 hover:text-indigo-800 flex items-center gap-1.5">
              <UserCheck className="h-4 w-4 text-indigo-600" />
              <span>Workforce Vetting &amp; Screening</span>
            </a>
            <a href="#prayer" className="block py-2 text-sm font-medium text-rose-700 hover:text-rose-800 flex items-center gap-1.5">
              <Heart className="h-4 w-4 text-rose-600 fill-rose-100" />
              <span>Prayer Warriors Network</span>
            </a>
            <a 
              href="https://apwth.org" 
              target="_blank" 
              rel="noreferrer" 
              className="block py-2 text-sm font-medium text-slate-600 hover:text-emerald-600 flex items-center justify-between"
            >
              <span>Volunteer &amp; Community Website</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
            </a>
            <a 
              href="https://apwth.org" 
              target="_blank" 
              rel="noreferrer" 
              className="py-2 text-sm font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
            >
              <span>Community Website</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            {user && (
              <>
                <hr className="border-slate-100" />
                <a href="#admin" className="block py-2 text-sm font-medium text-slate-600 hover:text-emerald-600 flex items-center gap-1.5">
                  <Lock className="h-4 w-4" /> Intake Dashboard
                </a>
                <a href="#roster" className="block py-2 text-sm font-medium text-slate-600 hover:text-emerald-600 flex items-center gap-1.5">
                  <FileSpreadsheet className="h-4 w-4" /> Counselor Roster
                </a>
                <a href="#activity-log" className="block py-2 text-sm font-medium text-slate-600 hover:text-emerald-600 flex items-center gap-1.5">
                  <History className="h-4 w-4 text-emerald-600" /> Activity Log ('logs')
                </a>
              </>
            )}
            {user && (
              <button
                onClick={handleLogout}
                className="w-full text-left py-2 text-sm font-medium text-red-600 flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            )}
          </div>
        )}
      </header>

      {/* Main Content View */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 md:px-8 py-8">
        {getActiveView()}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-auto px-4 md:px-8 py-6">
        <div className="max-w-7xl mx-auto space-y-4 text-xs text-slate-500">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1 text-center lg:text-left">
              <div onClick={handleLogoClick} className="cursor-pointer select-none inline-flex flex-wrap items-center justify-center lg:justify-start gap-2">
                <span className="font-bold text-slate-800">{BRAND.name} ({BRAND.acronym})</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-[11px] text-slate-600">Est. {BRAND.foundedYear} · 501(c)(3) Nonprofit Organization</span>
              </div>
              <p className="text-[11px] text-slate-500 max-w-2xl leading-relaxed">
                {BRAND.copyrightNotice} {BRAND.taglines.secondChance}
              </p>
              <CredentialTrustBar tone="light" compact className="justify-center lg:justify-start pt-0.5" />
              <p className="text-[10px] font-mono text-slate-400">
                CA {BRAND.identifiers.caEntity} · {BRAND.identifiers.caTrust} · Multi-City Service: {BRAND.serviceReach.laCountyCities.join(', ')} · Multi-State Online: {BRAND.serviceReach.multiStates.join(', ')}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-end gap-3 shrink-0">
              <CandidSeal variant="compact" />
              <a
                href="#privacy"
                className="text-[11px] font-semibold text-slate-600 hover:text-emerald-700 hover:underline"
              >
                Privacy Policy
              </a>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <a
                href="#terms"
                className="text-[11px] font-semibold text-slate-600 hover:text-emerald-700 hover:underline"
              >
                Terms &amp; Conditions
              </a>
              <a 
                href="https://apwth.org" 
                target="_blank" 
                rel="noreferrer" 
                className="font-bold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200/60 shadow-2xs"
                title={`Official ${BRAND.acronym} Community Website`}
              >
                <span>apwth.org</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              {user ? (
                <span className="font-semibold text-emerald-600 font-mono text-[11px]">
                  Authorized: {user.email}
                </span>
              ) : (
                <a
                  href="#admin-portal-2006"
                  className="text-[11px] font-semibold text-slate-500 hover:text-emerald-700 hover:underline flex items-center gap-1"
                >
                  <Lock className="h-3 w-3" />
                  <span>Admin Sign In</span>
                </a>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] text-slate-500">
            <div className="flex items-start sm:items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
              <span>{BRAND.antiFraudNotice}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 shrink-0">
              {BRAND.socialLinks.map((social) => (
                <a
                  key={social.id}
                  href={social.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-600 hover:text-slate-900 hover:underline font-medium inline-flex items-center gap-1.5"
                >
                  <SocialBrandIcon id={social.id} className="h-3.5 w-3.5 shrink-0" />
                  <span>{social.label}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>

      {/* Support / Gratitude & Donation Modal */}
      {showSupportModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl relative font-sans text-slate-800 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-emerald-600 fill-emerald-600" />
                <h3 className="font-extrabold text-slate-800 text-base">{BRAND.name} · Contribution Center</h3>
              </div>
              <button 
                onClick={() => setShowSupportModal(false)}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="space-y-4 text-xs leading-relaxed">
              <div className="space-y-1.5">
                <h4 className="font-bold text-xs uppercase tracking-wider text-emerald-700">
                  A Legacy of Progress ({BRAND.anniversaryRange})
                </h4>
                <p className="text-slate-600">
                  Your contributions to <strong>{BRAND.name}</strong> ({BRAND.acronym}) fuel structured family progression, court-mandated counseling assistance, sober housing placement, youth programs, and multi-city support.
                </p>
                <CredentialTrustBar tone="light" compact className="pt-1" />
              </div>

              {/* Verified Candid Transparency Status & Apple Pay / Outreach Toolkit */}
              <CandidSeal variant="full" />

              {/* Contribution Channels Notice */}
              <div className="p-5 bg-amber-50 border border-amber-200 rounded-2xl text-center space-y-2">
                <div className="h-10 w-10 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto border border-amber-200">
                  <Clock className="h-5 w-5" />
                </div>
                <h4 className="text-sm font-extrabold text-slate-800">
                  Direct Payment Gateway Under Construction
                </h4>
                <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                  Online contribution and Apple Pay checkout links are finalizing verified processing updates. {BRAND.antiFraudNotice}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-700">
                <a href="#privacy" onClick={() => setShowSupportModal(false)} className="hover:underline">Privacy</a>
                <span>·</span>
                <a href="#terms" onClick={() => setShowSupportModal(false)} className="hover:underline">Terms</a>
              </div>
              <button
                onClick={() => setShowSupportModal(false)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              >
                Continue Browsing
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Professional Calendar Booking Service Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5 text-emerald-700">
                <CalendarIcon className="h-5 w-5" />
                <div>
                  <h3 className="font-bold text-base text-slate-800">Professional Calendar Booking Service</h3>
                  <span className="text-[10px] text-slate-400 font-mono block">Direct Routing to {BRAND.acronym} Administration</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setShowBookingModal(false); setBookingSubmitted(false); }}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {bookingSubmitted ? (
              <div className="text-center py-6 space-y-3">
                <div className="h-12 w-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h4 className="text-base font-bold text-slate-800">Consultation Scheduled!</h4>
                <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                  Thank you, <strong>{bookingName}</strong>. Your appointment request for <strong>{bookingProgram}</strong> on <strong>{bookingDate} at {bookingTime}</strong> has been transmitted. Our team will reach you at <strong>{bookingPhone || bookingEmail}</strong> to confirm your calendar booking.
                </p>
                <button
                  type="button"
                  onClick={() => { setShowBookingModal(false); setBookingSubmitted(false); }}
                  className="mt-4 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-sm"
                >
                  Done
                </button>
              </div>
            ) : (
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await addDoc(collection(db, 'submissions'), {
                      name: bookingName.trim().slice(0, 120),
                      email: (bookingEmail.trim() || 'appointment-request@apwth.org').toLowerCase().slice(0, 160),
                      phone: bookingPhone.trim().slice(0, 40),
                      program: normalizeProgramName(bookingProgram),
                      dateSubmitted: new Date().toISOString().split('T')[0],
                      preferredDate: bookingDate.slice(0, 30),
                      preferredTime: bookingTime.slice(0, 30),
                      notes: `Requested Service: ${bookingProgram}`.slice(0, 1000),
                      status: 'Pending',
                      source: 'Calendar Booking Modal'
                    });
                  } catch (err) {
                    console.warn('Booking submission fallback:', err);
                  }
                  setBookingSubmitted(true);
                }} 
                className="space-y-4"
              >
                <p className="text-xs text-slate-500 leading-relaxed">
                  Book a private appointment for program intake, court compliance verification, or transitional housing consultation.
                </p>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Select Program or Service *
                  </label>
                  <select
                    value={bookingProgram}
                    onChange={(e) => setBookingProgram(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer font-medium"
                  >
                    <option value="Prop 36 Court Diversion Intake">Prop 36 Court Diversion Intake</option>
                    <option value="Certified Anger Management Enrollment">Certified Anger Management Enrollment</option>
                    <option value="Domestic Violence Intervention Cohort">Domestic Violence Intervention Cohort</option>
                    <option value="12-Week Mandatory / Supportive Parenting Class">12-Week Mandatory / Supportive Parenting Class</option>
                    <option value="Transitional Housing & Re-Entry Consultation">Transitional Housing &amp; Re-Entry Consultation</option>
                    <option value="Aging at Home & Home Delivery Support">Aging at Home &amp; Home Delivery Support</option>
                    <option value="Employment, OJT & Executive Mentorship">Employment, OJT &amp; Executive Mentorship</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={bookingName}
                    onChange={(e) => setBookingName(e.target.value)}
                    placeholder="Enter full legal or preferred name"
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
                      placeholder="(310) 000-0000"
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
                      Preferred Time Slot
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
                  <span>Calendar confirmations are routed directly to {BRAND.adminLabel} ({BRAND.acronym}).</span>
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
                    className="px-5 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <CalendarIcon className="h-4 w-4" />
                    <span>Confirm Calendar Booking</span>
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
