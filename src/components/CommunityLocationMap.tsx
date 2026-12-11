import React, { useState } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow } from '@vis.gl/react-google-maps';
import { 
  MapPin, Navigation, Phone, Calendar, Clock, ShieldCheck, 
  ExternalLink, Sparkles, Building2, Heart, Flame, Home, CheckCircle2, Search
} from 'lucide-react';
import { BRAND } from '../constants/branding';

export interface LocationFacility {
  id: string;
  name: string;
  category: 'Administration' | 'Diversion' | 'Domestic Violence' | 'Housing' | 'Emergency';
  address: string;
  city: string;
  zip: string;
  lat: number;
  lng: number;
  phone: string;
  hours: string;
  description: string;
  services: string[];
  badgeColor: string;
}

export const APWTH_LOCATIONS: LocationFacility[] = [
  {
    id: 'compton-hq',
    name: `${BRAND.acronym} Compton Administrative Headquarters`,
    category: 'Administration',
    address: '1909 W 138th Street',
    city: 'Compton, CA',
    zip: '90222',
    lat: 33.9056,
    lng: -118.2528,
    phone: '(323) 588-2066 · (213) 222-8074',
    hours: 'Admin: Mon, Wed & Fri 9:00 AM - 2:00 PM · Field: Tue & Thu (By Appointment Only)',
    description: `Main administrative office led by Founder & Executive Director ${BRAND.founder}. Multi-city intake, court compliance sign-offs, contracts, and executive consultations.`,
    services: ['Court Diversion Verification', 'Centralized Intake', 'Administrative Records', 'Executive Director Consultations'],
    badgeColor: '#059669' // emerald
  },
  {
    id: 'prop36-anger-hub',
    name: "Court Diversion & Cognitive Behavioral Center",
    category: 'Diversion',
    address: '404 N. Alameda St',
    city: 'Compton, CA',
    zip: '90221',
    lat: 33.9015,
    lng: -118.2250,
    phone: 'Cohort Scheduling Desk',
    hours: 'Mon - Sat: 9:00 AM - 7:30 PM',
    description: 'Certified classroom facility offering state-approved Prop 36 drug diversion, 12 to 52-week Anger Management cohorts, and progress proof letters.',
    services: ['Prop 36 Court Mandated Classes', 'Certified Anger Management', 'Relapse Prevention', 'Judge Progress Reports'],
    badgeColor: '#0284c7' // sky
  },
  {
    id: 'dv-safe-center',
    name: "Trauma-Informed Domestic Violence Support Suite",
    category: 'Domestic Violence',
    address: '12021 S. Wilmington Ave',
    city: 'Los Angeles / Compton, CA',
    zip: '90059',
    lat: 33.9238,
    lng: -118.2415,
    phone: 'Confidential Advocate Line',
    hours: 'Mon - Fri: 9:00 AM - 6:00 PM (Emergency 24/7 Routing)',
    description: 'Discreet, safe counseling sanctuary providing 52-week batterers intervention, victim survivor healing groups, and family boundary stabilization.',
    services: ['52-Week Certified DV Classes', 'Survivor Healing Circles', 'Co-Parenting Counseling', 'Crisis Case Management'],
    badgeColor: '#d97706' // amber
  },
  {
    id: 'transitional-housing',
    name: "Rosecrans Re-Entry & Transitional Living Residence",
    category: 'Housing',
    address: '700 E. Rosecrans Ave',
    city: 'Compton, CA',
    zip: '90221',
    lat: 33.9019,
    lng: -118.2120,
    phone: 'Housing Coordination Unit',
    hours: 'Resident Access 24/7 (Admin: 9 AM - 5 PM)',
    description: 'Structured sober transitional housing suites, daily life-skills coaching, landlord placement matching, and permanent rental search assistance.',
    services: ['Transitional Living Rooms', 'Permanent Housing Placement', 'Paid OJT Matching', 'Sobriety Accountability'],
    badgeColor: '#7c3aed' // purple
  },
  {
    id: 'emergency-relief-depot',
    name: "Emergency Relief & Disaster Response Depot",
    category: 'Emergency',
    address: '1900 E. Artesia Blvd',
    city: 'Long Beach / Compton Border, CA',
    zip: '90805',
    lat: 33.8745,
    lng: -118.1690,
    phone: 'Federal Disaster Readiness Line',
    hours: 'Open for Deployments & Weekly Goods Distribution',
    description: 'Regional relief distribution warehouse, essential food and emergency supply depot, and federal disaster mobilization staging grounds.',
    services: ['Emergency Food & Goods Hub', 'FEMA Training Scheduling', 'Disaster Relief Staging', 'Senior Home Delivery Dispatch'],
    badgeColor: '#dc2626' // red
  }
];

