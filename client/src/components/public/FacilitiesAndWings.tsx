import {
  MonitorPlay,
  Cpu,
  FlaskConical,
  Library,
  ShieldCheck,
  Trophy,
  Baby,
  BookOpen,
  Microscope,
  GraduationCap,
} from 'lucide-react';
import { Reveal, directionalPattern } from '../common/MotionPrimitives';

const FACILITIES = [
  {
    title: 'Smart Classrooms',
    desc: 'Interactive digital boards and audio-visual learning modules making every concept clear and engaging.',
    icon: MonitorPlay,
    color: 'bg-blue-50 text-[#1E3A8A]',
  },
  {
    title: 'Computer Lab',
    desc: 'Modern networked computer workstations teaching coding, office productivity, and digital literacy.',
    icon: Cpu,
    color: 'bg-amber-50 text-amber-700',
  },
  {
    title: 'Science Laboratories',
    desc: 'Well-equipped Physics, Chemistry & Biology labs for hands-on experimentation and scientific inquiry.',
    icon: FlaskConical,
    color: 'bg-rose-50 text-[#E11D48]',
  },
  {
    title: 'School Library',
    desc: 'Curated collection of NCERT references, storybooks, encyclopedias, and competitive exam resources.',
    icon: Library,
    color: 'bg-emerald-50 text-emerald-700',
  },
  {
    title: 'Safe & CCTV Campus',
    desc: '24×7 CCTV surveillance, disciplined gated premises, pure RO drinking water, and attentive care.',
    icon: ShieldCheck,
    color: 'bg-indigo-50 text-[#1E3A8A]',
  },
  {
    title: 'Sports Ground & Yoga',
    desc: 'Spacious green playground for athletics, cricket, kho-kho, kabaddi, football, and morning PT.',
    icon: Trophy,
    color: 'bg-amber-50 text-amber-700',
  },
];

const ACADEMIC_WINGS = [
  {
    wing: 'Pre-Primary Wing',
    classes: 'Nursery • LKG • UKG',
    desc: 'Joyful play-way & Montessori-inspired early literacy, phonics, storytelling, art, and motor-skill building.',
    icon: Baby,
    badge: 'Foundational Years',
    border: 'border-t-rose-500',
  },
  {
    wing: 'Junior Primary Wing',
    classes: 'Classes 1 & 2',
    desc: 'Strong foundation in English reading/writing, foundational numeracy, Hindi, nature awareness, and good habits.',
    icon: BookOpen,
    badge: 'Early Literacy',
    border: 'border-t-[#F59E0B]',
  },
  {
    wing: 'Preparatory Primary',
    classes: 'Classes 3 to 5',
    desc: 'Concept-driven learning in Mathematics, EVS/Science, English grammar, Computer basics, and creative projects.',
    icon: BookOpen,
    badge: 'Core Mastery',
    border: 'border-t-[#1E3A8A]',
  },
  {
    wing: 'Middle School Wing',
    classes: 'Classes 6 to 8',
    desc: 'NCERT-aligned mastery in Science, Mathematics, Social Studies, Coding, Science Labs, and Olympiad readiness.',
    icon: Microscope,
    badge: 'Upper Primary',
    border: 'border-t-emerald-600',
  },
];

export function FacilitiesAndWings({ mode = 'both' }: { mode?: 'both' | 'academics' | 'facilities' }) {
  return (
    <div className="bg-[#F8FAFC]">
      {/* Academic Wings */}
      {(mode === 'both' || mode === 'academics') && (
      <section id="academics" className="py-16 lg:py-20 border-t border-slate-200 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal direction="top" className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#E11D48]">
              Academic Framework
            </span>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-extrabold text-[#1E3A8A]">
              Four Structured Academic Wings
            </h2>
            <p className="mt-3 text-slate-600 text-base">
              Age-appropriate curriculum from Nursery to Class 8 designed to nurture curiosity, discipline, and strong
              academic fundamentals.
            </p>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {ACADEMIC_WINGS.map((w, idx) => {
              const Icon = w.icon;
              return (
                <Reveal
                  key={w.wing}
                  direction={directionalPattern(idx, ['left', 'bottom', 'top', 'right'])}
                  delay={idx * 0.08}
                  hoverLift
                  className={`bg-white rounded-2xl border border-slate-200 border-t-4 ${w.border} p-6 shadow-sm hover:shadow-md transition-shadow`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-slate-100 text-[#1E3A8A] flex items-center justify-center">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700">
                      {w.badge}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-900">{w.wing}</h3>
                  <div className="text-sm font-bold text-[#1E3A8A] mt-0.5">{w.classes}</div>
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">{w.desc}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
      )}

      {/* Campus Facilities */}
      {(mode === 'both' || mode === 'facilities') && (
      <section id="facilities" className="py-16 lg:py-20 bg-white border-t border-slate-200 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Reveal direction="left" className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#F59E0B]">
                Campus Infrastructure
              </span>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-extrabold text-[#1E3A8A]">
                Modern Facilities for Holistic Growth
              </h2>
            </div>
            <p className="text-sm sm:text-base text-slate-600 max-w-md">
              Everything students need to excel academically, physically, and creatively right here in Bambawar, Greater Noida.
            </p>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FACILITIES.map((f, idx) => {
              const Icon = f.icon;
              return (
                <Reveal
                  key={f.title}
                  direction={directionalPattern(idx, ['left', 'bottom', 'right'])}
                  delay={(idx % 3) * 0.08}
                  hoverLift
                  className="group rounded-2xl border border-slate-200 bg-[#F8FAFC] p-6 hover:bg-white hover:shadow-lg hover:border-[#1E3A8A]/30 transition-all"
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${f.color} mb-4`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#1E3A8A] transition-colors">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
      )}
    </div>
  );
}
