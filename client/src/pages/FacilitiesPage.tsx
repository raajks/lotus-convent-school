import { Droplets, HeartPulse, ShieldCheck, Users } from 'lucide-react';
import { PublicLayout } from '../components/public/PublicLayout';
import { FacilitiesAndWings } from '../components/public/FacilitiesAndWings';
import { Reveal, directionalPattern } from '../components/common/MotionPrimitives';

const CAMPUS_STANDARDS = [
  {
    title: '24×7 CCTV & Disciplined Premises',
    badge: 'Student Safety',
    desc: 'Monitored corridors, classrooms, and entry gates ensuring a secure, peaceful learning environment.',
    icon: ShieldCheck,
  },
  {
    title: 'Pure RO Drinking Water & Hygiene',
    badge: 'Clean Campus',
    desc: 'Clean, airy classrooms, sanitized washrooms, and purified RO water dispensers across every floor.',
    icon: Droplets,
  },
  {
    title: 'First-Aid & Student Wellness',
    badge: 'Attentive Care',
    desc: 'On-campus first-aid support and immediate parent communication for student health and comfort.',
    icon: HeartPulse,
  },
  {
    title: 'Regular Parent-Teacher Connect',
    badge: 'Parent Desk',
    desc: 'Monthly PTMs and live mobile ERP notifications keeping parents updated on attendance, homework, and progress.',
    icon: Users,
  },
];

export function FacilitiesPage() {
  return (
    <PublicLayout
      badge="Campus Infrastructure"
      pageTitle="Campus Facilities & Learning Environment"
      pageSubtitle="Smart classrooms, Science & Computer laboratories, library, sports ground, and CCTV-monitored premises in Bambawar, Greater Noida."
    >
      <FacilitiesAndWings mode="facilities" />

      <section className="py-14 bg-[#F8FAFC] border-t border-slate-200 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal direction="top" className="mb-8">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#E11D48]">
              <ShieldCheck className="w-4 h-4" /> Care & Campus Standards
            </span>
            <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-extrabold text-[#1E3A8A]">
              Safe, Clean & Supportive School Campus
            </h2>
          </Reveal>

          <div className="grid sm:grid-cols-2 gap-5">
            {CAMPUS_STANDARDS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal
                  key={item.title}
                  direction={directionalPattern(idx, ['left', 'right'])}
                  delay={idx * 0.08}
                  hoverLift
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-extrabold text-[#1E3A8A] text-base flex items-center gap-2">
                      <Icon className="w-4 h-4 text-[#F59E0B] shrink-0" />
                      <span>{item.title}</span>
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold shrink-0">
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
