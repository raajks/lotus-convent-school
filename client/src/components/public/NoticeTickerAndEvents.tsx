import { BellRing, CalendarDays, Pin } from 'lucide-react';
import { Notice } from '../../types';
import { Reveal, directionalPattern } from '../common/MotionPrimitives';

export function NoticeTickerAndEvents({ notices }: { notices: Notice[] }) {
  if (!notices || notices.length === 0) return null;

  return (
    <section className="py-12 bg-[#0F2152] text-white border-y border-amber-400/20 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal direction="top" className="flex flex-wrap items-center justify-between gap-4 mb-7">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F59E0B] text-[#0F2152] flex items-center justify-center">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-2xl font-bold text-white">School Notice Board & Circulars</h2>
              <p className="text-xs text-blue-200">Live updates published by Lotus Convent School Administration</p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-amber-300">
            Session 2026-27 Updates
          </span>
        </Reveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {notices.slice(0, 6).map((notice, idx) => (
            <Reveal
              key={notice._id}
              direction={directionalPattern(idx, ['left', 'bottom', 'right'])}
              delay={(idx % 3) * 0.08}
              hoverLift
              className="rounded-2xl bg-white/10 border border-white/15 p-5 backdrop-blur-sm hover:bg-white/15 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F59E0B] text-[#0F2152]">
                    {notice.category}
                  </span>
                  {notice.isPinned && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-300">
                      <Pin className="w-3 h-3" /> Pinned
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-base text-white leading-snug">{notice.title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-blue-100/90 line-clamp-3 leading-relaxed">
                  {notice.content}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-blue-200">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5 text-amber-300" />
                  {notice.eventDate || new Date(notice.createdAt).toLocaleDateString('en-IN')}
                </span>
                <span>{notice.createdBy}</span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
