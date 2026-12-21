import React, { useState } from 'react';
import { ListFilter, Megaphone, Pause, Pin, Play } from 'lucide-react';
import { Notice } from '../../types';
import {
  AllNoticesModal,
  getNoticeDateParts,
  NOTICE_CATEGORY_STYLES,
  NoticeDetailModal,
} from './NoticeModals';

interface TopNoticeMarqueeProps {
  notices: Notice[];
}

export function TopNoticeMarquee({ notices }: TopNoticeMarqueeProps) {
  const [paused, setPaused] = useState(false);
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  const [showAllModal, setShowAllModal] = useState(false);

  if (!notices || notices.length === 0) return null;

  const repeatCount = Math.max(1, Math.ceil(6 / notices.length));
  const unitItems = Array.from({ length: repeatCount }, (_, rIdx) =>
    notices.map((notice) => ({
      key: `${rIdx}-${notice._id}`,
      notice,
    }))
  ).flat();

  const durationSec = Math.max(28, Math.round(unitItems.length * 7.5));

  return (
    <>
      <div
        className={`no-print bg-[#0A1944] text-white border-b border-amber-400/25 ${
          paused ? 'lcs-marquee-paused' : ''
        }`}
        aria-label="Latest School Notices Ticker"
      >
        <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 h-10 flex items-center gap-2 sm:gap-3">
          {/* Left Anchor Label */}
          <button
            type="button"
            onClick={() => setShowAllModal(true)}
            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-md bg-gradient-to-r from-[#F59E0B] to-amber-400 hover:brightness-105 text-[#0F2152] text-[11px] font-extrabold tracking-wide uppercase shadow-sm transition-all"
            title="View all school notices"
          >
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#E11D48] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E11D48]" />
            </span>
            <Megaphone className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Notices</span>
            <span className="hidden sm:inline">Latest Notices</span>
          </button>

          {/* Scrolling Track */}
          <div className="flex-1 min-w-0 relative overflow-hidden lcs-marquee-group py-1">
            <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-[#0A1944] to-transparent z-10" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-[#0A1944] to-transparent z-10" />

            <div
              className="flex w-max items-center lcs-marquee-x"
              style={{ '--marquee-duration': `${durationSec}s` } as React.CSSProperties}
            >
              {[0, 1].map((halfIdx) => (
                <div
                  key={halfIdx}
                  aria-hidden={halfIdx === 1}
                  className="flex items-center shrink-0 gap-6 pr-6"
                >
                  {unitItems.map(({ key, notice }) => {
                    const dateInfo = getNoticeDateParts(notice);
                    const catStyle =
                      NOTICE_CATEGORY_STYLES[notice.category] || NOTICE_CATEGORY_STYLES.General;

                    return (
                      <div key={`${halfIdx}-${key}`} className="inline-flex items-center gap-5 shrink-0">
                        <button
                          type="button"
                          tabIndex={halfIdx === 1 ? -1 : undefined}
                          onClick={() => setSelectedNotice(notice)}
                          className="group inline-flex items-center gap-2 text-left focus:outline-none"
                        >
                          {notice.isPinned && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#E11D48] text-white text-[10px] font-extrabold uppercase tracking-wider">
                              <Pin className="w-2.5 h-2.5" />
                              New
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${catStyle.darkBadge}`}
                          >
                            {notice.category}
                          </span>
                          <span className="text-xs sm:text-[13px] font-semibold text-white group-hover:text-amber-300 transition-colors whitespace-nowrap">
                            {notice.title}
                          </span>
                          <span className="text-[11px] font-medium text-blue-200/75 whitespace-nowrap">
                            ({dateInfo.shortLabel})
                          </span>
                        </button>
                        <span className="text-amber-400/50 text-xs select-none" aria-hidden="true">
                          ◆
                        </span>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Right Controls */}
          <div className="shrink-0 flex items-center gap-1.5 pl-2 border-l border-white/15">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-amber-300 transition-colors"
              aria-label={paused ? 'Resume notice scrolling' : 'Pause notice scrolling'}
              title={paused ? 'Resume marquee' : 'Pause marquee'}
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => setShowAllModal(true)}
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-100 hover:text-amber-300 transition-colors"
              title="Browse all circulars"
            >
              <ListFilter className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">All</span>
              <span className="text-amber-300">({notices.length})</span>
            </button>
          </div>
        </div>
      </div>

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
