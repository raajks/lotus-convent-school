import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Megaphone,
  Pin,
  Radio,
  Send,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { AdmissionEnquiry, Notice } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../common/Modal';

export interface LiveNotificationState {
  notices: Notice[];
  newEnquiries: AdmissionEnquiry[];
  unreadCount: number;
  liveAlert: Notice | null;
  dismissLiveAlert: () => void;
  markAllRead: () => void;
  refreshNow: () => Promise<void>;
}

export function useLiveNotifications(): LiveNotificationState {
  const { user } = useAuth();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [newEnquiries, setNewEnquiries] = useState<AdmissionEnquiry[]>([]);
  const [lastSeenMs, setLastSeenMs] = useState<number>(() => {
    const key = user ? `lcs_notif_seen_${user.id}` : 'lcs_notif_seen';
    const raw = localStorage.getItem(key);
    return raw ? Number(raw) || 0 : 0;
  });
  const [liveAlert, setLiveAlert] = useState<Notice | null>(null);
  const prevTopNoticeIdRef = useRef<string | null>(null);
  const hydratedRef = useRef(false);

  useEffect(() => {
    if (!user) return;
    const raw = localStorage.getItem(`lcs_notif_seen_${user.id}`);
    if (raw) {
      setLastSeenMs(Number(raw) || 0);
    } else {
      // First session on device: mark older items prior to session as read after brief baseline? Wait: keep newest 1-2 visible as unread only if created in last 24h
      const fallback = Date.now() - 24 * 60 * 60 * 1000;
      setLastSeenMs(fallback);
      localStorage.setItem(`lcs_notif_seen_${user.id}`, String(fallback));
    }
  }, [user]);

  const fetchFeed = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiRequest<{
        notices: Notice[];
        newEnquiries: AdmissionEnquiry[];
      }>('/notifications/feed', { silent: true });
      const incoming = res.notices || [];
      setNotices(incoming);
      setNewEnquiries(res.newEnquiries || []);

      const newest = incoming[0];
      if (newest) {
        if (hydratedRef.current && prevTopNoticeIdRef.current && prevTopNoticeIdRef.current !== newest._id) {
          setLiveAlert(newest);
          window.setTimeout(() => {
            setLiveAlert((cur) => (cur?._id === newest._id ? null : cur));
          }, 7000);
        }
        prevTopNoticeIdRef.current = newest._id;
      }
      hydratedRef.current = true;
    } catch {
      // Silent background sync
    }
  }, [user]);

  useEffect(() => {
    hydratedRef.current = false;
    prevTopNoticeIdRef.current = null;
    fetchFeed();

    const onRefresh = () => {
      void fetchFeed();
    };
    window.addEventListener('focus', onRefresh);
    window.addEventListener('lcs-notifications-refresh', onRefresh);

    const timer = window.setInterval(() => {
      void fetchFeed();
    }, 5000);

    return () => {
      window.removeEventListener('focus', onRefresh);
      window.removeEventListener('lcs-notifications-refresh', onRefresh);
      window.clearInterval(timer);
    };
  }, [fetchFeed]);

  const markAllRead = useCallback(() => {
    const now = Date.now();
    setLastSeenMs(now);
    if (user) {
      localStorage.setItem(`lcs_notif_seen_${user.id}`, String(now));
    }
    setLiveAlert(null);
  }, [user]);

  const unreadCount = useMemo(() => {
    const noticeUnread = notices.filter((n) => new Date(n.createdAt).getTime() > lastSeenMs).length;
    const enquiryUnread = newEnquiries.filter((e) => new Date(e.createdAt).getTime() > lastSeenMs).length;
    return noticeUnread + enquiryUnread;
  }, [lastSeenMs, newEnquiries, notices]);

  return {
    notices,
    newEnquiries,
    unreadCount,
    liveAlert,
    dismissLiveAlert: () => setLiveAlert(null),
    markAllRead,
    refreshNow: fetchFeed,
  };
}

