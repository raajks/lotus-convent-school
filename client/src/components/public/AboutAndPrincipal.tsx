import { Compass, Target, Quote, ShieldCheck, BookOpenCheck, Sparkles } from 'lucide-react';
import { Reveal } from '../common/MotionPrimitives';

export function AboutAndPrincipal() {
  return (
    <section id="about" className="py-16 lg:py-20 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Heading */}
        <Reveal direction="top" className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5 text-[#E11D48]" />
            About Lotus Convent School
          </span>
          <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-extrabold text-[#1E3A8A]">
            Disciplined English-Medium Education Rooted in Indian Values
          </h2>
          <p className="mt-4 text-slate-600 text-base sm:text-lg leading-relaxed">
            Situated at <strong>Bambawar (Dujana), Greater Noida</strong>, Lotus Convent School serves families across
            Bambawar, Dujana, Badalpur, Dadri, Chhapraula, and Greater Noida sectors. We combine structured English-medium
            academics with moral integrity, modern smart-class pedagogy, and personal care for every child.
          </p>
        </Reveal>

        {/* Vision, Mission & Principal's Desk */}
        <div className="grid lg:grid-cols-12 gap-6 items-stretch">
          {/* Vision & Mission */}
          <div className="lg:col-span-5 grid gap-6">
            <Reveal
              direction="left"
              delay={0.05}
              hoverLift
              className="rounded-2xl bg-[#F8FAFC] border border-slate-200 p-6 shadow-sm hover:border-[#1E3A8A]/40 transition-colors"
            >
              <div className="w-11 h-11 rounded-xl bg-[#1E3A8A] text-amber-300 flex items-center justify-center mb-4">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#1E3A8A]">Our Vision</h3>
              <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                To emerge as Greater Noida’s premier center of value-based schooling where students from rural and urban
                communities alike thrive with confidence, scientific temper, and ethical leadership.
              </p>
            </Reveal>

            <Reveal
              direction="bottom"
              delay={0.14}
              hoverLift
              className="rounded-2xl bg-[#F8FAFC] border border-slate-200 p-6 shadow-sm hover:border-[#F59E0B]/60 transition-colors"
            >
              <div className="w-11 h-11 rounded-xl bg-[#F59E0B] text-[#0F2152] flex items-center justify-center mb-4">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#1E3A8A]">Our Mission</h3>
              <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                To deliver affordable, high-standard English-medium education using interactive smart classes, practical
                labs, regular parent-teacher communication, and disciplined co-curricular development.
              </p>
            </Reveal>
          </div>

          {/* Principal's Welcome Message */}
          <Reveal
            direction="right"
            delay={0.1}
            className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-[#1E3A8A] to-[#0F2152] text-white p-7 sm:p-9 shadow-xl relative overflow-hidden flex flex-col justify-between"
          >
            <Quote className="w-24 h-24 text-white/5 absolute -top-2 -right-2" />
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-amber-300/30 text-amber-300 text-xs font-bold uppercase tracking-wider">
                From the Principal’s Desk
              </div>
              <h3 className="mt-4 font-serif text-2xl sm:text-3xl font-bold text-white">
                "Every Child Deserves Opportunity, Discipline & Encouragement"
              </h3>
              <div className="mt-4 space-y-3 text-blue-100 text-sm sm:text-base leading-relaxed">
                <p>
                  Dear Parents and Students, at <strong>Lotus Convent School, Bambawar</strong>, we believe true
                  education goes far beyond textbooks. In a rapidly evolving world, our children need both strong
                  foundational concepts in Mathematics, Science, English, and Computing — as well as respect for parents,
                  elders, and culture.
                </p>
                <p>
                  With our dedicated faculty, smart classrooms, safe transport network across Dadri and Greater Noida,
                  and transparent digital School ERP portal, parents remain connected with their child’s attendance,
                  homework, and progress every single day.
                </p>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="font-serif text-lg font-bold text-amber-300">Dr. Rajeshwari Sharma</div>
                <div className="text-xs text-blue-200 font-medium">Principal, Lotus Convent School • M.A., Ph.D., B.Ed.</div>
              </div>
              <div className="flex items-center gap-4 text-xs text-blue-100">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  Disciplined Campus
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpenCheck className="w-4 h-4 text-[#E11D48]" />
                  Personal Mentorship
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
