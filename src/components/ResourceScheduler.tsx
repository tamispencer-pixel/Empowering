import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, query, where } from 'firebase/firestore';
import { 
  Calendar as CalendarIcon, Clock, CheckCircle2, AlertCircle, 
  Trash2, Plus, Building2, Laptop, Users, ShieldCheck, Check, Sparkles, MapPin
} from 'lucide-react';

interface ResourceScheduleItem {
  id: string;
  participantId: string;
  participantName: string;
  resourceName: string;
  resourceType: string;
  date: string;
  timeSlot: string;
  purpose: string;
  status: 'Confirmed' | 'Pending Approval' | 'Cancelled';
  timestamp: string;
  notes?: string;
}

interface ResourceSchedulerProps {
  participantEmail: string;
  participantName: string;
}

const RESOURCES = [
  {
    id: 'counseling-bay-a',
    name: 'Confidential Counseling Bay A',
    type: '1-on-1 Counseling Room',
    capacity: '1-2 persons',
    description: 'Soundproof private pod for individual Prop 36, Domestic Violence, or Crisis therapy.',
    icon: ShieldCheck,
    color: 'bg-emerald-50 text-emerald-800 border-emerald-200'
  },
  {
    id: 'telehealth-pod-2',
    name: 'Prop 36 Telehealth & Zoom Pod #2',
    type: 'Digital Telehealth Space',
    capacity: '1 person',
    description: 'Equipped with high-speed web camera, private headset, and direct court portal access.',
    icon: Laptop,
    color: 'bg-sky-50 text-sky-800 border-sky-200'
  },
  {
    id: 'computer-lab-station',
    name: 'Computer Lab Workstation 04',
    type: 'Job & Education Lab',
    capacity: '1 person',
    description: 'Workstation for resume building, job applications, online classes, and Google Workspace.',
    icon: Laptop,
    color: 'bg-indigo-50 text-indigo-800 border-indigo-200'
  },
  {
    id: 'parenting-study-lounge',
    name: 'Co-Parenting Quiet Study Lounge',
    type: 'Class Study Space',
    capacity: '1-4 persons',
    description: 'Quiet room with study desks and course materials for parenting curriculum assignments.',
    icon: Users,
    color: 'bg-amber-50 text-amber-800 border-amber-200'
  },
  {
    id: 'group-room-101',
    name: 'Anger Management Group Room 101',
    type: 'Group Workshop Space',
    capacity: '8-12 persons',
    description: 'Spacious circle-seating room for scheduled cohort workshops and peer support.',
    icon: Building2,
    color: 'bg-rose-50 text-rose-800 border-rose-200'
  }
];

const TIME_SLOTS = [
  '09:00 AM - 10:30 AM',
  '11:00 AM - 12:30 PM',
  '01:30 PM - 03:00 PM',
  '03:30 PM - 05:00 PM',
  '05:30 PM - 07:00 PM'
];