export default function CommunityLocationMap() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedFacility, setSelectedFacility] = useState<LocationFacility | null>(APWTH_LOCATIONS[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [mapCenter, setMapCenter] = useState({ lat: 33.9015, lng: -118.2228 });
  const [mapZoom, setMapZoom] = useState(12);

  const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || '';

  const filteredLocations = APWTH_LOCATIONS.filter(loc => {
    const matchesCategory = selectedCategory === 'all' || loc.category === selectedCategory;
    const matchesSearch = 
      loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.services.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleSelectLocation = (loc: LocationFacility) => {
    setSelectedFacility(loc);
    setMapCenter({ lat: loc.lat, lng: loc.lng });
    setMapZoom(14);
  };

  const getCategoryIcon = (category: LocationFacility['category']) => {
    switch (category) {
      case 'Administration':
        return <Building2 className="h-4 w-4" />;
      case 'Diversion':
        return <ShieldCheck className="h-4 w-4" />;
      case 'Domestic Violence':
        return <Heart className="h-4 w-4" />;
      case 'Housing':
        return <Home className="h-4 w-4" />;
      case 'Emergency':
        return <Flame className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white rounded-3xl p-6 md:p-8 shadow-xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="text-[11px] font-mono font-bold text-emerald-300 flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
            <span>Multi-City LA County &amp; Multi-State Service Network · {BRAND.name} ({BRAND.acronym})</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold font-sans tracking-tight text-white">
            Community Facilities &amp; Multi-City Campus Map
          </h2>
          <p className="text-xs md:text-sm text-slate-300 max-w-2xl leading-relaxed">
            Serving {BRAND.serviceReach.laCountyCities.join(', ')} plus online programs across {BRAND.serviceReach.multiStates.join(', ')}. Residence locations remain strictly confidential to protect resident privacy and safety.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <a
            href="#services"
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>Centralized Intake</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href="#emergency-registry"
            className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Flame className="h-3.5 w-3.5" />
            <span>Emergency Registry</span>
          </a>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Facilities ({APWTH_LOCATIONS.length})
          </button>
          <button
            onClick={() => setSelectedCategory('Administration')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              selectedCategory === 'Administration'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Compton HQ</span>
          </button>
          <button
            onClick={() => setSelectedCategory('Diversion')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              selectedCategory === 'Diversion'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-sky-50 text-sky-800 hover:bg-sky-100'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Court Diversion</span>
          </button>
          <button
            onClick={() => setSelectedCategory('Domestic Violence')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              selectedCategory === 'Domestic Violence'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            <Heart className="h-3.5 w-3.5" />
            <span>Domestic Violence</span>
          </button>
          <button
            onClick={() => setSelectedCategory('Housing')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              selectedCategory === 'Housing'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-purple-50 text-purple-800 hover:bg-purple-100'
            }`}
          >
            <Home className="h-3.5 w-3.5" />
            <span>Transitional Housing</span>
          </button>
          <button
            onClick={() => setSelectedCategory('Emergency')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              selectedCategory === 'Emergency'
                ? 'bg-red-600 text-white shadow-xs'
                : 'bg-red-50 text-red-800 hover:bg-red-100'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            <span>Relief Depot</span>
          </button>
        </div>

        {/* Search input */}
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search city, address, program..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white font-sans"
          />
        </div>
      </div>

      {/* Main Grid: Interactive Map + Location Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Google Map Container */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm flex flex-col">
          <div className="p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-xs font-bold tracking-tight">Interactive Google Map Platform</span>
              <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">• Advanced Markers &amp; Vector View</span>
            </div>
            <div className="text-[11px] font-mono text-emerald-400 font-semibold">
              {filteredLocations.length} Facilities in View
            </div>
          </div>

          <div className="relative w-full h-[520px] bg-slate-100">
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
                {filteredLocations.map((loc) => {
                  const isSelected = selectedFacility?.id === loc.id;
                  return (
                    <AdvancedMarker
                      key={loc.id}
                      position={{ lat: loc.lat, lng: loc.lng }}
                      title={loc.name}
                      onClick={() => handleSelectLocation(loc)}
                    >
                      <Pin
                        background={loc.badgeColor}
                        borderColor="#ffffff"
                        glyphColor="#ffffff"
                        scale={isSelected ? 1.25 : 1.0}
                      />
                    </AdvancedMarker>
                  );
                })}

                {selectedFacility && (
                  <InfoWindow
                    position={{ lat: selectedFacility.lat, lng: selectedFacility.lng }}
                    onCloseClick={() => setSelectedFacility(null)}
                    headerContent={
                      <div className="font-bold text-xs text-slate-900 pr-2">
                        {selectedFacility.name}
                      </div>
                    }
                  >
                    <div className="p-1 space-y-2 max-w-xs text-xs text-slate-700">
                      <div className="flex items-center gap-1.5 text-slate-500 font-mono text-[11px]">
                        <MapPin className="h-3 w-3 text-emerald-600 shrink-0" />
                        <span>{selectedFacility.address}, {selectedFacility.city} {selectedFacility.zip}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {selectedFacility.description}
                      </p>
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 font-mono">
                        <Clock className="h-3 w-3 text-slate-400 shrink-0" />
                        <span>{selectedFacility.hours}</span>
                      </div>
                      <div className="pt-1 flex items-center justify-between border-t border-slate-100 mt-1">
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${selectedFacility.lat},${selectedFacility.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline"
                        >
                          <Navigation className="h-3 w-3" />
                          <span>Get Directions</span>
                        </a>
                        <a
                          href="#services"
                          className="px-2 py-1 bg-emerald-600 text-white rounded text-[10px] font-bold hover:bg-emerald-700 transition-colors"
                        >
                          Book Intake
                        </a>
                      </div>
                    </div>
                  </InfoWindow>
                )}
              </Map>
            </APIProvider>
          </div>
        </div>

        {/* Location Facilities Sidebar */}
        <div className="lg:col-span-4 space-y-3.5 max-h-[580px] overflow-y-auto pr-1">
          {filteredLocations.map((loc) => {
            const isSelected = selectedFacility?.id === loc.id;
            return (
              <div
                key={loc.id}
                onClick={() => handleSelectLocation(loc)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white border-emerald-500 shadow-md ring-2 ring-emerald-500/20'
                    : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span 
                      className="p-1.5 rounded-lg text-white shrink-0"
                      style={{ backgroundColor: loc.badgeColor }}
                    >
                      {getCategoryIcon(loc.category)}
                    </span>
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400">
                      {loc.category}
                    </span>
                  </div>
                  {isSelected && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      <span>Viewing on Map</span>
                    </span>
                  )}
                </div>

                <h4 className="text-sm font-bold text-slate-800 leading-snug">
                  {loc.name}
                </h4>

                <div className="mt-2 space-y-1 text-xs text-slate-600">
                  <div className="flex items-center gap-1.5 text-slate-600 font-mono text-[11px]">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{loc.address}, {loc.city} {loc.zip}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                    <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{loc.hours}</span>
                  </div>
                </div>

                {/* Services Tags */}
                <div className="mt-3 flex flex-wrap gap-1">
                  {loc.services.map((svc, idx) => (
                    <span
                      key={idx}
                      className="text-[9px] bg-slate-50 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-md font-medium"
                    >
                      {svc}
                    </span>
                  ))}
                </div>

                {/* Action buttons */}
                <div className="mt-3.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1"
                  >
                    <Navigation className="h-3 w-3" />
                    <span>Directions</span>
                  </a>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectLocation(loc);
                    }}
                    className="text-slate-500 hover:text-slate-800 font-semibold"
                  >
                    Focus Map
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
