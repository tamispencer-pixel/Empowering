import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, onSnapshot, addDoc, query, orderBy, doc, updateDoc, getDocFromServer } from 'firebase/firestore';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow } from '@vis.gl/react-google-maps';
import { 
  Building2, Droplets, Dumbbell, Home, MapPin, Search, Plus, 
  Sparkles, CheckCircle2, ShieldCheck, Wrench, Clock,
  Navigation, AlertCircle, Briefcase, Heart, Hammer
} from 'lucide-react';
import { logSystemAction } from '../utils/logger';
import { BRAND } from '../constants/branding';

export type PropertyStatus = 'Vacant' | 'Under Conversion' | 'Active Operational';

export interface GisPropertyItem {
  id?: string;
  propertyName: string;
  address: string;
  city: string;
  zip: string;
  latitude: number;
  longitude: number;
  propertyType: 'Old Car Wash' | 'Laundromat' | 'Vacant Building' | 'Vacant Apartment Building' | 'Commercial Warehouse';
  proposedConversion: 'Shower & Bath House' | 'Therapeutic Recovery Center' | 'Sports & Athlete Wellness Pavilion' | 'Transitional Living Units';
  waterDrainageInfrastructure: 'High-Capacity Car Wash Drainage' | 'Commercial Laundromat Multi-Line' | 'Standard Commercial' | 'Municipal Assessment Needed';
  status: PropertyStatus;
  subStage?: string;
  estimatedCapacity: number;
  proximityToInglewoodVenue: string;
  jobSlotsCreated: number;
  notes: string;
  addedBy: string;
  dateAdded?: string;
}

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
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function normalizePropertyStatus(raw?: string): PropertyStatus {
  if (!raw) return 'Vacant';
  if (raw === 'Active Operational' || raw === 'Operational') return 'Active Operational';
  if (raw === 'Under Conversion' || raw === 'City Permitting' || raw === 'Retrofit In-Progress') return 'Under Conversion';
  return 'Vacant';
}

const STATUS_META: Record<PropertyStatus, {
  label: PropertyStatus;
  badgeClass: string;
  dotClass: string;
  ringColor: string;
  subtitle: string;
  pinAccent: string;
}> = {
  'Vacant': {
    label: 'Vacant',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    dotClass: 'bg-amber-500',
    ringColor: '#f59e0b',
    subtitle: 'Identified / Acquisition & Assessment',
    pinAccent: '#f59e0b'
  },
  'Under Conversion': {
    label: 'Under Conversion',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-300',
    dotClass: 'bg-sky-500 animate-pulse',
    ringColor: '#0ea5e9',
    subtitle: 'Permitting & Plumbing Retrofit Active',
    pinAccent: '#0ea5e9'
  },
  'Active Operational': {
    label: 'Active Operational',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    dotClass: 'bg-emerald-500',
    ringColor: '#10b981',
    subtitle: 'Open & Serving Community',
    pinAccent: '#10b981'
  }
};