export default function ResourceScheduler({ participantEmail, participantName }: ResourceSchedulerProps) {
  const [schedules, setSchedules] = useState<ResourceScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [selectedResourceId, setSelectedResourceId] = useState(RESOURCES[0].id);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [purpose, setPurpose] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);

  // Firestore Subscription
  useEffect(() => {
    if (!participantEmail) return;

    const q = query(
      collection(db, 'resource_schedules'),
      where('participantId', '==', participantEmail)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: ResourceScheduleItem[] = [];
      snapshot.forEach((d) => {
        items.push({ id: d.id, ...d.data() } as ResourceScheduleItem);
      });
      items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setSchedules(items);
      setLoading(false);
    }, (err) => {
      console.error("Resource schedules fetch error:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [participantEmail]);

  const handleBookResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError(null);

    const resourceObj = RESOURCES.find(r => r.id === selectedResourceId) || RESOURCES[0];

    // Check for double booking by same user at same date and slot
    const hasExistingBooking = schedules.some(
      s => s.date === date && s.timeSlot === timeSlot && s.status !== 'Cancelled'
    );

    if (hasExistingBooking) {
      setConflictError(`You already have a resource booking scheduled for ${date} during ${timeSlot}. Please select a different time slot or date.`);
      return;
    }

    setIsSubmitting(true);
    const nowIso = new Date().toISOString();

    try {
      await addDoc(collection(db, 'resource_schedules'), {
        participantId: participantEmail,
        participantName,
        resourceName: resourceObj.name,
        resourceType: resourceObj.type,
        date,
        timeSlot,
        purpose: purpose.trim() || 'General Course & Case Goal Workspace',
        status: 'Confirmed',
        timestamp: nowIso
      });

      setSuccessMsg(`Reserved ${resourceObj.name} for ${date} (${timeSlot})!`);
      setPurpose('');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error("Error booking resource:", err);
      alert("Failed to reserve resource: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelBooking = async (id: string) => {
    if (confirm("Are you sure you want to cancel this resource reservation?")) {
      try {
        await updateDoc(doc(db, 'resource_schedules', id), {
          status: 'Cancelled'
        });
      } catch (err: any) {
        alert("Failed to cancel reservation.");
      }
    }
  };

  return (
    <div className="space-y-8 font-sans text-slate-800">
      
      {/* Header Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 border border-slate-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-extrabold tracking-tight uppercase">APWTH Facility &amp; Resource Scheduler</h2>
            <span className="text-[9px] bg-emerald-950 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded-full font-mono uppercase">
              Confidential Booking Active
            </span>
          </div>
          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
            Reserve dedicated counseling bays, computer lab workstations, telehealth Zoom pods, or study rooms to complete coursework, meet with case managers, or attend classes.
          </p>
        </div>

        <div className="bg-slate-800 border border-slate-700 px-3.5 py-2 rounded-xl text-right shrink-0">
          <span className="block text-[9px] text-slate-400 uppercase font-bold">Reserving Participant</span>
          <span className="text-xs font-bold text-emerald-300">{participantName}</span>
        </div>
      </div>

      {successMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex items-center justify-between text-xs animate-fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-bold">{successMsg}</span>
          </div>
        </div>
      )}

      {conflictError && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl flex items-center gap-2 text-xs animate-fade-in">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          <span className="font-bold">{conflictError}</span>
        </div>
      )}

      {/* Available Resource Cards */}
      <div className="space-y-3">
        <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-600" />
          1. Select a Support Facility / Resource
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {RESOURCES.map((r) => {
            const IconComp = r.icon;
            const isSelected = selectedResourceId === r.id;
            return (
              <div
                key={r.id}
                onClick={() => setSelectedResourceId(r.id)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2 relative flex flex-col justify-between ${
                  isSelected 
                    ? 'border-emerald-600 bg-emerald-50/30 ring-2 ring-emerald-500 shadow-sm' 
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${r.color}`}>
                      {r.type}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                      Cap: {r.capacity}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-slate-800">{r.name}</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">{r.description}</p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                  <span className="text-emerald-700 font-bold flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> APWTH Facility
                  </span>
                  <span className={`font-bold ${isSelected ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {isSelected ? '✓ Selected' : 'Click to Select'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Booking Form */}
      <form onSubmit={handleBookResource} className="bg-slate-50/80 border border-slate-200 rounded-2xl p-6 space-y-4 shadow-xs">
        <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-3">
          <CalendarIcon className="h-4 w-4 text-emerald-600" />
          2. Reserve Date &amp; Time Slot
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Reservation Date</label>
            <input
              type="date"
              min={new Date().toISOString().split('T')[0]}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Select Time Slot</label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
            >
              {TIME_SLOTS.map(ts => (
                <option key={ts} value={ts}>{ts}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Booking Purpose / Notes</label>
            <input
              type="text"
              placeholder="e.g. Prop 36 court paper preparation"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-[10px] text-slate-400 font-mono">
            Reservation instantly updates availability across administrative rosters.
          </span>

          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            <span>{isSubmitting ? 'Confirming Reservation...' : 'Confirm Resource Booking'}</span>
          </button>
        </div>
      </form>

      {/* Existing Bookings Ledger */}
      <div className="space-y-3">
        <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
          <Clock className="h-4 w-4 text-emerald-600" />
          Your Facility Reservations ({schedules.length})
        </h3>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading resource reservations...</div>
        ) : schedules.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {schedules.map((s) => (
              <div 
                key={s.id}
                className={`p-4 rounded-2xl border transition-all bg-white relative ${
                  s.status === 'Cancelled' ? 'border-slate-200 opacity-60' : 'border-emerald-200 shadow-xs'
                }`}
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full inline-block mb-1">
                      {s.resourceType}
                    </span>
                    <h4 className="text-xs font-bold text-slate-800">{s.resourceName}</h4>
                  </div>

                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                    s.status === 'Confirmed' 
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                      : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}>
                    {s.status}
                  </span>
                </div>

                <div className="py-2.5 space-y-1 text-xs text-slate-600">
                  <p className="font-semibold text-slate-800">📅 Date: {s.date}</p>
                  <p className="font-mono text-slate-500">⏱ Time: {s.timeSlot}</p>
                  {s.purpose && <p className="text-[11px] text-slate-500 italic">"{s.purpose}"</p>}
                </div>

                {s.status !== 'Cancelled' && (
                  <div className="pt-2 border-t border-slate-100 flex justify-end">
                    <button
                      onClick={() => handleCancelBooking(s.id)}
                      className="text-[10px] font-bold text-rose-600 hover:text-rose-800 hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" /> Cancel Reservation
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-2">
            <Building2 className="h-8 w-8 text-slate-300 mx-auto" />
            <h4 className="text-xs font-bold text-slate-600">No Facility Reservations Scheduled</h4>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              Select a counseling bay, computer lab station, or study room above to reserve time slots.
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
