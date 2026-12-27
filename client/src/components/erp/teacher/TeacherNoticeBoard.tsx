import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Lock, Megaphone, Pin, Send, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { CLASS_LIST, SECTIONS } from '../../../lib/constants';
import { AttendanceClassOption, Notice } from '../../../types';
import { ErpCardGridSkeleton } from '../../common/ErpSkeleton';

interface TeacherNoticeBoardProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

export function TeacherNoticeBoard({ onToast }: TeacherNoticeBoardProps) {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';

  const [subTab, setSubTab] = useState<'faculty' | 'studentMessages'>('faculty');
  const [facultyNotices, setFacultyNotices] = useState<Notice[]>([]);
  const [studentNotices, setStudentNotices] = useState<Notice[]>([]);
  const [allowedClasses, setAllowedClasses] = useState<AttendanceClassOption[]>(
    user?.allowedClasses || []
  );
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetAudience, setTargetAudience] = useState<'Students' | 'Parents' | 'All'>('Students');
  const [targetClass, setTargetClass] = useState(
    isTeacher
      ? user?.allowedClasses?.length === 1
        ? user.allowedClasses[0].label
        : 'All My Classes'
      : 'All Classes'
  );
  const [priority, setPriority] = useState<'Normal' | 'Important' | 'Urgent'>('Normal');

  const loadNotices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{
        facultyNotices: Notice[];
        studentNotices: Notice[];
        allowedClasses?: AttendanceClassOption[];
      }>('/teacher/notices');
      setFacultyNotices(res.facultyNotices || []);
      setStudentNotices(res.studentNotices || []);
      if (isTeacher) {
        const nextAllowed = res.allowedClasses || user?.allowedClasses || [];
        setAllowedClasses(nextAllowed);
        if (nextAllowed.length === 1) {
          setTargetClass(nextAllowed[0].label);
        }
      }
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load notices');
    } finally {
      setLoading(false);
    }
  }, [isTeacher, onToast, user?.allowedClasses]);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  const handleSendStudentNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSending(true);
    try {
      const res = await apiRequest<{ message: string }>('/teacher/notices', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          targetAudience,
          targetClass:
            targetClass === 'All Classes' || targetClass === 'All My Classes' ? '' : targetClass,
          priority,
        }),
      });
      onToast('success', res.message);
      setTitle('');
      setContent('');
      window.dispatchEvent(new Event('lcs-notifications-refresh'));
      await loadNotices();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to send notice');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this notice message?')) return;
    try {
      const res = await apiRequest<{ message: string }>(`/teacher/notices/${id}`, {
        method: 'DELETE',
      });
      onToast('success', res.message);
      window.dispatchEvent(new Event('lcs-notifications-refresh'));
      await loadNotices();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('faculty')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold ${
              subTab === 'faculty'
                ? 'bg-[#1E3A8A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Bell className="w-4 h-4 text-[#F59E0B]" />
            <span>Principal &amp; Faculty Circulars ({facultyNotices.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('studentMessages')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold ${
              subTab === 'studentMessages'
                ? 'bg-[#1E3A8A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Megaphone className="w-4 h-4 text-[#F59E0B]" />
            <span>My Class Messages ({studentNotices.length})</span>
          </button>
        </div>
      </div>

      {loading ? (
        <ErpCardGridSkeleton cards={4} cols={2} />
      ) : subTab === 'faculty' ? (
        <div className="grid md:grid-cols-2 gap-4">
          {facultyNotices.length === 0 ? (
            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
              No circulars posted for teachers right now.
            </div>
          ) : (
            facultyNotices.map((n) => (
              <div
                key={n._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      n.targetAudience === 'Teachers'
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-blue-50 text-[#1E3A8A]'
                    }`}
                  >
                    {n.targetAudience === 'Teachers' ? 'Faculty Only' : 'All Staff & School'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                    From Principal
                  </span>
                  {n.priority && n.priority !== 'Normal' && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-[#E11D48] text-[10px] font-extrabold">
                      {n.priority}
                    </span>
                  )}
                  {n.isPinned && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E11D48]">
                      <Pin className="w-3 h-3" /> Pinned
                    </span>
                  )}
                </div>
                <h4 className="font-extrabold text-slate-900">{n.title}</h4>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{n.content}</p>
                <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                  {n.createdBy} • {new Date(n.createdAt).toLocaleString('en-IN')}
                </div>
              </div>
            ))
          )}
        </div>
      ) : isTeacher && allowedClasses.length === 0 ? (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-2">
          <Lock className="w-8 h-8 text-amber-600 mx-auto" />
          <h3 className="font-extrabold text-amber-950 text-base">No Classes Assigned</h3>
          <p className="text-xs sm:text-sm text-amber-800 max-w-md mx-auto">
            Assign at least one class in your faculty profile (via Principal Office) before messaging students or parents.
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSendStudentNotice}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4 h-fit"
          >
            <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#F59E0B]" />
              <span>Send Message to Assigned Class</span>
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Bring Geometry Box Tomorrow"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Audience</label>
                <select
                  value={targetAudience}
                  onChange={(e) =>
                    setTargetAudience(e.target.value as 'Students' | 'Parents' | 'All')
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option value="Students">Students</option>
                  <option value="Parents">Parents</option>
                  <option value="All">Students &amp; Parents</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Assigned Class Scope</label>
                {isTeacher ? (
                  allowedClasses.length === 1 ? (
                    <div className="inline-flex w-full items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 text-[#1E3A8A] text-xs font-extrabold">
                      <Lock className="w-3.5 h-3.5 text-[#F59E0B]" />
                      <span>{allowedClasses[0].label}</span>
                    </div>
                  ) : (
                    <select
                      value={targetClass}
                      onChange={(e) => setTargetClass(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white font-bold"
                    >
                      <option value="All My Classes">All My Assigned Classes</option>
                      {allowedClasses.map((c) => (
                        <option key={c.label} value={c.label}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  )
                ) : (
                  <select
                    value={targetClass}
                    onChange={(e) => setTargetClass(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="All Classes">All Classes</option>
                    {CLASS_LIST.flatMap((c) => SECTIONS.map((s) => `${c}-${s}`)).map((label) => (
                      <option key={label} value={label}>
                        {label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'Normal' | 'Important' | 'Urgent')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Normal">Normal</option>
                <option value="Important">Important</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Message *</label>
              <textarea
                rows={4}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write a clear notice for students and parents..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white font-bold text-sm"
            >
              <Send className="w-4 h-4 text-[#F59E0B]" />
              <span>{sending ? 'Sending...' : 'Send Live Message'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {studentNotices.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
                No class messages posted by you yet.
              </div>
            ) : (
              studentNotices.map((n) => (
                <div
                  key={n._id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A] text-[11px] font-bold">
                        {n.targetAudience}
                      </span>
                      {n.targetClass && (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                          {n.targetClass}
                        </span>
                      )}
                      {n.priority && n.priority !== 'Normal' && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-[#E11D48] text-[10px] font-extrabold">
                          {n.priority}
                        </span>
                      )}
                    </div>
                    <h4 className="font-bold text-slate-900">{n.title}</h4>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1">{n.content}</p>
                    <div className="text-[11px] text-slate-400 mt-1.5">
                      Sent by {n.createdBy} • {new Date(n.createdAt).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(n._id)}
                    className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete Message"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
