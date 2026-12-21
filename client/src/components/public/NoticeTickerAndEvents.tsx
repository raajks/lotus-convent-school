import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  List,
  Pause,
  Pin,
  Play,
  Sparkles,
} from 'lucide-react';
import { Notice } from '../../types';
import { Reveal } from '../common/MotionPrimitives';
import {
  AllNoticesModal,
  getNoticeDateParts,
  NOTICE_CATEGORY_STYLES,
  NoticeDetailModal,
} from './NoticeModals';

const CATEGORY_ORDER: Array<'All' | Notice['category']> = [
  'All',
  'General',
  'Circular',
  'Exam',
  'Event',
  'Holiday',
];

export function NoticeTickerAndEvents({ notices }: { notices: Notice[] }) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | Notice['category']>('All');
  const [paused, setPaused] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  const [showAllModal, setShowAllModal] = useState(false);

  const availableCategories = useMemo(() => {
    const present = new Set(notices.map((n) => n.category));
    return CATEGORY_ORDER.filter((cat) => cat === 'All' || present.has(cat));
  }, [notices]);

  const filteredNotices = useMemo(() => {
    if (selectedCategory === 'All') return notices;
    return notices.filter((n) => n.category === selectedCategory);
  }, [notices, selectedCategory]);

  const spotlightNotices = useMemo(() => {
    const pinned = filteredNotices.filter((n) => n.isPinned);
    return (pinned.length > 0 ? pinned : filteredNotices).slice(0, 2);
  }, [filteredNotices]);

  if (!notices || notices.length === 0) return null;

  const shouldAutoScroll = !paused && filteredNotices.length >= 3;
  const verticalRepeatCount = Math.max(1, Math.ceil(4 / filteredNotices.length));
  const verticalUnitItems = Array.from({ length: verticalRepeatCount }, (_, rIdx) =>
    filteredNotices.map((notice) => ({
      unitKey: `u${rIdx}-${notice._id}`,
      isExtraCopy: rIdx > 0,
      notice,
    }))
  ).flat();
  const verticalDurationSec = Math.max(20, Math.round(verticalUnitItems.length * 4.8));

  const renderBoardItem = (notice: Notice, keyPrefix: string, isClone = false) => {
    const dateInfo = getNoticeDateParts(notice);
    const catStyle = NOTICE_CATEGORY_STYLES[notice.category] || NOTICE_CATEGORY_STYLES.General;

    return (
      <button
        key={`${keyPrefix}-${notice._id}`}
        type="button"
        tabIndex={isClone ? -1 : undefined}
        onClick={() => setSelectedNotice(notice)}
        className="w-full text-left rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 hover:border-amber-400/45 p-4 transition-all flex items-start gap-3.5 group focus:outline-none focus:ring-2 focus:ring-amber-400/60"
      >
        {/* Date Calendar Tile */}
        <div className="shrink-0 w-14 rounded-xl bg-gradient-to-b from-[#F59E0B] to-amber-500 text-[#0F2152] py-2 text-center shadow-sm">
          <div className="text-lg font-extrabold leading-none">{dateInfo.day}</div>
          <div className="text-[10px] font-extrabold uppercase tracking-wider mt-1">
            {dateInfo.month}
          </div>
        </div>

        {/* Notice Text Body */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${catStyle.darkBadge}`}>
              {notice.category}
            </span>
            {notice.isPinned && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E11D48] text-white text-[10px] font-bold">
                <Pin className="w-2.5 h-2.5" /> Pinned
              </span>
            )}
            <span className="text-[11px] text-blue-200/75 ml-auto">For {notice.targetAudience}</span>
          </div>

          <h4 className="font-bold text-sm sm:text-[15px] text-white group-hover:text-amber-300 transition-colors leading-snug">
            {notice.title}
          </h4>

          <p className="mt-1 text-xs text-blue-100/80 line-clamp-2 leading-relaxed">
            {notice.content}
          </p>

          <div className="mt-2.5 flex items-center justify-between text-[11px] text-blue-200/80">
            <span>Issued by: {notice.createdBy}</span>
            <span className="inline-flex items-center gap-1 font-bold text-amber-300 group-hover:translate-x-0.5 transition-transform">
              Read Circular <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </button>
    );
  };

  return (
    <>
      <section className="py-14 bg-[#0F2152] text-white border-y border-amber-400/20 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header Row */}
          <Reveal direction="top" className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-7">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#F59E0B] to-amber-500 text-[#0F2152] flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-serif text-2xl sm:text-3xl font-bold text-white">
                    School Notice Board & Circulars
                  </h2>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[11px] font-bold text-emerald-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-blue-200/90 mt-0.5">
                  Official announcements, PTMs, exam schedules & campus circulars — Session 2026-27
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {availableCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    selectedCategory === cat
                      ? 'bg-[#F59E0B] text-[#0F2152] shadow-sm'
                      : 'bg-white/10 text-blue-100 hover:bg-white/15 border border-white/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowAllModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-amber-300/30 text-xs font-bold text-amber-300 transition-colors"
              >
                <List className="w-3.5 h-3.5" />
                View All ({notices.length})
              </button>
            </div>
          </Reveal>

          {/* 2-Column Digital Notice Board */}
          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Spotlight Column: Urgent & Pinned Circulars */}
            <div className="lg:col-span-5 flex flex-col gap-4">
              <div className="flex items-center justify-between px-1">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  Important Highlights
                </span>
                <span className="text-[11px] text-blue-200/80">Priority Announcements</span>
              </div>

              {spotlightNotices.map((notice) => {
                const dateInfo = getNoticeDateParts(notice);
                const catStyle =
                  NOTICE_CATEGORY_STYLES[notice.category] || NOTICE_CATEGORY_STYLES.General;

                return (
                  <div
                    key={notice._id}
                    className="flex-1 rounded-2xl bg-gradient-to-br from-white/[0.12] to-white/[0.05] border border-amber-400/30 p-5 flex flex-col justify-between shadow-lg hover:border-amber-300/60 transition-all"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${catStyle.darkBadge}`}>
                            {notice.category}
                          </span>
                          {notice.isPinned && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E11D48] text-white text-[10px] font-bold">
                              <Pin className="w-3 h-3" /> Pinned
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                          <CalendarDays className="w-3.5 h-3.5" />
                          {dateInfo.fullLabel}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-extrabold text-white leading-snug">
                        {notice.title}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-blue-100/90 leading-relaxed line-clamp-3">
                        {notice.content}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                      <span className="text-xs text-blue-200/80">{notice.createdBy}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedNotice(notice)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 hover:text-amber-200"
                      >
                        Read Full Circular <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right Auto-Scrolling Vertical Marquee Notice Board */}
            <div className="lg:col-span-7 flex flex-col rounded-2xl bg-[#09163B]/95 border border-amber-400/25 shadow-2xl overflow-hidden">
              {/* Board Header Chrome */}
              <div className="px-4 sm:px-5 py-3 bg-[#0D1E4F] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      shouldAutoScroll ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                    }`}
                  />
                  <span className="text-xs sm:text-sm font-extrabold text-white tracking-wide">
                    Live Scrolling Notice Feed
                  </span>
                  <span className="hidden sm:inline text-[11px] text-blue-200/75">
                    • Hover to pause • Click notice to open
                  </span>
                </div>

                {filteredNotices.length >= 3 && (
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/10 text-[11px] font-bold text-amber-300 transition-colors"
                  >
                    {paused ? (
                      <>
                        <Play className="w-3 h-3" /> Resume Scroll
                      </>
                    ) : (
                      <>
                        <Pause className="w-3 h-3" /> Pause Scroll
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Vertical Marquee Viewport */}
              <div
                className={`relative h-[370px] sm:h-[405px] ${
                  shouldAutoScroll
                    ? 'overflow-hidden lcs-marquee-group'
                    : 'overflow-y-auto'
                } ${paused ? 'lcs-marquee-paused' : ''}`}
              >
                {shouldAutoScroll ? (
                  <>
                    <div className="pointer-events-none absolute top-0 inset-x-0 h-7 bg-gradient-to-b from-[#09163B] to-transparent z-10" />
                    <div className="pointer-events-none absolute bottom-0 inset-x-0 h-8 bg-gradient-to-t from-[#09163B] to-transparent z-10" />

                    <div className="px-4 py-3">
                      <div
                        className="flex flex-col lcs-marquee-y"
                        style={
                          { '--marquee-duration': `${verticalDurationSec}s` } as React.CSSProperties
                        }
                      >
                        {[0, 1].map((halfIdx) => (
                          <div
                            key={halfIdx}
                            aria-hidden={halfIdx === 1}
                            className="flex flex-col gap-3 pb-3 shrink-0"
                          >
                            {verticalUnitItems.map(({ unitKey, isExtraCopy, notice }) =>
                              renderBoardItem(
                                notice,
                                `half-${halfIdx}-${unitKey}`,
                                halfIdx === 1 || isExtraCopy
                              )
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-4 space-y-3">
                    {filteredNotices.map((notice) => renderBoardItem(notice, 'static', false))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <NoticeDetailModal
        notice={selectedNotice}
        allNotices={notices}
        onClose={() => setSelectedNotice(null)}
        onSelectNotice={(n) => setSelectedNotice(n)}
        onViewAll={() => setShowAllModal(true)}
      />

      <AllNoticesModal
        open={showAllModal}
        notices={notices}
        onClose={() => setShowAllModal(false)}
        onSelectNotice={(n) => setSelectedNotice(n)}
      />
    </>
  );
}