// Initial vetted candidate locations around Inglewood (near SoFi Stadium / Intuit Dome / Forum) and South LA
export const INITIAL_GIS_PROPERTIES: GisPropertyItem[] = [
  {
    propertyName: "Manchester Express Wash Site (Near SoFi & Forum)",
    address: "3810 W. Manchester Blvd",
    city: "Inglewood, CA",
    zip: "90305",
    latitude: 33.9602,
    longitude: -118.3415,
    propertyType: "Old Car Wash",
    proposedConversion: "Shower & Bath House",
    waterDrainageInfrastructure: "High-Capacity Car Wash Drainage",
    status: "Under Conversion",
    subStage: "Plumbing & Drain Interceptor Retrofit",
    estimatedCapacity: 120,
    proximityToInglewoodVenue: "0.9 miles from SoFi Stadium & Kia Forum",
    jobSlotsCreated: 14,
    notes: "Former 4-bay drive-through wash with existing deep sand interceptors and commercial 4-inch water line. Ideal for 16 private shower suites, laundry stations, and intake desk.",
    addedBy: "Executive Director",
    dateAdded: "2026-11-10"
  },
  {
    propertyName: "Century Boulevard Commercial Laundromat Facility",
    address: "4112 W. Century Blvd",
    city: "Inglewood, CA",
    zip: "90304",
    latitude: 33.9452,
    longitude: -118.3490,
    propertyType: "Laundromat",
    proposedConversion: "Shower & Bath House",
    waterDrainageInfrastructure: "Commercial Laundromat Multi-Line",
    status: "Vacant",
    subStage: "Site Inspection Ready",
    estimatedCapacity: 95,
    proximityToInglewoodVenue: "1.2 miles southwest of Intuit Dome",
    jobSlotsCreated: 10,
    notes: "Vacant industrial laundromat with heavy plumbing intact, 400-amp electrical panel, and commercial gas supply for high-volume instant water heating.",
    addedBy: "Executive Director",
    dateAdded: "2026-11-08"
  },
  {
    propertyName: "Prairie Avenue Sports & Athlete Recovery Pavilion",
    address: "3900 S. Prairie Ave",
    city: "Inglewood, CA",
    zip: "90305",
    latitude: 33.9488,
    longitude: -118.3440,
    propertyType: "Commercial Warehouse",
    proposedConversion: "Sports & Athlete Wellness Pavilion",
    waterDrainageInfrastructure: "Standard Commercial",
    status: "Vacant",
    subStage: "Lease & Acquisition Outreach",
    estimatedCapacity: 160,
    proximityToInglewoodVenue: "Walking distance to SoFi Stadium & Hollywood Park",
    jobSlotsCreated: 22,
    notes: "Vacant warehouse with high ceilings suitable for physical therapy, indoor training turf, sound healing, sports medicine workshops, and community youth mentorship with visiting athletes/entertainers.",
    addedBy: "Executive Director",
    dateAdded: "2026-11-05"
  },
  {
    propertyName: "Imperial Highway Vacant Apartment Building",
    address: "2815 W. Imperial Hwy",
    city: "Inglewood, CA",
    zip: "90303",
    latitude: 33.9312,
    longitude: -118.3225,
    propertyType: "Vacant Apartment Building",
    proposedConversion: "Transitional Living Units",
    waterDrainageInfrastructure: "Standard Commercial",
    status: "Vacant",
    subStage: "Feasibility Review",
    estimatedCapacity: 48,
    proximityToInglewoodVenue: "2.1 miles from Inglewood sports corridor",
    jobSlotsCreated: 8,
    notes: "12-unit unoccupied residential building requiring cosmetic renovations and plumbing check for sober transitional housing suites and vetted maintenance crew residency.",
    addedBy: "Executive Director",
    dateAdded: "2026-11-02"
  },
  {
    propertyName: "Crenshaw Boulevard Therapeutic Center & Holistic Spa",
    address: "8420 S. Crenshaw Blvd",
    city: "Inglewood / South LA, CA",
    zip: "90305",
    latitude: 33.9625,
    longitude: -118.3308,
    propertyType: "Vacant Building",
    proposedConversion: "Therapeutic Recovery Center",
    waterDrainageInfrastructure: "Standard Commercial",
    status: "Active Operational",
    subStage: "Serving Community Daily",
    estimatedCapacity: 75,
    proximityToInglewoodVenue: "1.5 miles east of The Forum",
    jobSlotsCreated: 12,
    notes: "Former medical clinic converted with partitioned consultation rooms, peaceful rear courtyard, and ADA restrooms. Active for trauma counseling, hydrotherapy, and prayer ministry.",
    addedBy: "Executive Director",
    dateAdded: "2026-10-28"
  },
  {
    propertyName: "Compton Boulevard Community Wash & Hygiene Hub",
    address: "612 W. Compton Blvd",
    city: "Compton, CA",
    zip: "90220",
    latitude: 33.8958,
    longitude: -118.2312,
    propertyType: "Old Car Wash",
    proposedConversion: "Shower & Bath House",
    waterDrainageInfrastructure: "High-Capacity Car Wash Drainage",
    status: "Under Conversion",
    subStage: "Bay Conversion In-Progress",
    estimatedCapacity: 110,
    proximityToInglewoodVenue: "Direct transit line to Inglewood / Compton Hub",
    jobSlotsCreated: 16,
    notes: "APWTH sister site connected with the Compton Administrative Base for daily hygiene access, clean clothing exchanges, and employment case management.",
    addedBy: "Executive Director",
    dateAdded: "2026-10-20"
  }
];

