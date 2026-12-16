import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Award, Mail, Phone, Eye } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST } from '../../../lib/constants';
import { Teacher } from '../../../types';
import { Modal } from '../../common/Modal';
import { TeacherProfileModal } from '../PersonProfileModals';

interface TeacherManagerProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

const EMPTY_TEACHER = {
  employeeId: '',
  name: '',
  email: '',
  phone: '',
  qualification: '',
  subjects: '',
  assignedClasses: '',
  classTeacherOf: 'None',
  experienceYears: 3,
  status: 'Active',
};

export function TeacherManager({ onToast }: TeacherManagerProps) {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [profileTeacher, setProfileTeacher] = useState<Teacher | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_TEACHER);
  const [saving, setSaving] = useState(false);

  const loadTeachers = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ teachers: Teacher[] }>('/admin/teachers');
      setTeachers(res.teachers);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load faculty');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeachers();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_TEACHER,
      employeeId: `LCS-EMP-${101 + teachers.length}`,
    });
    setModalOpen(true);
  };

  const openEdit = (t: Teacher) => {
    setEditingId(t._id);
    setForm({
      employeeId: t.employeeId,
      name: t.name,
      email: t.email,
      phone: t.phone,
      qualification: t.qualification,
      subjects: t.subjects.join(', '),
      assignedClasses: t.assignedClasses.join(', '),
      classTeacherOf: t.classTeacherOf || 'None',
      experienceYears: t.experienceYears,
      status: t.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/admin/teachers/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        onToast('success', 'Teacher profile updated.');
      } else {
        await apiRequest('/admin/teachers', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        onToast('success', `${form.name} added to faculty & ERP login enabled.`);
      }
      setModalOpen(false);
      loadTeachers();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save teacher');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t: Teacher) => {
    if (!window.confirm(`Remove ${t.name} (${t.employeeId})?`)) return;
    try {
      await apiRequest(`/admin/teachers/${t._id}`, { method: 'DELETE' });
      onToast('success', 'Teacher removed.');
      loadTeachers();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <div>
          <h3 className="text-base font-extrabold text-[#1E3A8A]">Teaching Staff Directory ({teachers.length})</h3>
          <p className="text-xs text-slate-500">Manage faculty qualifications, subject assignments & class teachers</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-sm font-bold"
        >
          <Plus className="w-4 h-4 text-[#F59E0B]" />
          <span>Add Teacher</span>
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
          Loading faculty list...
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {teachers.map((t) => (
            <div
              key={t._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">
                      {t.employeeId}
                    </span>
                    <h4 className="mt-2 text-lg font-extrabold text-slate-900">{t.name}</h4>
                    <p className="text-xs font-semibold text-[#1E3A8A]">{t.qualification}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setProfileTeacher(t)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-[#1E3A8A]"
                      title="View Profile"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-[#1E3A8A]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(t)}
                      className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#F59E0B] shrink-0" />
                    <span>
                      Class Teacher:{' '}
                      <strong className="text-slate-900">{t.classTeacherOf || 'None'}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="truncate">{t.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{t.phone} ({t.experienceYears} yrs exp.)</span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {t.subjects.map((sub) => (
                    <span
                      key={sub}
                      className="px-2.5 py-0.5 rounded-md bg-blue-50 text-[#1E3A8A] text-[11px] font-bold"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Classes: {t.assignedClasses.join(', ') || 'All'}</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                  {t.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Teacher Details' : 'Add New Teacher'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Employee ID *</label>
            <input
              type="text"
              required
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Email Address *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Mobile No. *</label>
            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Qualification *</label>
            <input
              type="text"
              required
              value={form.qualification}
              onChange={(e) => setForm({ ...form, qualification: e.target.value })}
              placeholder="e.g., M.Sc. Mathematics, B.Ed."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Experience (Years)</label>
            <input
              type="number"
              min={0}
              value={form.experienceYears}
              onChange={(e) => setForm({ ...form, experienceYears: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">Subjects (comma-separated)</label>
            <input
              type="text"
              value={form.subjects}
              onChange={(e) => setForm({ ...form, subjects: e.target.value })}
              placeholder="Mathematics, Science"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Assigned Classes (comma-separated)</label>
            <input
              type="text"
              value={form.assignedClasses}
              onChange={(e) => setForm({ ...form, assignedClasses: e.target.value })}
              placeholder="Class 6-A, Class 7-A, Class 8-A"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Class Teacher Of</label>
            <select
              value={form.classTeacherOf}
              onChange={(e) => setForm({ ...form, classTeacherOf: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="None">None (Subject Teacher)</option>
              {CLASS_LIST.map((c) => (
                <option key={`${c}-A`} value={`${c}-A`}>
                  {c}-A
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 flex justify-end gap-3 pt-3 border-t border-slate-200">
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
              {saving ? 'Saving...' : editingId ? 'Update Teacher' : 'Save Teacher'}
            </button>
          </div>
        </form>
      </Modal>

      <TeacherProfileModal
        teacher={profileTeacher}
        onClose={() => setProfileTeacher(null)}
        onEdit={openEdit}
      />
    </div>
  );
}
