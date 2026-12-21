import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, GraduationCap, ShieldCheck, MapPin, Award, LogIn } from 'lucide-react';
import { SCHOOL_META } from '../../lib/constants';

interface HeroSectionProps {
  stats?: {
    students: number;
    teachers: number;
    classes: string;
    villagesCovered: string;
  };
}

export function HeroSection({ stats }: HeroSectionProps) {
  return (
    <section
      id="top"
      className="relative overflow-hidden bg-gradient-to-br from-[#0F2152] via-[#1E3A8A] to-[#172554] text-white"
    >
      {/* Subtle geometric pattern & warm glow */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#F59E0B] blur-3xl" />
        <div className="absolute bottom-0 -left-24 w-80 h-80 rounded-full bg-[#E11D48] blur-3xl" />
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -38 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-amber-300/30 backdrop-blur-sm text-xs sm:text-sm font-semibold text-amber-300">
              <span className="w-2 h-2 rounded-full bg-[#E11D48] animate-pulse" />
              <span>Bambawar, Greater Noida • "{SCHOOL_META.tagline}"</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold leading-[1.12] tracking-tight text-white">
              {SCHOOL_META.heroHeadline}
            </h1>

            <p className="text-base sm:text-lg text-blue-100/90 max-w-2xl leading-relaxed">
              Welcome to <strong className="text-white">Lotus Convent School</strong> — an English-medium institution
              in Bambawar (Dujana), Greater Noida committed to academic rigour, moral values, smart classrooms, and
              holistic growth from <strong className="text-amber-300">Nursery to Class 8</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/admissions"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#0F2152] font-extrabold text-sm sm:text-base shadow-lg shadow-amber-500/25 transition-all"
              >
                <span>Admissions Open 2026-27</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/25 font-bold text-sm sm:text-base backdrop-blur-sm transition-all"
              >
                <LogIn className="w-4 h-4 text-amber-300" />
                <span>Staff / Admin Login</span>
              </Link>
              <Link
                to="/student"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-100 border border-emerald-300/35 font-bold text-sm sm:text-base backdrop-blur-sm transition-all"
              >
                <span>Student / Parent Mobile App</span>
              </Link>
            </div>

            {/* Key Quick Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              {[
                { val: stats?.classes || 'Nursery–VIII', label: 'English Medium Wings', gold: true },
                { val: stats ? `${stats.students}+` : '22+', label: 'Active ERP Scholars', gold: false },
                { val: stats ? `${stats.teachers}+` : '7+', label: 'Qualified Educators', gold: true },
                { val: '100%', label: 'CCTV Secured Campus', gold: false },
              ].map((m, idx) => (
                <motion.div
                  key={m.label}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.45, delay: 0.15 + idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-xl bg-white/10 border border-white/10 px-4 py-3 backdrop-blur-sm"
                >
                  <div className={`text-xl sm:text-2xl font-extrabold ${m.gold ? 'text-amber-300' : 'text-white'}`}>
                    {m.val}
                  </div>
                  <div className="text-xs text-blue-100 font-medium">{m.label}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Right Campus Card */}
          <motion.div
            initial={{ opacity: 0, x: 40, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5"
          >
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border-2 border-amber-400/40 bg-[#0F2152]">
              <img
                src="/images/campus-building.jpg"
                alt="Lotus Convent School Bambawar Campus"
                className="w-full h-72 sm:h-80 object-cover"
              />
              <div className="p-5 bg-gradient-to-t from-[#0F2152] via-[#0F2152]/95 to-[#0F2152]/85 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Greater Noida • UP 203207
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#E11D48] text-white">
                    CBSE Pattern
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-blue-100">
                    <GraduationCap className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Smart Classes</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-blue-100">
                    <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Bambawar Campus</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-blue-100">
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Safe Campus</span>
                  </div>
                </div>
                <div className="pt-1 flex items-center gap-2 text-xs text-slate-300 border-t border-white/10">
                  <Award className="w-4 h-4 text-[#F59E0B] shrink-0" />
                  <span>255, Near Pani Ki Tanki, Bambawar (Dujana), Greater Noida</span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
