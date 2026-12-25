import React, { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Eye, EyeOff } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST, SECTIONS } from '../../../lib/constants';
import { Student } from '../../../types';
import { Modal } from '../../common/Modal';
import { ProfileAvatar, ProfilePhotoField } from '../../common/ProfileAvatar';
import { StudentProfileModal } from '../PersonProfileModals';

interface StudentManagerProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

const EMPTY_FORM = {
  admissionNo: '',
  rollNo: 1,
  name: '',
  className: 'Class 8',
  section: 'A',
  gender: 'Male',
  dob: '',
  bloodGroup: 'B+',
  fatherName: '',
  motherName: '',
  contactNo: '',
  villageOrSector: '',
  status: 'Active',
  accountEmail: '',
  newPassword: '',
  profilePhoto: '',
};

export function StudentManager({ onToast }: StudentManagerProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [sectionFilter, setSectionFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [profileStudent, setProfileStudent] = useState<Student | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadStudents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (classFilter !== 'All') params.set('className', classFilter);
      if (sectionFilter !== 'All') params.set('section', sectionFilter);
      if (search.trim()) params.set('search', search.trim());

      const res = await apiRequest<{ students: Student[] }>(`/admin/students?${params.toString()}`);
      setStudents(res.students);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to fetch students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, [classFilter, sectionFilter]);

  const openAdd = () => {
    setEditingId(null);
    setShowPwd(false);
    setForm({
      ...EMPTY_FORM,
      admissionNo: `LCS-2026-${String(students.length + 91).padStart(3, '0')}`,
    });
    setModalOpen(true);
  };

  const openEdit = (st: Student) => {
    setEditingId(st._id);
    setShowPwd(false);
    setForm({
      admissionNo: st.admissionNo,
      rollNo: st.rollNo,
      name: st.name,
      className: st.className,
      section: st.section,
      gender: st.gender,
      dob: st.dob || '',
      bloodGroup: st.bloodGroup || 'B+',
      fatherName: st.fatherName,
      motherName: st.motherName || '',
      contactNo: st.contactNo,
      villageOrSector: st.villageOrSector,
      status: st.status,
      accountEmail: st.accountEmail || '',
      newPassword: '',
      profilePhoto: st.profilePhoto || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await apiRequest(`/admin/students/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        onToast('success', 'Student record updated.');
      } else {
        await apiRequest('/admin/students', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        onToast('success', `Student ${form.name} enrolled successfully.`);
      }
      setModalOpen(false);
      loadStudents();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (st: Student) => {
    if (!window.confirm(`Remove student ${st.name} (${st.admissionNo})?`)) return;
    try {
      await apiRequest(`/admin/students/${st._id}`, { method: 'DELETE' });
      onToast('success', 'Student record deleted.');
      loadStudents();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && loadStudents()}
              placeholder="Search name, Admission No., village..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E3A8A]"
            />
          </div>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-medium bg-white"
          >
            <option value="All">All Classes</option>
            {CLASS_LIST.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-medium bg-white"
          >
            <option value="All">All Sections</option>
            {SECTIONS.map((s) => (
              <option key={s} value={s}>
                Sec {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={loadStudents}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold"
          >
            Filter
          </button>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-sm font-bold shadow-sm"
        >
          <Plus className="w-4 h-4 text-[#F59E0B]" />
          <span>Add Student</span>
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
              <tr>
                <th className="py-3.5 px-4">Adm. No.</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">Class & Roll</th>
                <th className="py-3.5 px-4">Father / Contact</th>
                <th className="py-3.5 px-4">Village / Sector</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Loading student records...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    No students match your search/filters.
                  </td>
                </tr>
              ) : (
                students.map((st) => (
                  <tr key={st._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-[#1E3A8A] whitespace-nowrap">{st.admissionNo}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => setProfileStudent(st)}
                        className="flex items-center gap-2.5 text-left group"
                      >
                        <ProfileAvatar name={st.name} photo={st.profilePhoto} size="sm" />
                        <div>
                          <div className="font-bold text-slate-900 group-hover:text-[#1E3A8A]">{st.name}</div>
                          <div className="text-xs text-slate-500">{st.gender}</div>
                        </div>
                      </button>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A] font-bold text-xs">
                        {st.className}-{st.section}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">Roll #{st.rollNo}</span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 font-medium">{st.fatherName}</div>
                      <div className="text-xs text-slate-500">{st.contactNo}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 text-xs font-semibold">{st.villageOrSector}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          st.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {st.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        onClick={() => setProfileStudent(st)}
                        className="p-2 rounded-lg text-slate-600 hover:bg-blue-50 hover:text-[#1E3A8A]"
                        title="View Full Profile"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(st)}
                        className="p-2 rounded-lg text-slate-600 hover:bg-blue-50 hover:text-[#1E3A8A]"
                        title="Edit Student"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(st)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete Student"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Student Modal */}
      <Modal
        open={modalOpen}
        title={editingId ? 'Edit Student Record' : 'Enroll New Student'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <ProfilePhotoField
              label="Student Passport Photo"
              name={form.name || 'Student'}
              photo={form.profilePhoto}
              onChange={(profilePhoto) => setForm((prev) => ({ ...prev, profilePhoto }))}
              onError={(msg) => onToast('error', msg)}
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Admission No. *</label>
            <input
              type="text"
              required
              value={form.admissionNo}
              onChange={(e) => setForm({ ...form, admissionNo: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Roll No. *</label>
            <input
              type="number"
              required
              min={1}
              value={form.rollNo}
              onChange={(e) => setForm({ ...form, rollNo: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Student Full Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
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
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Father’s Name *</label>
            <input
              type="text"
              required
              value={form.fatherName}
              onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Mother’s Name</label>
            <input
              type="text"
              value={form.motherName}
              onChange={(e) => setForm({ ...form, motherName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Parent Mobile No. *</label>
            <input
              type="text"
              required
              value={form.contactNo}
              onChange={(e) => setForm({ ...form, contactNo: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Gender</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Date of Birth</label>
            <input
              type="date"
              value={form.dob}
              onChange={(e) => setForm({ ...form, dob: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Blood Group</label>
            <input
              type="text"
              value={form.bloodGroup}
              onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
              placeholder="e.g., B+, O+, A+"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Village / Sector *</label>
            <input
              type="text"
              required
              value={form.villageOrSector}
              onChange={(e) => setForm({ ...form, villageOrSector: e.target.value })}
              placeholder="e.g., Bambawar, Greater Noida"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="TC Issued">TC Issued</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">App Login Email</label>
            <input
              type="email"
              value={form.accountEmail}
              onChange={(e) => setForm({ ...form, accountEmail: e.target.value })}
              placeholder="Auto-generated if left blank"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">
              {editingId ? 'Reset App Password (Optional)' : 'App Login Password (Optional)'}
            </label>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                placeholder={editingId ? 'Leave blank to keep existing' : 'Default: Lotus@Student2026'}
                className="w-full pl-3 pr-9 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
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
              {saving ? 'Saving...' : editingId ? 'Update Student' : 'Enroll Student'}
            </button>
          </div>
        </form>
      </Modal>

      <StudentProfileModal
        student={profileStudent}
        onClose={() => setProfileStudent(null)}
        onEdit={openEdit}
      />
    </div>
  );
}
