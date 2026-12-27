import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Lock, Search } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { CLASS_LIST, SECTIONS } from '../../../lib/constants';
import { AttendanceClassOption, Student } from '../../../types';
import { StudentProfileModal } from '../PersonProfileModals';
import { ErpTableRowsSkeleton } from '../../common/ErpSkeleton';
import { ProfileAvatar } from '../../common/ProfileAvatar';

export function ClassStudentsDirectory({
  defaultClass,
  onToast,
}: {
  defaultClass?: string;
  onToast: (type: 'success' | 'error', text: string) => void;
}) {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';
  const [serverAllowed, setServerAllowed] = useState<AttendanceClassOption[] | null>(null);
  const allowedClasses = useMemo<AttendanceClassOption[]>(
    () => serverAllowed ?? user?.allowedClasses ?? [],
    [serverAllowed, user?.allowedClasses]
  );

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedScope, setSelectedScope] = useState<string>(() =>
    user?.role === 'teacher' && (user.allowedClasses?.length ?? 0) === 1
      ? user.allowedClasses![0].label
      : 'ALL_ASSIGNED'
  );
  const [classFilter, setClassFilter] = useState(defaultClass || 'All');
  const [sectionFilter, setSectionFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  useEffect(() => {
    if (!isTeacher) return;
    if (allowedClasses.length === 1) {
      setSelectedScope(allowedClasses[0].label);
    } else if (
      allowedClasses.length > 1 &&
      selectedScope !== 'ALL_ASSIGNED' &&
      !allowedClasses.some((c) => c.label === selectedScope)
    ) {
      setSelectedScope('ALL_ASSIGNED');
    }
  }, [isTeacher, allowedClasses, selectedScope]);

  const loadRoster = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (isTeacher) {
        if (selectedScope && selectedScope !== 'ALL_ASSIGNED' && selectedScope.includes('-')) {
          const splitIdx = selectedScope.lastIndexOf('-');
          params.set('className', selectedScope.slice(0, splitIdx));
          params.set('section', selectedScope.slice(splitIdx + 1));
        }
      } else {
        if (classFilter !== 'All') params.set('className', classFilter);
        if (sectionFilter !== 'All') params.set('section', sectionFilter);
      }

      const qs = params.toString();
      const res = await apiRequest<{
        students: Student[];
        allowedClasses?: AttendanceClassOption[];
      }>(`/teacher/students${qs ? `?${qs}` : ''}`);

      if (isTeacher && Array.isArray(res.allowedClasses)) {
        const incoming = res.allowedClasses;
        const nextKey = incoming.map((c) => c.label).join('|');
        setServerAllowed((prev) => {
          const prevKey = (prev || []).map((c) => c.label).join('|');
          return prev !== null && prevKey === nextKey ? prev : incoming;
        });
      }
      setStudents(res.students || []);
    } catch (err) {
      setStudents([]);
      onToast('error', err instanceof Error ? err.message : 'Failed to load student profiles');
    } finally {
      setLoading(false);
    }
  }, [isTeacher, selectedScope, classFilter, sectionFilter, onToast]);

  useEffect(() => {
    void loadRoster();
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

  if (isTeacher && !loading && allowedClasses.length === 0) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-2">
        <Lock className="w-8 h-8 text-amber-600 mx-auto" />
        <h3 className="font-extrabold text-amber-950 text-base">No Classes Assigned</h3>
        <p className="text-xs sm:text-sm text-amber-800 max-w-md mx-auto">
          You can view student profiles only for classes assigned to you by the Principal / Admin.
        </p>
      </div>
    );
  }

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

        {isTeacher ? (
          <select
            value={selectedScope}
            onChange={(e) => setSelectedScope(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 text-[#1E3A8A] text-sm font-extrabold"
          >
            {allowedClasses.length > 1 && (
              <option value="ALL_ASSIGNED">
                All Assigned Classes ({allowedClasses.length})
              </option>
            )}
            {allowedClasses.map((cls) => (
              <option key={cls.label} value={cls.label}>
                {cls.label}{cls.isClassTeacher ? ' (Class Teacher)' : ''}
              </option>
            ))}
          </select>
        ) : (
          <>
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
          </>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
              <tr>
                <th className="py-3.5 px-4">Adm. No.</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">Class &amp; Roll</th>
                <th className="py-3.5 px-4">Father / Contact</th>
                <th className="py-3.5 px-4">Village</th>
                <th className="py-3.5 px-4 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <ErpTableRowsSkeleton rows={6} cols={6} />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No student profiles found for your assigned classes.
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
