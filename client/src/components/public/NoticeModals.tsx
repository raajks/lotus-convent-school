import { CalendarDays, ChevronLeft, ChevronRight, Pin, UserCheck, Users } from 'lucide-react';
import { Notice } from '../../types';
import { Modal } from '../common/Modal';

export const NOTICE_CATEGORY_STYLES: Record<
  Notice['category'],
  { darkBadge: string; lightBadge: string }
> = {
  General: {
    darkBadge: 'bg-blue-400/20 text-blue-200 border border-blue-300/30',
    lightBadge: 'bg-blue-50 text-[#1E3A8A] border border-blue-200',
  },
  Circular: {
    darkBadge: 'bg-amber-400/20 text-amber-200 border border-amber-300/35',
    lightBadge: 'bg-amber-50 text-amber-800 border border-amber-200',
  },
  Exam: {
    darkBadge: 'bg-rose-400/20 text-rose-200 border border-rose-300/35',
    lightBadge: 'bg-rose-50 text-[#E11D48] border border-rose-200',
  },
  Event: {
    darkBadge: 'bg-emerald-400/20 text-emerald-200 border border-emerald-300/35',
    lightBadge: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  },
  Holiday: {
    darkBadge: 'bg-purple-400/20 text-purple-200 border border-purple-300/35',
    lightBadge: 'bg-purple-50 text-purple-700 border border-purple-200',
  },
};

const MONTHS_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function parseSafeDate(value?: string): Date | null {
  if (!value) return null;
  const trimmed = value.trim();
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (ymd) {
    return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function getNoticeDateParts(notice: Notice) {
  const eventParsed = parseSafeDate(notice.eventDate);
  const createdParsed = parseSafeDate(notice.createdAt) || new Date();
  const displayDate = eventParsed || createdParsed;

  const day = String(displayDate.getDate()).padStart(2, '0');
  const month = MONTHS_SHORT[displayDate.getMonth()] || 'CIR';
  const year = String(displayDate.getFullYear());

  const fullLabel = notice.eventDate?.trim()
    ? eventParsed
      ? eventParsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
      : notice.eventDate.trim()
    : createdParsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  return {
    day,
    month,
    year,
    shortLabel: `${day} ${month}`,
    fullLabel,
  };
}

interface NoticeDetailModalProps {
  notice: Notice | null;
  allNotices: Notice[];
  onClose: () => void;
  onSelectNotice: (notice: Notice) => void;
  onViewAll: () => void;
}

export function NoticeDetailModal({
  notice,
  allNotices,
  onClose,
  onSelectNotice,
  onViewAll,
}: NoticeDetailModalProps) {
  if (!notice) return null;

  const dateInfo = getNoticeDateParts(notice);
  const catStyle = NOTICE_CATEGORY_STYLES[notice.category] || NOTICE_CATEGORY_STYLES.General;
  const currentIdx = allNotices.findIndex((n) => n._id === notice._id);
  const prevNotice = currentIdx > 0 ? allNotices[currentIdx - 1] : null;
  const nextNotice = currentIdx >= 0 && currentIdx < allNotices.length - 1 ? allNotices[currentIdx + 1] : null;

  return (
    <Modal open={Boolean(notice)} title="Official School Notice & Circular" onClose={onClose} maxWidth="max-w-xl">
      <div className="space-y-5">
        <div className="rounded-xl bg-[#0F2152] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2 border border-amber-400/30">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Lotus Convent School • Bambawar, Greater Noida
            </p>
            <p className="text-xs text-blue-100 mt-0.5">Session 2026-27 Circular Desk</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 bg-white/10 px-3 py-1 rounded-lg">
            <CalendarDays className="w-3.5 h-3.5" />
            {dateInfo.fullLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${catStyle.lightBadge}`}>
            {notice.category}
          </span>
          {notice.isPinned && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E11D48] text-white">
              <Pin className="w-3 h-3" /> Pinned Notice
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            <Users className="w-3 h-3 text-[#1E3A8A]" /> Audience: {notice.targetAudience}
          </span>
        </div>

        <div>
          <h4 className="text-lg sm:text-xl font-extrabold text-[#1E3A8A] leading-snug">
            {notice.title}
          </h4>
          <p className="mt-3 text-sm sm:text-[15px] text-slate-700 leading-relaxed whitespace-pre-line">
            {notice.content}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <UserCheck className="w-4 h-4 text-[#F59E0B]" />
            Issued By: {notice.createdBy}
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onViewAll();
            }}
            className="font-bold text-[#1E3A8A] hover:text-[#D97706] underline underline-offset-2"
          >
            View All Circulars ({allNotices.length})
          </button>
        </div>

        {allNotices.length > 1 && (
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={!prevNotice}
              onClick={() => prevNotice && onSelectNotice(prevNotice)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            <span className="text-xs text-slate-400 font-semibold">
              {currentIdx + 1} of {allNotices.length}
            </span>
            <button
              type="button"
              disabled={!nextNotice}
              onClick={() => nextNotice && onSelectNotice(nextNotice)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}

interface AllNoticesModalProps {
  open: boolean;
  notices: Notice[];
  onClose: () => void;
  onSelectNotice: (notice: Notice) => void;
}

export function AllNoticesModal({
  open,
  notices,
  onClose,
  onSelectNotice,
}: AllNoticesModalProps) {
  return (
    <Modal open={open} title={`All School Notices & Circulars (${notices.length})`} onClose={onClose} maxWidth="max-w-2xl">
      <div className="space-y-3">
        {notices.map((notice) => {
          const dateInfo = getNoticeDateParts(notice);
          const catStyle = NOTICE_CATEGORY_STYLES[notice.category] || NOTICE_CATEGORY_STYLES.General;
          return (
            <button
              key={notice._id}
              type="button"
              onClick={() => {
                onClose();
                onSelectNotice(notice);
              }}
              className="w-full text-left rounded-xl border border-slate-200 hover:border-[#1E3A8A] bg-white hover:bg-blue-50/40 p-4 transition-all flex items-start gap-3.5 group"
            >
              <div className="shrink-0 w-12 rounded-xl bg-[#0F2152] text-white text-center py-1.5 border border-amber-400/40">
                <div className="text-base font-extrabold leading-tight text-amber-300">{dateInfo.day}</div>
                <div className="text-[10px] font-bold tracking-wider uppercase text-blue-100">{dateInfo.month}</div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${catStyle.lightBadge}`}>
                    {notice.category}
                  </span>
                  {notice.isPinned && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#E11D48]">
                      <Pin className="w-3 h-3" /> Pinned
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400 ml-auto">{dateInfo.fullLabel}</span>
                </div>
                <h4 className="font-bold text-sm text-[#1E3A8A] group-hover:text-[#0F2152] leading-snug">
                  {notice.title}
                </h4>
                <p className="mt-1 text-xs text-slate-600 line-clamp-2">{notice.content}</p>
              </div>
            </button>
          );
        })}
      </div>
    </Modal>
  );
}
