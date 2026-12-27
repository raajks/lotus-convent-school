import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Calendar, Lock, PlusCircle, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { CLASS_LIST, DEFAULT_SUBJECTS, SECTIONS } from '../../../lib/constants';
import { AttendanceClassOption, Homework, SubjectItem } from '../../../types';
import { ErpCardGridSkeleton } from '../../common/ErpSkeleton';

interface HomeworkManagerProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

export function HomeworkManager({ onToast }: HomeworkManagerProps) {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';

  const [items, setItems] = useState<Homework[]>([]);
  const [allowedClasses, setAllowedClasses] = useState<AttendanceClassOption[]>(
    user?.allowedClasses || []
  );
  const [subjectOptions, setSubjectOptions] = useState<string[]>(
    isTeacher ? user?.allowedSubjects || [] : DEFAULT_SUBJECTS
  );
  const [listClassFilter, setListClassFilter] = useState('ALL');
  const [listSubjectFilter, setListSubjectFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    className: (isTeacher ? user?.allowedClasses?.[0]?.className : 'Class 8') || '',
    section: (isTeacher ? user?.allowedClasses?.[0]?.section : 'A') || 'A',
    subject: (isTeacher ? user?.allowedSubjects?.[0] : 'Mathematics') || '',
    title: '',
    description: '',
    dueDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
  });

  const loadHomework = useCallback(async () => {
    setLoading(true);
    try {
      const [hwRes, subRes] = await Promise.all([
        apiRequest<{
          homework: Homework[];
          allowedClasses?: AttendanceClassOption[];
          allowedSubjects?: string[];
        }>('/teacher/homework'),
        apiRequest<{
          subjects: SubjectItem[];
          allowedSubjects?: string[];
          allowedClasses?: AttendanceClassOption[];
        }>('/teacher/subjects'),
      ]);

      setItems(hwRes.homework || []);

      if (isTeacher) {
        const nextClasses =
          hwRes.allowedClasses || subRes.allowedClasses || user?.allowedClasses || [];
        const nextSubjects =
          subRes.allowedSubjects ||
          hwRes.allowedSubjects ||
          (subRes.subjects || []).map((s) => s.name) ||
          user?.allowedSubjects ||
          [];

        setAllowedClasses(nextClasses);
        setSubjectOptions(nextSubjects);

        setForm((prev) => {
          const validCls = nextClasses.some(
            (c) => c.className === prev.className && c.section === prev.section
          );
          const firstCls = nextClasses[0];
          const validSub = nextSubjects.some(
            (s) => s.toLowerCase() === prev.subject.toLowerCase()
          );
          return {
            ...prev,
            className: validCls ? prev.className : firstCls?.className || '',
            section: validCls ? prev.section : firstCls?.section || 'A',
            subject: validSub ? prev.subject : nextSubjects[0] || '',
          };
        });
      } else if (subRes.subjects?.length) {
        setSubjectOptions(subRes.subjects.map((s) => s.name));
      }
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load homework');
    } finally {
      setLoading(false);
    }
  }, [isTeacher, onToast, user?.allowedClasses, user?.allowedSubjects]);

  useEffect(() => {
    void loadHomework();
  }, [loadHomework]);

  const filteredItems = useMemo(() => {
    return items.filter((hw) => {
      if (listClassFilter !== 'ALL' && `${hw.className}-${hw.section}` !== listClassFilter) {
        return false;
      }
      if (
        listSubjectFilter !== 'ALL' &&
        hw.subject.toLowerCase() !== listSubjectFilter.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
  }, [items, listClassFilter, listSubjectFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.className || !form.subject) return;
    setSaving(true);
    try {
      await apiRequest('/teacher/homework', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      onToast('success', `Homework posted for ${form.className}-${form.section} (${form.subject}).`);
      setForm({ ...form, title: '', description: '' });
      void loadHomework();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to post homework');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/teacher/homework/${id}`, { method: 'DELETE' });
      onToast('success', 'Homework deleted.');
      void loadHomework();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  if (isTeacher && !loading && (allowedClasses.length === 0 || subjectOptions.length === 0)) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-2">
        <Lock className="w-8 h-8 text-amber-600 mx-auto" />
        <h3 className="font-extrabold text-amber-950 text-base">
          Homework Access Requires Assigned Class &amp; Subject
        </h3>
        <p className="text-xs sm:text-sm text-amber-800 max-w-md mx-auto">
          Please ask the Principal / Admin to assign at least one class and subject to your faculty profile before posting or viewing homework.
        </p>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Post New Homework */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
        <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2 mb-4">
          <PlusCircle className="w-5 h-5 text-[#F59E0B]" /> Post Daily Homework
        </h3>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {isTeacher ? (
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Assigned Class &amp; Section *
              </label>
              <select
                value={form.className ? `${form.className}-${form.section}` : ''}
                onChange={(e) => {
                  const chosen = allowedClasses.find((c) => c.label === e.target.value);
                  if (chosen) {
                    setForm({ ...form, className: chosen.className, section: chosen.section });
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 text-[#1E3A8A] text-sm font-extrabold"
              >
                {allowedClasses.map((c) => (
                  <option key={c.label} value={c.label}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Class *</label>
                <select
                  value={form.className}
                  onChange={(e) => setForm({ ...form, className: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {CLASS_LIST.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Section *</label>
                <select
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {SECTIONS.map((s) => (
                    <option key={s} value={s}>
                      Sec {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                {isTeacher ? 'Assigned Subject *' : 'Subject *'}
              </label>
              <select
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className={`w-full px-3 py-2 rounded-xl border text-sm font-bold ${
                  isTeacher
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-slate-300 bg-white text-slate-900'
                }`}
              >
                {subjectOptions.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Submission Due Date *
              </label>
              <input
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Topic / Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Chapter 4 Exercise 4.2 Q1-Q6"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Instructions *</label>
            <textarea
              rows={4}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Detailed homework instructions for students..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving || !form.className || !form.subject}
            className="w-full py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white font-bold text-sm shadow-sm disabled:opacity-60"
          >
            {saving ? 'Publishing...' : 'Publish Homework to Student Portal'}
          </button>
        </form>
      </div>

      {/* Posted Homework Feed */}
      <div className="lg:col-span-7 space-y-3">
        <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#1E3A8A] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#F59E0B]" /> My Subject Homework ({filteredItems.length})
          </h3>
          {isTeacher && (allowedClasses.length > 1 || subjectOptions.length > 1) && (
            <div className="flex flex-wrap gap-2">
              {allowedClasses.length > 1 && (
                <select
                  value={listClassFilter}
                  onChange={(e) => setListClassFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold bg-slate-50 text-[#1E3A8A]"
                >
                  <option value="ALL">All Assigned Classes</option>
                  {allowedClasses.map((c) => (
                    <option key={c.label} value={c.label}>
                      {c.label}
                    </option>
                  ))}
                </select>
              )}
              {subjectOptions.length > 1 && (
                <select
                  value={listSubjectFilter}
                  onChange={(e) => setListSubjectFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold bg-slate-50 text-emerald-800"
                >
                  <option value="ALL">All Assigned Subjects</option>
                  {subjectOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>

        {loading ? (
          <ErpCardGridSkeleton cards={4} cols={1} />
        ) : filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
            No homework posted yet for your assigned classes and subjects.
          </div>
        ) : (
          filteredItems.map((hw) => (
            <div
              key={hw._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A] text-xs font-bold">
                    {hw.className}-{hw.section}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
                    {hw.subject}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#E11D48]">
                    <Calendar className="w-3.5 h-3.5" /> Due: {hw.dueDate}
                  </span>
                </div>
                <h4 className="font-bold text-slate-900">{hw.title}</h4>
                <p className="text-sm text-slate-600 mt-1">{hw.description}</p>
                <p className="text-[11px] text-slate-400 mt-2">Assigned by {hw.teacherName}</p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(hw._id)}
                className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 shrink-0"
                title="Remove Homework"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
