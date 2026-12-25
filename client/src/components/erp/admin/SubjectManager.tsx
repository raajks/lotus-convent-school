import React, { useCallback, useEffect, useState } from 'react';
import { BookMarked, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST } from '../../../lib/constants';
import { SubjectItem, Teacher } from '../../../types';
import { ErpCardGridSkeleton } from '../../common/ErpSkeleton';
import { Modal } from '../../common/Modal';
import { ProfileAvatar } from '../../common/ProfileAvatar';

interface SubjectManagerProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

const CATEGORIES = ['Core', 'Language', 'Science & Math', 'Co-Curricular', 'Activity'] as const;

export function SubjectManager({ onToast }: SubjectManagerProps) {
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState<SubjectItem['category']>('Core');
  const [defaultMaxMarks, setDefaultMaxMarks] = useState(100);
  const [description, setDescription] = useState('');
  const [applicableClasses, setApplicableClasses] = useState<string[]>([...CLASS_LIST]);
  const [assignedTeacherIds, setAssignedTeacherIds] = useState<string[]>([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ subjects: SubjectItem[]; teachers: Teacher[] }>('/admin/subjects');
      setSubjects(res.subjects);
      setTeachers(res.teachers);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load subjects');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAdd = () => {
    setEditingId(null);
    setName('');
    setCode('');
    setCategory('Core');
    setDefaultMaxMarks(100);
    setDescription('');
    setApplicableClasses([...CLASS_LIST]);
    setAssignedTeacherIds([]);
    setModalOpen(true);
  };

  const openEdit = (sub: SubjectItem) => {
    setEditingId(sub._id);
    setName(sub.name);
    setCode(sub.code);
    setCategory(sub.category);
    setDefaultMaxMarks(sub.defaultMaxMarks || 100);
    setDescription(sub.description || '');
    setApplicableClasses(sub.applicableClasses?.length ? sub.applicableClasses : [...CLASS_LIST]);
    setAssignedTeacherIds(
      (sub.assignedTeacherIds || []).map((t) => (typeof t === 'string' ? t : t._id))
    );
    setModalOpen(true);
  };

  const toggleClass = (cls: string) => {
    setApplicableClasses((prev) =>
      prev.includes(cls) ? (prev.length > 1 ? prev.filter((c) => c !== cls) : prev) : [...prev, cls]
    );
  };

  const toggleTeacher = (tid: string) => {
    setAssignedTeacherIds((prev) =>
      prev.includes(tid) ? prev.filter((id) => id !== tid) : [...prev, tid]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onToast('error', 'Subject name is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        category,
        defaultMaxMarks: Number(defaultMaxMarks) || 100,
        description: description.trim(),
        applicableClasses,
        assignedTeacherIds,
      };
      if (editingId) {
        const res = await apiRequest<{ message: string }>(`/admin/subjects/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        onToast('success', res.message);
      } else {
        const res = await apiRequest<{ message: string }>('/admin/subjects', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        onToast('success', res.message);
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save subject');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (sub: SubjectItem) => {
    if (!window.confirm(`Delete subject "${sub.name}"? This also removes its automatic teacher tag.`)) return;
    try {
      const res = await apiRequest<{ message: string }>(`/admin/subjects/${sub._id}`, {
        method: 'DELETE',
      });
      onToast('success', res.message);
      loadData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to delete subject');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-[#F59E0B]" />
            <span>Master Subjects &amp; Teacher Assignment ({subjects.length})</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Create school subjects, pick applicable classes (Nursery–Class 8), and assign teachers directly — syncs live across Timetables, Homework &amp; Marks.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-sm font-bold shadow-sm"
        >
          <Plus className="w-4 h-4 text-[#F59E0B]" />
          <span>Add New Subject</span>
        </button>
      </div>

      {loading ? (
        <ErpCardGridSkeleton cards={6} cols={3} />
      ) : subjects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
          No subjects configured yet. Click &quot;Add New Subject&quot; above.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {subjects.map((sub) => {
            const assignedList = (sub.assignedTeacherIds || []).map((item) =>
              typeof item === 'string'
                ? teachers.find((t) => t._id === item)
                : item
            ).filter(Boolean);

            return (
              <div
                key={sub._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#0F2152] text-amber-300 text-[11px] font-extrabold tracking-wider">
                          {sub.code}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A] text-[11px] font-bold">
                          {sub.category}
                        </span>
                      </div>
                      <h4 className="text-lg font-extrabold text-slate-900 mt-1.5">{sub.name}</h4>
                      <p className="text-[11px] text-slate-500">Max Marks Default: {sub.defaultMaxMarks}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(sub)}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-[#1E3A8A]"
                        title="Edit Subject / Assign Teachers"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(sub)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete Subject"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {sub.description && (
                    <p className="text-xs text-slate-600 line-clamp-2">{sub.description}</p>
                  )}

                  <div>
                    <div className="text-[11px] font-bold text-slate-500 mb-1">Applicable Classes:</div>
                    <div className="flex flex-wrap gap-1">
                      {sub.applicableClasses.length === CLASS_LIST.length ? (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                          All Classes (Nursery – Class 8)
                        </span>
                      ) : (
                        sub.applicableClasses.map((cls) => (
                          <span key={cls} className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            {cls}
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100">
                    <div className="text-[11px] font-bold text-[#1E3A8A] flex items-center gap-1.5 mb-2">
                      <Users className="w-3.5 h-3.5 text-[#F59E0B]" />
                      Assigned Teachers ({assignedList.length})
                    </div>
                    {assignedList.length === 0 ? (
                      <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-2.5 py-1.5">
                        No teacher assigned yet — click Edit to assign faculty.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {assignedList.map((t) =>
                          t ? (
                            <span
                              key={t._id}
                              className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-bold text-[#1E3A8A]"
                            >
                              <ProfileAvatar name={t.name} photo={t.profilePhoto} size="xs" />
                              <span>{t.name}</span>
                            </span>
                          ) : null
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openEdit(sub)}
                  className="w-full py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[#0F2152] font-extrabold text-xs transition-colors"
                >
                  Edit Subject &amp; Assign Teachers
                </button>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? `Edit Subject — ${name}` : 'Add New School Subject'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Subject Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Sanskrit, Moral Science"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Subject Code</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="Auto if blank (e.g. SKT)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SubjectItem['category'])}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Default Max Marks</label>
              <input
                type="number"
                min={10}
                max={500}
                value={defaultMaxMarks}
                onChange={(e) => setDefaultMaxMarks(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Description / Syllabus Notes</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional note for faculty & report cards"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-600">Applicable Classes</label>
              <button
                type="button"
                onClick={() => setApplicableClasses([...CLASS_LIST])}
                className="text-[11px] font-bold text-[#1E3A8A] hover:underline"
              >
                Select All Classes
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {CLASS_LIST.map((cls) => {
                const active = applicableClasses.includes(cls);
                return (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => toggleClass(cls)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      active
                        ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white'
                        : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {cls}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              Assign Teachers to This Subject (Auto-Syncs Faculty Profiles)
            </label>
            <div className="max-h-48 overflow-y-auto grid sm:grid-cols-2 gap-2 border border-slate-200 rounded-xl p-2.5 bg-slate-50">
              {teachers.map((t) => {
                const checked = assignedTeacherIds.includes(t._id);
                return (
                  <label
                    key={t._id}
                    className={`flex items-center gap-2.5 p-2 rounded-xl border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-blue-50 border-[#1E3A8A]'
                        : 'bg-white border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTeacher(t._id)}
                      className="w-4 h-4 accent-[#1E3A8A]"
                    />
                    <ProfileAvatar name={t.name} photo={t.profilePhoto} size="xs" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{t.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {t.employeeId} • {t.classTeacherOf || 'Subject Faculty'}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-sm font-bold"
            >
              {saving ? 'Saving...' : editingId ? 'Update & Sync Subject' : 'Create Subject'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