export function ErpNotificationBell({
  state,
  darkTrigger = false,
  onSelectTab,
}: {
  state: LiveNotificationState;
  darkTrigger?: boolean;
  onSelectTab?: (tabId: string) => void;
}) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  const [bTitle, setBTitle] = useState('');
  const [bContent, setBContent] = useState('');
  const [bAudience, setBAudience] = useState<'All' | 'Teachers' | 'Students' | 'Parents'>('All');
  const [bPriority, setBPriority] = useState<'Normal' | 'Important' | 'Urgent'>('Important');
  const [bCategory, setBCategory] = useState<'Circular' | 'General' | 'Exam' | 'Holiday' | 'Event'>('Circular');
  const [bPinned, setBPinned] = useState(true);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isPrincipal = user?.role === 'admin';

  const handleQuickBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim() || !bContent.trim()) return;
    setSending(true);
    setFeedback('');
    try {
      const res = await apiRequest<{ message: string }>('/admin/notices', {
        method: 'POST',
        body: JSON.stringify({
          title: bTitle.trim(),
          content: bContent.trim(),
          category: bCategory,
          targetAudience: bAudience,
          priority: bPriority,
          isBroadcast: true,
          isPinned: bPinned,
          eventDate: new Date().toISOString().slice(0, 10),
        }),
      });
      setFeedback(res.message);
      setBTitle('');
      setBContent('');
      window.dispatchEvent(new Event('lcs-notifications-refresh'));
      await state.refreshNow();
      window.setTimeout(() => {
        setBroadcastOpen(false);
        setFeedback('');
      }, 900);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to send broadcast');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="relative" ref={wrapRef}>
        <div className="flex items-center gap-2">
          {isPrincipal && !darkTrigger && (
            <button
              type="button"
              onClick={() => setBroadcastOpen(true)}
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 hover:bg-amber-100 text-[#0F2152] border border-amber-300 text-xs font-extrabold transition-colors"
              title="Send Broadcast or Faculty-Only Message"
            >
              <Megaphone className="w-3.5 h-3.5 text-[#D97706]" />
              <span>Quick Broadcast</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Real-Time Notifications"
            className={`relative p-2 rounded-full transition-colors ${
              darkTrigger
                ? 'bg-white/10 hover:bg-white/20 text-white'
                : 'bg-slate-100 hover:bg-blue-50 text-[#1E3A8A] border border-slate-200'
            }`}
          >
            <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
            {state.unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E11D48] text-white text-[10px] font-extrabold flex items-center justify-center shadow animate-pulse">
                {state.unreadCount > 9 ? '9+' : state.unreadCount}
              </span>
            )}
          </button>
        </div>

        {open && (
          <div className="no-print absolute right-0 mt-2.5 w-[21rem] sm:w-[25rem] max-w-[92vw] bg-white rounded-2xl border border-slate-200 shadow-2xl z-50 overflow-hidden">
            <div className="px-4 py-3 bg-[#0F2152] text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
                <div>
                  <div className="text-xs font-extrabold tracking-wide">Real-Time Notifications</div>
                  <div className="text-[10px] text-blue-200">
                    Auto-syncing live • {user?.role === 'teacher' ? 'Faculty & School Alerts' : 'Campus Feed'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {state.unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={state.markAllRead}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[10px] font-bold text-amber-300"
                  >
                    <CheckCheck className="w-3 h-3" /> Read all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1 rounded-lg hover:bg-white/15"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {isPrincipal && (
              <div className="px-3.5 py-2.5 bg-amber-50/80 border-b border-amber-200/80 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-amber-900">
                  Send instant Broadcast or Faculty msg
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setBroadcastOpen(true);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1E3A8A] text-white text-[11px] font-extrabold hover:bg-[#0F2152]"
                >
                  <Send className="w-3 h-3 text-[#F59E0B]" /> Broadcast
                </button>
              </div>
            )}

            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
              {state.newEnquiries.length > 0 && (
                <div className="p-3 bg-rose-50/60 space-y-2">
                  <div className="text-[11px] font-extrabold text-[#E11D48] flex items-center gap-1.5 uppercase tracking-wide">
                    <UserPlus className="w-3.5 h-3.5" /> New Admission Enquiries ({state.newEnquiries.length})
                  </div>
                  {state.newEnquiries.slice(0, 3).map((enq) => (
                    <button
                      key={enq._id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        if (onSelectTab) onSelectTab('enquiries');
                      }}
                      className="w-full text-left p-2 rounded-xl bg-white border border-rose-200 hover:border-rose-300 text-xs transition-colors"
                    >
                      <div className="font-extrabold text-slate-900">
                        {enq.studentName} ({enq.applyingClass})
                      </div>
                      <div className="text-[11px] text-slate-600">
                        Parent: {enq.parentName} • {enq.phone}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {state.notices.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No live notifications right now.
                </div>
              ) : (
                state.notices.slice(0, 12).map((n) => (
                  <div key={n._id} className="p-3.5 hover:bg-slate-50/80 transition-colors">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          n.targetAudience === 'Teachers'
                            ? 'bg-purple-100 text-purple-800'
                            : n.isBroadcast
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-blue-50 text-[#1E3A8A]'
                        }`}
                      >
                        {n.targetAudience === 'Teachers' ? 'Teachers Only' : n.targetAudience}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                        {n.senderRole === 'teacher' ? 'Teacher' : 'Principal'}
                      </span>
                      {n.priority === 'Urgent' && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-[#E11D48] text-[10px] font-extrabold">
                          Urgent
                        </span>
                      )}
                      {n.isPinned && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700">
                          <Pin className="w-2.5 h-2.5" /> Pinned
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-extrabold text-slate-900">{n.title}</div>
                    <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{n.content}</p>
                    <div className="text-[10px] text-slate-400 mt-1">
                      {n.createdBy} • {new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {onSelectTab && (isPrincipal || user?.role === 'teacher' || user?.role === 'director') && (
              <div className="p-2.5 bg-slate-50 border-t border-slate-200 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onSelectTab(isPrincipal ? 'content' : 'notices');
                  }}
                  className="text-xs font-extrabold text-[#1E3A8A] hover:underline"
                >
                  {isPrincipal
                    ? 'Open Full Broadcast, Notices & Gallery Manager →'
                    : 'Open Full Notice Board & Messages →'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Principal Quick Broadcast / Faculty-Only Message Modal */}
      <Modal
        open={broadcastOpen}
        title="Principal Real-Time Broadcast & Faculty Message"
        onClose={() => setBroadcastOpen(false)}
      >
        <form onSubmit={handleQuickBroadcast} className="space-y-4">
          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
              {feedback}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">Target Audience *</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  { val: 'All', label: 'Broadcast All', icon: <Megaphone className="w-3.5 h-3.5" /> },
                  { val: 'Teachers', label: 'Faculty Only', icon: <Users className="w-3.5 h-3.5" /> },
                  { val: 'Parents', label: 'Parents', icon: <Sparkles className="w-3.5 h-3.5" /> },
                  { val: 'Students', label: 'Students', icon: <Users className="w-3.5 h-3.5" /> },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setBAudience(opt.val)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border text-xs font-bold transition-colors ${
                    bAudience === opt.val
                      ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {bAudience === 'Teachers'
                ? 'Private faculty circular — visible only on Teacher, Principal & Director notification bells.'
                : 'Appears immediately on top notification bells across selected school portals.'}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Message Title *</label>
              <input
                type="text"
                required
                value={bTitle}
                onChange={(e) => setBTitle(e.target.value)}
                placeholder={
                  bAudience === 'Teachers'
                    ? 'e.g., Urgent Staff Meeting at 2:30 PM'
                    : 'e.g., School PTM / Holiday Circular'
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Priority</label>
                <select
                  value={bPriority}
                  onChange={(e) => setBPriority(e.target.value as 'Normal' | 'Important' | 'Urgent')}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Normal">Normal</option>
                  <option value="Important">Important</option>
                  <option value="Urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Category</label>
                <select
                  value={bCategory}
                  onChange={(e) =>
                    setBCategory(e.target.value as 'Circular' | 'General' | 'Exam' | 'Holiday' | 'Event')
                  }
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Circular">Circular</option>
                  <option value="General">General</option>
                  <option value="Exam">Exam</option>
                  <option value="Holiday">Holiday</option>
                  <option value="Event">Event</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Message Content *</label>
            <textarea
              rows={4}
              required
              value={bContent}
              onChange={(e) => setBContent(e.target.value)}
              placeholder="Write your real-time circular or faculty instruction..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={bPinned}
              onChange={(e) => setBPinned(e.target.checked)}
              className="w-4 h-4 accent-[#1E3A8A]"
            />
            <span>Pin to top of Notification Feed</span>
          </label>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setBroadcastOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-xs font-extrabold disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>{sending ? 'Sending...' : 'Send Live Notification'}</span>
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}

export function LiveNotificationBanner({
  notice,
  onDismiss,
}: {
  notice: Notice | null;
  onDismiss: () => void;
}) {
  if (!notice) return null;

  return (
    <div className="no-print fixed top-20 right-4 z-[65] max-w-sm w-[calc(100vw-2rem)] lcs-slide-in-right">
      <div className="rounded-2xl bg-[#0F2152] text-white border-2 border-[#F59E0B] shadow-2xl p-4 flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
          <Megaphone className="w-5 h-5 animate-bounce" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
              Live • {notice.senderRole === 'teacher' ? 'Teacher Message' : 'Principal'}{' '}
              ({notice.targetAudience === 'Teachers' ? 'Teachers Only' : notice.targetAudience})
            </span>
            <button type="button" onClick={onDismiss} className="p-0.5 text-slate-300 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-xs font-extrabold text-white mt-0.5 truncate">{notice.title}</p>
          <p className="text-[11px] text-slate-200 line-clamp-2 mt-0.5">{notice.content}</p>
        </div>
      </div>
    </div>
  );
}