export default function GisPropertyConversionHub() {
  const [properties, setProperties] = useState<GisPropertyItem[]>(INITIAL_GIS_PROPERTIES);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterConversion, setFilterConversion] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProperty, setSelectedProperty] = useState<GisPropertyItem | null>(INITIAL_GIS_PROPERTIES[0]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Map state
  const [mapCenter, setMapCenter] = useState({ lat: 33.9550, lng: -118.3400 }); // Centered over Inglewood / SoFi
  const [mapZoom, setMapZoom] = useState(12);

  const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || '';

  // Form state
  const [formName, setFormName] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formCity, setFormCity] = useState('Inglewood, CA');
  const [formZip, setFormZip] = useState('90305');
  const [formLat, setFormLat] = useState('33.9550');
  const [formLng, setFormLng] = useState('-118.3400');
  const [formPropertyType, setFormPropertyType] = useState<GisPropertyItem['propertyType']>('Old Car Wash');
  const [formConversion, setFormConversion] = useState<GisPropertyItem['proposedConversion']>('Shower & Bath House');
  const [formDrainage, setFormDrainage] = useState<GisPropertyItem['waterDrainageInfrastructure']>('High-Capacity Car Wash Drainage');
  const [formStatus, setFormStatus] = useState<PropertyStatus>('Vacant');
  const [formCapacity, setFormCapacity] = useState('80');
  const [formProximity, setFormProximity] = useState('Near SoFi Stadium / Intuit Dome');
  const [formJobs, setFormJobs] = useState('10');
  const [formNotes, setFormNotes] = useState('');

  // Validate Firestore connectivity on mount
  useEffect(() => {
    async function testConnection() {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    }
    testConnection();
  }, []);

  // Auth-gated live Firestore subscription for gis_properties
  useEffect(() => {
    let unsubSnapshot: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsubSnapshot) {
        unsubSnapshot();
        unsubSnapshot = undefined;
      }

      const approvedAdmin = Boolean(user && user.email?.toLowerCase() === 'tamispencer@apwth.org');
      setIsAdmin(approvedAdmin);

      if (!approvedAdmin) {
        setProperties(INITIAL_GIS_PROPERTIES);
        setLoading(false);
        return;
      }

      const pathForOnSnapshot = 'gis_properties';
      const q = query(collection(db, pathForOnSnapshot), orderBy('propertyName', 'asc'));
      unsubSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (!snapshot.empty) {
            const list: GisPropertyItem[] = [];
            snapshot.forEach((d) => {
              const rawData = d.data();
              list.push({
                id: d.id,
                ...rawData,
                status: normalizePropertyStatus(rawData.status),
                subStage: rawData.subStage || (rawData.status !== normalizePropertyStatus(rawData.status) ? rawData.status : undefined)
              } as GisPropertyItem);
            });
            setProperties(list);
            setSelectedProperty(prev => {
              if (!prev) return list[0];
              const updatedMatch = list.find(p => p.id === prev.id || p.address === prev.address);
              return updatedMatch || prev;
            });
          } else {
            setProperties(INITIAL_GIS_PROPERTIES);
          }
          setLoading(false);
        },
        (err) => {
          setLoading(false);
          try {
            handleFirestoreError(err, OperationType.LIST, pathForOnSnapshot);
          } catch (formattedErr: any) {
            setErrorBanner("Unable to sync live Firestore GIS inventory. Showing baseline directory.");
            setProperties(INITIAL_GIS_PROPERTIES);
          }
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubSnapshot) unsubSnapshot();
    };
  }, []);

  const handleSelectProperty = (prop: GisPropertyItem) => {
    setSelectedProperty(prop);
    setMapCenter({ lat: prop.latitude, lng: prop.longitude });
    setMapZoom(14);
  };

  const handleStatusChange = async (
    prop: GisPropertyItem,
    newStatus: PropertyStatus,
    e?: React.MouseEvent | React.ChangeEvent
  ) => {
    if (e) e.stopPropagation();
    const targetKey = prop.id || prop.address;
    setUpdatingId(targetKey);
    setErrorBanner(null);

    try {
      if (isAdmin && prop.id) {
        const docRef = doc(db, 'gis_properties', prop.id);
        await updateDoc(docRef, {
          status: newStatus
        });
        await logSystemAction(
          `GIS property status updated to "${newStatus}": ${prop.propertyName}`,
          'GIS Property',
          `Address: ${prop.address} | New Status: ${newStatus}`
        );
      } else if (isAdmin && !prop.id) {
        // Persist baseline catalog item into Firestore with updated status
        const payload = {
          propertyName: prop.propertyName.slice(0, 160),
          address: prop.address.slice(0, 200),
          city: prop.city.slice(0, 100),
          zip: prop.zip.slice(0, 20),
          latitude: prop.latitude,
          longitude: prop.longitude,
          propertyType: prop.propertyType,
          proposedConversion: prop.proposedConversion,
          waterDrainageInfrastructure: prop.waterDrainageInfrastructure,
          status: newStatus,
          estimatedCapacity: prop.estimatedCapacity,
          proximityToInglewoodVenue: prop.proximityToInglewoodVenue.slice(0, 160),
          jobSlotsCreated: prop.jobSlotsCreated,
          notes: prop.notes.slice(0, 1500),
          addedBy: auth.currentUser?.email || 'tamispencer@apwth.org',
          dateAdded: prop.dateAdded || new Date().toISOString().split('T')[0]
        };
        await addDoc(collection(db, 'gis_properties'), payload);
        await logSystemAction(
          `GIS property cataloged & marked "${newStatus}": ${prop.propertyName}`,
          'GIS Property',
          `Address: ${prop.address}`
        );
      }

      // Optimistic local state update (especially for preview mode / immediate feedback)
      setProperties(prev =>
        prev.map(p =>
          (p.id && p.id === prop.id) || p.address === prop.address
            ? { ...p, status: newStatus }
            : p
        )
      );
      setSelectedProperty(prev =>
        prev && ((prev.id && prev.id === prop.id) || prev.address === prop.address)
          ? { ...prev, status: newStatus }
          : prev
      );

      setActionNotice(`Status updated: "${prop.propertyName}" is now marked ${newStatus}.`);
      setTimeout(() => setActionNotice(null), 4000);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `gis_properties/${prop.id || 'new'}`);
      } catch {
        setErrorBanner("Failed to persist status update in Firestore. Verify administrator permissions.");
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAddProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim().slice(0, 160);
    const cleanAddress = formAddress.trim().slice(0, 200);
    const cleanCity = formCity.trim().slice(0, 100);
    if (!cleanName || !cleanAddress || !cleanCity) {
      alert("Please provide the property name, street address, and city.");
      return;
    }

    setSubmitting(true);
    setErrorBanner(null);

    const newProp: GisPropertyItem = {
      propertyName: cleanName,
      address: cleanAddress,
      city: cleanCity,
      zip: formZip.trim().slice(0, 20) || '90305',
      latitude: parseFloat(formLat) || 33.9550,
      longitude: parseFloat(formLng) || -118.3400,
      propertyType: formPropertyType,
      proposedConversion: formConversion,
      waterDrainageInfrastructure: formDrainage,
      status: formStatus,
      estimatedCapacity: Math.max(1, parseInt(formCapacity, 10) || 50),
      proximityToInglewoodVenue: formProximity.trim().slice(0, 160),
      jobSlotsCreated: Math.max(0, parseInt(formJobs, 10) || 6),
      notes: formNotes.trim().slice(0, 1500),
      addedBy: (auth.currentUser?.email || "tamispencer@apwth.org").slice(0, 120),
      dateAdded: new Date().toISOString().split('T')[0]
    };

    try {
      if (isAdmin) {
        await addDoc(collection(db, 'gis_properties'), newProp);
        await logSystemAction(
          `GIS candidate property logged (${newProp.status}): ${cleanName}`,
          'GIS Property',
          `Conversion: ${formConversion}`
        );
        setActionNotice(`Property "${cleanName}" (${newProp.status}) successfully cataloged in GIS database!`);
      } else {
        setProperties(prev => [newProp, ...prev]);
        setActionNotice(`Property "${cleanName}" (${newProp.status}) previewed locally. Sign in as administrator to persist.`);
      }
      setTimeout(() => setActionNotice(null), 5000);
      setShowAddModal(false);
      setFormName('');
      setFormAddress('');
      setFormNotes('');
      setFormStatus('Vacant');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'gis_properties');
      } catch {
        setProperties(prev => [newProp, ...prev]);
        setErrorBanner("Could not save directly to Firestore (requires administrator credentials). Property added to local session view.");
        setShowAddModal(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filteredProperties = properties.filter(prop => {
    const normalizedStatus = normalizePropertyStatus(prop.status);
    const matchesStatus = filterStatus === 'all' || normalizedStatus === filterStatus;
    const matchesType = filterType === 'all' || prop.propertyType === filterType;
    const matchesConversion = filterConversion === 'all' || prop.proposedConversion === filterConversion;
    const matchesSearch = 
      prop.propertyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prop.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prop.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prop.proximityToInglewoodVenue.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prop.notes.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesType && matchesConversion && matchesSearch;
  });

  const vacantCount = properties.filter(p => normalizePropertyStatus(p.status) === 'Vacant').length;
  const conversionCount = properties.filter(p => normalizePropertyStatus(p.status) === 'Under Conversion').length;
  const operationalCount = properties.filter(p => normalizePropertyStatus(p.status) === 'Active Operational').length;

  const getPinColor = (conversion: GisPropertyItem['proposedConversion']) => {
    switch (conversion) {
      case 'Shower & Bath House':
        return '#0284c7'; // Sky Blue (Water)
      case 'Therapeutic Recovery Center':
        return '#059669'; // Emerald
      case 'Sports & Athlete Wellness Pavilion':
        return '#d97706'; // Amber / Sports Gold
      case 'Transitional Living Units':
        return '#7c3aed'; // Purple
      default:
        return '#475569';
    }
  };

  const getConversionIcon = (conversion: GisPropertyItem['proposedConversion']) => {
    switch (conversion) {
      case 'Shower & Bath House':
        return <Droplets className="h-4 w-4" />;
      case 'Therapeutic Recovery Center':
        return <Heart className="h-4 w-4" />;
      case 'Sports & Athlete Wellness Pavilion':
        return <Dumbbell className="h-4 w-4" />;
      case 'Transitional Living Units':
        return <Home className="h-4 w-4" />;
    }
  };

  const renderStatusIndicator = (rawStatus: string, compact = false) => {
    const normalized = normalizePropertyStatus(rawStatus);
    const meta = STATUS_META[normalized];
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-bold rounded-full border shrink-0 ${meta.badgeClass} ${
          compact ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-0.5'
        }`}
        title={meta.subtitle}
      >
        <span className={`h-2 w-2 rounded-full ${meta.dotClass}`}></span>
        <span>{meta.label}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-emerald-950 text-white rounded-3xl p-6 md:p-8 shadow-xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="text-[11px] font-mono font-bold text-emerald-300 flex items-center gap-2">
            <Building2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>{BRAND.name} ({BRAND.acronym}) · GIS Construction &amp; Multi-City Network · NPI# {BRAND.identifiers.npi}</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold font-sans tracking-tight text-white flex items-center gap-2">
            Facility Construction, Conversion &amp; Bath House Registry
          </h1>
          <p className="text-xs md:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Directed by {BRAND.founder} (Est. {BRAND.foundedYear}). Tracking vacant buildings, apartments, and disused car washes/laundromats from <strong>Vacant</strong> through <strong>Under Conversion</strong> to <strong>Active Operational</strong> across Inglewood, Compton &amp; multi-city corridors.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Catalog New Property</span>
          </button>
          <a
            href="#workforce-vetting"
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-all border border-slate-700 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Briefcase className="h-4 w-4 text-emerald-400" />
            <span>Workforce Vetting</span>
          </a>
          <a
            href="#prayer"
            className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <Heart className="h-4 w-4" />
            <span>Prayer Network</span>
          </a>
        </div>
      </div>

      {actionNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs flex items-center gap-2 shadow-xs animate-fadeIn">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">{actionNotice}</span>
        </div>
      )}

      {errorBanner && (
        <div className="p-3.5 bg-amber-50 border border-amber-300 text-amber-900 rounded-xl text-xs flex items-center gap-2 shadow-xs animate-fadeIn">
          <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
          <span className="font-semibold">{errorBanner}</span>
        </div>
      )}

      {/* Property Conversion Lifecycle Status Indicator Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setFilterStatus(filterStatus === 'Vacant' ? 'all' : 'Vacant')}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            filterStatus === 'Vacant'
              ? 'bg-amber-50/90 border-amber-400 ring-2 ring-amber-400/30 shadow-sm'
              : 'bg-white border-slate-200 hover:border-amber-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-amber-800 mb-1.5">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500"></span>
              Vacant Sites
            </span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-800">{vacantCount}</div>
          <span className="text-[10px] text-slate-500">Available for inspection &amp; lease outreach</span>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus(filterStatus === 'Under Conversion' ? 'all' : 'Under Conversion')}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            filterStatus === 'Under Conversion'
              ? 'bg-sky-50/90 border-sky-400 ring-2 ring-sky-400/30 shadow-sm'
              : 'bg-white border-slate-200 hover:border-sky-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-sky-800 mb-1.5">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-sky-500 animate-pulse"></span>
              Under Conversion
            </span>
            <Hammer className="h-4 w-4 text-sky-600" />
          </div>
          <div className="text-2xl font-black text-slate-800">{conversionCount}</div>
          <span className="text-[10px] text-slate-500">Plumbing, drainage &amp; bay retrofits active</span>
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus(filterStatus === 'Active Operational' ? 'all' : 'Active Operational')}
          className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
            filterStatus === 'Active Operational'
              ? 'bg-emerald-50/90 border-emerald-400 ring-2 ring-emerald-400/30 shadow-sm'
              : 'bg-white border-slate-200 hover:border-emerald-300 shadow-2xs'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-emerald-800 mb-1.5">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
              Active Operational
            </span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-800">{operationalCount}</div>
          <span className="text-[10px] text-slate-500">Open, staffed &amp; serving neighbors daily</span>
        </button>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-purple-800 mb-1.5">
            <span className="flex items-center gap-1.5">
              <Briefcase className="h-3.5 w-3.5 text-purple-600" />
              Projected Jobs Created
            </span>
            <Wrench className="h-4 w-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black text-slate-800">
            {properties.reduce((sum, p) => sum + (p.jobSlotsCreated || 0), 0)}
          </div>
          <span className="text-[10px] text-slate-500">Vetted maintenance &amp; ops positions</span>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col lg:flex-row items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <select
            aria-label="Filter by Property Status Indicator"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="all">All Status Indicators ({properties.length})</option>
            <option value="Vacant">Status: Vacant ({vacantCount})</option>
            <option value="Under Conversion">Status: Under Conversion ({conversionCount})</option>
            <option value="Active Operational">Status: Active Operational ({operationalCount})</option>
          </select>

          <select
            aria-label="Filter by Proposed Conversion"
            value={filterConversion}
            onChange={(e) => setFilterConversion(e.target.value)}
            className="text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="all">All Proposed Conversions</option>
            <option value="Shower & Bath House">Shower &amp; Bath Houses</option>
            <option value="Therapeutic Recovery Center">Therapeutic Recovery Centers</option>
            <option value="Sports & Athlete Wellness Pavilion">Sports &amp; Athlete Wellness</option>
            <option value="Transitional Living Units">Transitional Living Units</option>
          </select>

          <select
            aria-label="Filter by Former Site Type"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
          >
            <option value="all">All Former Site Types</option>
            <option value="Old Car Wash">Old Car Washes</option>
            <option value="Laundromat">Commercial Laundromats</option>
            <option value="Commercial Warehouse">Commercial Warehouses</option>
            <option value="Vacant Apartment Building">Vacant Apartments</option>
            <option value="Vacant Building">Vacant Commercial Buildings</option>
          </select>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search venue proximity, address, notes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
          />
        </div>
      </div>

      {/* Interactive GIS Google Map & Catalog Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Google Map with AdvancedMarker */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm flex flex-col">
          <div className="p-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-xs font-bold tracking-tight">GIS Vector Map • Inglewood Sports &amp; Bath House Network</span>
            </div>
            <div className="flex items-center gap-3 text-[10px] font-mono">
              <span className="inline-flex items-center gap-1 text-amber-300">
                <span className="h-2 w-2 rounded-full bg-amber-400"></span> Vacant
              </span>
              <span className="inline-flex items-center gap-1 text-sky-300">
                <span className="h-2 w-2 rounded-full bg-sky-400"></span> Conversion
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400"></span> Operational
              </span>
              <span className="text-slate-400 border-l border-slate-700 pl-2">
                {loading ? 'Syncing...' : `${filteredProperties.length} Shown`}
              </span>
            </div>
          </div>

          <div className="relative w-full h-[540px] bg-slate-100">
            <APIProvider apiKey={apiKey}>
              <Map
                mapId="DEMO_MAP_ID"
                center={mapCenter}
                zoom={mapZoom}
                className="w-full h-full"
                gestureHandling="greedy"
                disableDefaultUI={false}
                internalUsageAttributionIds={["gmp_mcp_codeassist_v1_aistudio"]}
              >
                {filteredProperties.map((prop, idx) => {
                  const isSelected = selectedProperty?.address === prop.address;
                  const normalizedStatus = normalizePropertyStatus(prop.status);
                  const statusMeta = STATUS_META[normalizedStatus];
                  return (
                    <AdvancedMarker
                      key={prop.id || `${prop.address}-${idx}`}
                      position={{ lat: prop.latitude, lng: prop.longitude }}
                      title={`${prop.propertyName} (${normalizedStatus})`}
                      onClick={() => handleSelectProperty(prop)}
                    >
                      <div className="relative">
                        <Pin
                          background={getPinColor(prop.proposedConversion)}
                          borderColor={statusMeta.ringColor}
                          glyphColor="#ffffff"
                          scale={isSelected ? 1.3 : 1.05}
                        />
                        <span
                          className={`absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-white shadow-xs ${statusMeta.dotClass}`}
                          title={`Status: ${normalizedStatus}`}
                        />
                      </div>
                    </AdvancedMarker>
                  );
                })}

                {selectedProperty && (
                  <InfoWindow
                    position={{ lat: selectedProperty.latitude, lng: selectedProperty.longitude }}
                    onCloseClick={() => setSelectedProperty(null)}
                    headerContent={
                      <div className="flex items-center gap-2 pr-2">
                        <span className="font-bold text-xs text-slate-900">
                          {selectedProperty.propertyName}
                        </span>
                      </div>
                    }
                  >
                    <div className="p-1 space-y-2 max-w-xs text-xs text-slate-700">
                      <div className="flex items-center justify-between gap-2">
                        {renderStatusIndicator(selectedProperty.status)}
                        <span className="text-[10px] font-mono text-slate-500">
                          {selectedProperty.propertyType}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-600 font-mono text-[11px]">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>{selectedProperty.address}, {selectedProperty.city}</span>
                      </div>
                      <div className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        Proposed: {selectedProperty.proposedConversion}
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {selectedProperty.notes}
                      </p>
                      <div className="text-[10px] text-slate-500 font-mono border-t border-slate-100 pt-1 flex justify-between">
                        <span>Jobs: {selectedProperty.jobSlotsCreated} slots</span>
                        <span>Capacity: {selectedProperty.estimatedCapacity}/day</span>
                      </div>
                      {isAdmin && (
                        <div className="pt-1 border-t border-slate-100">
                          <label className="block text-[10px] font-bold text-slate-600 mb-1">
                            Update Property Status:
                          </label>
                          <select
                            value={normalizePropertyStatus(selectedProperty.status)}
                            onChange={(e) => handleStatusChange(selectedProperty, e.target.value as PropertyStatus, e)}
                            className="w-full text-[11px] font-semibold border border-slate-300 rounded-lg px-2 py-1 bg-white cursor-pointer"
                          >
                            <option value="Vacant">Vacant</option>
                            <option value="Under Conversion">Under Conversion</option>
                            <option value="Active Operational">Active Operational</option>
                          </select>
                        </div>
                      )}
                      <div className="pt-1 flex items-center justify-between">
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${selectedProperty.latitude},${selectedProperty.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                        >
                          <Navigation className="h-3 w-3" />
                          <span>Get Directions</span>
                        </a>
                        <a
                          href="#workforce-vetting"
                          className="px-2 py-1 bg-emerald-600 text-white rounded text-[10px] font-bold hover:bg-emerald-700"
                        >
                          Assign Staff
                        </a>
                      </div>
                    </div>
                  </InfoWindow>
                )}
              </Map>
            </APIProvider>
          </div>
        </div>

        {/* Candidate Property List Sidebar */}
        <div className="lg:col-span-4 space-y-3.5 max-h-[600px] overflow-y-auto pr-1">
          {filteredProperties.length === 0 ? (
            <div className="p-8 bg-white border border-slate-200 rounded-2xl text-center space-y-3">
              <Building2 className="h-8 w-8 text-slate-300 mx-auto" />
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-700">No Matching Properties Found</h4>
                <p className="text-[11px] text-slate-500">
                  Adjust the status indicator filter or search query to view cataloged sites.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFilterStatus('all');
                  setFilterType('all');
                  setFilterConversion('all');
                  setSearchTerm('');
                }}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            filteredProperties.map((prop, idx) => {
              const isSelected = selectedProperty?.address === prop.address;
              const propKey = prop.id || prop.address;
              const isUpdating = updatingId === propKey;
              return (
                <div
                  key={prop.id || `${prop.address}-${idx}`}
                  onClick={() => handleSelectProperty(prop)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white border-emerald-500 shadow-md ring-2 ring-emerald-500/20'
                      : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span 
                        className="p-1.5 rounded-lg text-white shrink-0"
                        style={{ backgroundColor: getPinColor(prop.proposedConversion) }}
                      >
                        {getConversionIcon(prop.proposedConversion)}
                      </span>
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 block truncate">
                          {prop.propertyType}
                        </span>
                        <span className="text-xs font-extrabold text-slate-800 leading-snug block truncate">
                          {prop.proposedConversion}
                        </span>
                      </div>
                    </div>
                    {renderStatusIndicator(prop.status, true)}
                  </div>

                  <h4 className="text-xs font-bold text-slate-800 leading-tight">
                    {prop.propertyName}
                  </h4>

                  <div className="mt-2 space-y-1 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5 text-slate-600 font-mono text-[11px]">
                      <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                      <span>{prop.address}, {prop.city}</span>
                    </div>
                    <div className="text-[10px] text-emerald-700 font-semibold flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-emerald-500 shrink-0" />
                      <span>{prop.proximityToInglewoodVenue}</span>
                    </div>
                  </div>

                  <p className="mt-2 text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                    {prop.notes}
                  </p>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-600">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-semibold text-emerald-800">
                        +{prop.jobSlotsCreated} Jobs
                      </span>
                      <span className="text-slate-400">
                        Cap: {prop.estimatedCapacity}/day
                      </span>
                    </div>

                    {isAdmin && (
                      <select
                        aria-label={`Change status for ${prop.propertyName}`}
                        disabled={isUpdating}
                        value={normalizePropertyStatus(prop.status)}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => handleStatusChange(prop, e.target.value as PropertyStatus, e)}
                        className="text-[10px] font-bold border border-slate-200 rounded-lg px-2 py-1 bg-slate-50 hover:bg-white text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                      >
                        <option value="Vacant">Vacant</option>
                        <option value="Under Conversion">Under Conversion</option>
                        <option value="Active Operational">Active Operational</option>
                      </select>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Add Property Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800 text-base">Catalog Candidate Conversion Site</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddProperty} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Property / Business Name *</label>
                  <input
                    type="text"
                    maxLength={160}
                    placeholder="e.g. Century Coin Laundry & Dry Cleaning"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Status Indicator *</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as PropertyStatus)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-bold text-slate-800"
                  >
                    <option value="Vacant">Vacant</option>
                    <option value="Under Conversion">Under Conversion</option>
                    <option value="Active Operational">Active Operational</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Street Address *</label>
                  <input
                    type="text"
                    maxLength={200}
                    placeholder="e.g. 4200 W. Century Blvd"
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">City / Neighborhood *</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">ZIP Code</label>
                  <input
                    type="text"
                    maxLength={20}
                    value={formZip}
                    onChange={(e) => setFormZip(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={formLat}
                    onChange={(e) => setFormLat(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={formLng}
                    onChange={(e) => setFormLng(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Current / Former Site Type</label>
                  <select
                    value={formPropertyType}
                    onChange={(e) => setFormPropertyType(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-medium"
                  >
                    <option value="Old Car Wash">Old Car Wash (Deep Drain Ready)</option>
                    <option value="Laundromat">Laundromat (Heavy Commercial Plumbing)</option>
                    <option value="Commercial Warehouse">Commercial Warehouse</option>
                    <option value="Vacant Apartment Building">Vacant Apartment Building</option>
                    <option value="Vacant Building">Vacant Commercial Building</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Target Conversion Use</label>
                  <select
                    value={formConversion}
                    onChange={(e) => setFormConversion(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-medium"
                  >
                    <option value="Shower & Bath House">Shower &amp; Bath House (Hygiene Dignity)</option>
                    <option value="Therapeutic Recovery Center">Therapeutic Recovery Center</option>
                    <option value="Sports & Athlete Wellness Pavilion">Sports &amp; Athlete Wellness Pavilion</option>
                    <option value="Transitional Living Units">Transitional Living Units</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Water &amp; Drainage Infrastructure</label>
                  <select
                    value={formDrainage}
                    onChange={(e) => setFormDrainage(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-medium"
                  >
                    <option value="High-Capacity Car Wash Drainage">High-Capacity Car Wash Drainage</option>
                    <option value="Commercial Laundromat Multi-Line">Commercial Laundromat Multi-Line</option>
                    <option value="Standard Commercial">Standard Commercial</option>
                    <option value="Municipal Assessment Needed">Municipal Assessment Needed</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Proximity to Inglewood Venue</label>
                  <input
                    type="text"
                    maxLength={160}
                    placeholder="e.g. 0.8 mi from SoFi Stadium / Intuit Dome"
                    value={formProximity}
                    onChange={(e) => setFormProximity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Daily Capacity (People)</label>
                  <input
                    type="number"
                    min={1}
                    value={formCapacity}
                    onChange={(e) => setFormCapacity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Maintenance Jobs Created</label>
                  <input
                    type="number"
                    min={0}
                    value={formJobs}
                    onChange={(e) => setFormJobs(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Site Feasibility &amp; Inspection Notes</label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  placeholder="Note water line condition, gas meters, structural security, parking space..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                />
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
                  {submitting ? 'Cataloging...' : 'Save to GIS Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
