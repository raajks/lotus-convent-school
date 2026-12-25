import React, { useEffect, useState } from 'react';
import { BookOpen, Calendar, PlusCircle, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST, DEFAULT_SUBJECTS, SECTIONS } from '../../../lib/constants';
import { Homework, SubjectItem } from '../../../types';
import { ErpCardGridSkeleton } from '../../common/ErpSkeleton';

interface HomeworkManagerProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

export function HomeworkManager({ onToast }: HomeworkManagerProps) {
  const [items, setItems] = useState<Homework[]>([]);
  const [subjectOptions, setSubjectOptions] = useState<string[]>(DEFAULT_SUBJECTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    className: 'Class 8',
    section: 'A',
    subject: 'Mathematics',
    title: '',
    description: '',
    dueDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
  });

  const loadHomework = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ homework: Homework[] }>('/teacher/homework');
      setItems(res.homework);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load homework');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHomework();
    apiRequest<{ subjects: SubjectItem[] }>('/teacher/subjects')
      .then((res) => {
        if (res.subjects?.length) setSubjectOptions(res.subjects.map((s) => s.name));
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/teacher/homework', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      onToast('success', `Homework posted for ${form.className}-${form.section}.`);
      setForm({ ...form, title: '', description: '' });
      loadHomework();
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
      loadHomework();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Post New Homework */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
        <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2 mb-4">
          <PlusCircle className="w-5 h-5 text-[#F59E0B]" /> Post Daily Homework
        </h3>
        <form onSubmit={handleSubmit} className="space-y-3.5">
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Subject *</label>
              <select
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {subjectOptions.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Submission Due Date *</label>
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
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white font-bold text-sm shadow-sm"
          >
            {saving ? 'Publishing...' : 'Publish Homework to Student Portal'}
          </button>
        </form>
      </div>

      {/* Posted Homework Feed */}
      <div className="lg:col-span-7 space-y-3">
        <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 shadow-sm flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#1E3A8A] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#F59E0B]" /> Recent Homework Assignments ({items.length})
          </h3>
        </div>

        {loading ? (
          <ErpCardGridSkeleton cards={4} cols={1} />
        ) : (
          items.map((hw) => (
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
