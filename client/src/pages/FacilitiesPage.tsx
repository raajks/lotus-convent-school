import { Bus, MapPin, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../components/public/PublicLayout';
import { FacilitiesAndWings } from '../components/public/FacilitiesAndWings';
import { Reveal, directionalPattern } from '../components/common/MotionPrimitives';

const TRANSPORT_COVERAGE = [
  {
    route: 'Route 1 — Bambawar & Dujana',
    stops: 'Bambawar Main Chauraha, Pani Ki Tanki, Dujana Village, Acharya Kripalani Marg',
    timing: '7:25 AM Pickup',
  },
  {
    route: 'Route 2 — Badalpur & Chhapraula',
    stops: 'Badalpur Bus Stand, GT Road Crossing, Chhapraula, Sadopur Ki Jhal',
    timing: '7:15 AM Pickup',
  },
  {
    route: 'Route 3 — Dadri Bypass & GT Road',
    stops: 'Dadri Railway Road, Dadri Main Market, Bypass Chowk, Roza Yakubpur',
    timing: '7:05 AM Pickup',
  },
  {
    route: 'Route 4 — Greater Noida Sectors',
    stops: 'Sector 16B, Bisrakh Road, Sector Zeta, Ek Murti Chowk Link',
    timing: '7:00 AM Pickup',
  },
];

export function FacilitiesPage() {
  return (
    <PublicLayout
      badge="Campus Infrastructure"
      pageTitle="Campus Facilities & Safe Transport"
      pageSubtitle="Smart classrooms, Physics/Chemistry/Biology & Computer laboratories, library, sports ground, and CCTV-monitored transport across Greater Noida."
    >
      <FacilitiesAndWings mode="facilities" />

      <section className="py-14 bg-[#F8FAFC] border-t border-slate-200 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal direction="top" className="mb-8">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#E11D48]">
              <Bus className="w-4 h-4" /> Safe Transport Network
            </span>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-extrabold text-[#1E3A8A]">
              School Bus & Van Routes
            </h2>
          </Reveal>

          <div className="grid sm:grid-cols-2 gap-5">
            {TRANSPORT_COVERAGE.map((r, idx) => (
              <Reveal
                key={r.route}
                direction={directionalPattern(idx, ['left', 'right'])}
                delay={idx * 0.08}
                hoverLift
                className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-extrabold text-[#1E3A8A] text-base">{r.route}</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                    {r.timing}
                  </span>
                </div>
                <p className="text-sm text-slate-600 flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />
                  <span>{r.stops}</span>
                </p>
                <div className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1 pt-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Trained Driver & Female Attendant
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
