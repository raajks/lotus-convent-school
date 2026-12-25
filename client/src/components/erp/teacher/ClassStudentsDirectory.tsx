import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST, SECTIONS } from '../../../lib/constants';
import { Student } from '../../../types';
import { StudentProfileModal } from '../PersonProfileModals';
import { ProfileAvatar } from '../../common/ProfileAvatar';

export function ClassStudentsDirectory({
  defaultClass,
  onToast,
}: {
  defaultClass?: string;
  onToast: (type: 'success' | 'error', text: string) => void;
}) {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [classFilter, setClassFilter] = useState(defaultClass || 'All');
  const [sectionFilter, setSectionFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  const loadRoster = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (classFilter !== 'All') params.set('className', classFilter);
      if (sectionFilter !== 'All') params.set('section', sectionFilter);
      const res = await apiRequest<{ students: Student[] }>(`/teacher/students?${params.toString()}`);
      setStudents(res.students);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load student profiles');
    } finally {
      setLoading(false);
    }
  }, [classFilter, sectionFilter, onToast]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q) ||
        s.villageOrSector.toLowerCase().includes(q)
    );
  }, [search, students]);

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student name, Adm No., father or village..."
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
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
              <tr>
                <th className="py-3.5 px-4">Adm. No.</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">Class & Roll</th>
                <th className="py-3.5 px-4">Father / Contact</th>
                <th className="py-3.5 px-4">Village</th>
                <th className="py-3.5 px-4 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading student profiles...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No student profiles found for the selected filter.
                  </td>
                </tr>
              ) : (
                filtered.map((st) => (
                  <tr key={st._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-[#1E3A8A]">{st.admissionNo}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <ProfileAvatar name={st.name} photo={st.profilePhoto} size="sm" />
                        <span className="font-bold text-slate-900">{st.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-bold text-[#1E3A8A]">
                      {st.className}-{st.section} (Roll #{st.rollNo})
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-slate-800 font-medium">{st.fatherName}</div>
                      <div className="text-xs text-slate-500">{st.contactNo}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{st.villageOrSector}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedStudent(st)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-xs font-bold"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Profile</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <StudentProfileModal student={selectedStudent} onClose={() => setSelectedStudent(null)} />
    </div>
  );
}
