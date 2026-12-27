import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, Lock, Save } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { CLASS_LIST, DEFAULT_SUBJECTS, EXAM_TYPES, SECTIONS } from '../../../lib/constants';
import { AttendanceClassOption, ExamResult, Student, SubjectItem, SubjectMark } from '../../../types';
import { Modal } from '../../common/Modal';
import { ErpTableRowsSkeleton } from '../../common/ErpSkeleton';

interface ResultRow {
  student: Student;
  result: ExamResult | null;
}

interface MarksEntryProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

function previewGrade(pct: number): string {
  if (pct >= 91) return 'A1';
  if (pct >= 81) return 'A2';
  if (pct >= 71) return 'B1';
  if (pct >= 61) return 'B2';
  if (pct >= 51) return 'C1';
  if (pct >= 41) return 'C2';
  if (pct >= 33) return 'D';
  return 'E';
}

export function MarksEntry({ onToast }: MarksEntryProps) {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';
  const [serverAllowed, setServerAllowed] = useState<AttendanceClassOption[] | null>(null);

  const allowedClasses = useMemo<AttendanceClassOption[]>(
    () => serverAllowed ?? user?.allowedClasses ?? [],
    [serverAllowed, user?.allowedClasses]
  );

  const [className, setClassName] = useState(
    isTeacher ? allowedClasses[0]?.className || '' : 'Class 8'
  );
  const [section, setSection] = useState(
    isTeacher ? allowedClasses[0]?.section || 'A' : 'A'
  );
  const [examType, setExamType] = useState<string>('Half-Yearly');
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [allowedSubjects, setAllowedSubjects] = useState<string[]>(
    isTeacher ? user?.allowedSubjects || [] : DEFAULT_SUBJECTS
  );
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [marksForm, setMarksForm] = useState<SubjectMark[]>([]);
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isTeacher) return;
    if (allowedClasses.length === 0) {
      setClassName('');
      return;
    }
    const valid = allowedClasses.some((c) => c.className === className && c.section === section);
    if (!valid) {
      setClassName(allowedClasses[0].className);
      setSection(allowedClasses[0].section);
    }
  }, [isTeacher, allowedClasses, className, section]);

  useEffect(() => {
    if (!isTeacher) return;
    if (allowedSubjects.length === 1) {
      setSelectedSubject(allowedSubjects[0]);
    } else if (
      selectedSubject !== 'ALL' &&
      !allowedSubjects.some((s) => s.toLowerCase() === selectedSubject.toLowerCase())
    ) {
      setSelectedSubject('ALL');
    }
  }, [isTeacher, allowedSubjects, selectedSubject]);

  useEffect(() => {
    apiRequest<{
      subjects: SubjectItem[];
      allowedSubjects?: string[];
      allowedClasses?: AttendanceClassOption[];
    }>('/teacher/subjects')
      .then((res) => {
        if (isTeacher) {
          if (Array.isArray(res.allowedClasses)) {
            setServerAllowed(res.allowedClasses);
          }
          setAllowedSubjects(
            res.allowedSubjects || (res.subjects || []).map((s) => s.name)
          );
        } else if (res.subjects?.length) {
          setAllowedSubjects(res.subjects.map((s) => s.name));
        }
      })
      .catch(() => {});
  }, [isTeacher]);

  const loadResults = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ examType });
      if (className) {
        params.set('className', className);
        params.set('section', section || 'A');
      }
      const res = await apiRequest<{
        className: string;
        section: string;
        rows: ResultRow[];
        allowedClasses?: AttendanceClassOption[];
        allowedSubjects?: string[];
      }>(`/teacher/results?${params.toString()}`);
      if (isTeacher && Array.isArray(res.allowedClasses)) {
        const incoming = res.allowedClasses;
        const nextKey = incoming.map((c) => c.label).join('|');
        setServerAllowed((prev) => {
          const prevKey = (prev || []).map((c) => c.label).join('|');
          return prev !== null && prevKey === nextKey ? prev : incoming;
        });
      }
      if (res.className && res.className !== className) {
        setClassName(res.className);
      }
      if (res.section && res.section !== section) {
        setSection(res.section);
      }
      setRows(res.rows || []);
      if (isTeacher && Array.isArray(res.allowedSubjects)) {
        setAllowedSubjects(res.allowedSubjects);
      }
    } catch (err) {
      setRows([]);
      if (!(isTeacher && allowedClasses.length === 0)) {
        onToast('error', err instanceof Error ? err.message : 'Failed to load exam records');
      }
    } finally {
      setLoading(false);
    }
  }, [isTeacher, allowedClasses.length, className, section, examType, onToast]);

  useEffect(() => {
    void loadResults();
  }, [loadResults]);

  const activeSubjectList = useMemo(() => {
    if (!isTeacher) return allowedSubjects.slice(0, 6);
    if (selectedSubject !== 'ALL') {
      return allowedSubjects.filter((s) => s.toLowerCase() === selectedSubject.toLowerCase());
    }
    return allowedSubjects;
  }, [isTeacher, allowedSubjects, selectedSubject]);

  const openEditor = (row: ResultRow) => {
    setEditingStudent(row.student);
    const defaultMax = examType === 'Unit Test' ? 25 : 100;
    const savedByName = new Map(
      (row.result?.subjects || []).map((s) => [s.subject.trim().toLowerCase(), s])
    );

    const editableSubjectNames = isTeacher
      ? activeSubjectList
      : row.result?.subjects?.length
      ? row.result.subjects.map((s) => s.subject)
      : allowedSubjects.slice(0, 6);

    setMarksForm(
      editableSubjectNames.map((subName) => {
        const existing = savedByName.get(subName.trim().toLowerCase());
        return existing
          ? { ...existing }
          : {
              subject: subName,
              maxMarks: defaultMax,
              obtainedMarks: Math.round(defaultMax * 0.8),
            };
      })
    );
    setRemarks(row.result?.remarks || 'Good academic progress.');
  };

  const liveTotalMax = marksForm.reduce((s, x) => s + (Number(x.maxMarks) || 0), 0);
  const liveTotalObtained = marksForm.reduce((s, x) => s + (Number(x.obtainedMarks) || 0), 0);
  const livePct = liveTotalMax > 0 ? Number(((liveTotalObtained / liveTotalMax) * 100).toFixed(2)) : 0;

  const handleSaveMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent || marksForm.length === 0) return;
    setSaving(true);
    try {
      await apiRequest('/teacher/results', {
        method: 'POST',
        body: JSON.stringify({
          studentId: editingStudent._id,
          className,
          section,
          examType,
          subjects: marksForm,
          remarks,
        }),
      });
      onToast('success', `Saved ${examType} marks for ${editingStudent.name}.`);
      setEditingStudent(null);
      void loadResults();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save marks');
    } finally {
      setSaving(false);
    }
  };

  if (isTeacher && !loading && (allowedClasses.length === 0 || allowedSubjects.length === 0)) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-2">
        <Lock className="w-8 h-8 text-amber-600 mx-auto" />
        <h3 className="font-extrabold text-amber-950 text-base">
          Exam Marks Entry Locked
        </h3>
        <p className="text-xs sm:text-sm text-amber-800 max-w-md mx-auto">
          Teachers can view and enter exam marks only for their assigned classes and subjects. Contact the Principal / Admin to update assignments.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {isTeacher ? (
            <>
              <select
                value={className ? `${className}-${section}` : ''}
                onChange={(e) => {
                  const chosen = allowedClasses.find((c) => c.label === e.target.value);
                  if (chosen) {
                    setClassName(chosen.className);
                    setSection(chosen.section);
                  }
                }}
                className="px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 text-[#1E3A8A] text-sm font-extrabold"
              >
                {allowedClasses.map((c) => (
                  <option key={c.label} value={c.label}>
                    {c.label}
                  </option>
                ))}
              </select>

              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-sm font-extrabold"
              >
                {allowedSubjects.length > 1 && (
                  <option value="ALL">All Assigned Subjects ({allowedSubjects.length})</option>
                )}
                {allowedSubjects.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold bg-white"
              >
                {CLASS_LIST.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold bg-white"
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    Sec {s}
                  </option>
                ))}
              </select>
            </>
          )}

          <select
            value={examType}
            onChange={(e) => setExamType(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold bg-white"
          >
            {EXAM_TYPES.map((ex) => (
              <option key={ex} value={ex}>
                {ex}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-slate-600 font-semibold">
          {isTeacher
            ? `Subject Scope: ${activeSubjectList.join(', ')}`
            : 'Automatic Total, Percentage & Grade Calculation enabled'}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
              <tr>
                <th className="py-3.5 px-4">Roll #</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">
                  {isTeacher ? 'Assigned Subject Marks' : 'Total Marks'}
                </th>
                <th className="py-3.5 px-4">Percentage</th>
                <th className="py-3.5 px-4">Grade</th>
                <th className="py-3.5 px-4 text-right">Marks Entry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <ErpTableRowsSkeleton rows={6} cols={6} />
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No active students in {className}-{section}.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const shownSubjects = row.result
                    ? isTeacher && selectedSubject !== 'ALL'
                      ? row.result.subjects.filter(
                          (s) => s.subject.toLowerCase() === selectedSubject.toLowerCase()
                        )
                      : row.result.subjects
                    : [];
                  const shownObt = shownSubjects.reduce((sum, s) => sum + s.obtainedMarks, 0);
                  const shownMax = shownSubjects.reduce((sum, s) => sum + s.maxMarks, 0);
                  const shownPct =
                    shownMax > 0 ? Number(((shownObt / shownMax) * 100).toFixed(2)) : 0;
                  const shownGrade = shownMax > 0 ? previewGrade(shownPct) : '—';

                  return (
                    <tr key={row.student._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-bold text-[#1E3A8A]">#{row.student.rollNo}</td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{row.student.name}</div>
                        <div className="text-xs text-slate-500">{row.student.admissionNo}</div>
                      </td>
                      <td className="py-3 px-4 font-semibold">
                        {shownSubjects.length > 0 ? (
                          <div>
                            <div>
                              {shownObt} / {shownMax}
                            </div>
                            {isTeacher && (
                              <div className="text-[11px] text-slate-500">
                                {shownSubjects
                                  .map((s) => `${s.subject}: ${s.obtainedMarks}/${s.maxMarks}`)
                                  .join(', ')}
                              </div>
                            )}
                          </div>
                        ) : (
                          'Not Entered'
                        )}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#1E3A8A]">
                        {shownSubjects.length > 0 ? `${shownPct}%` : '—'}
                      </td>
                      <td className="py-3 px-4">
                        {shownSubjects.length > 0 ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                            {isTeacher && selectedSubject === 'ALL' && row.result
                              ? row.result.grade
                              : shownGrade}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => openEditor(row)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-xs font-bold"
                        >
                          <Award className="w-3.5 h-3.5 text-[#F59E0B]" />
                          <span>{shownSubjects.length > 0 ? 'Edit Marks' : 'Enter Marks'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Marks Modal */}
      <Modal
        open={Boolean(editingStudent)}
        title={`Enter ${examType} Marks — ${editingStudent?.name || ''}`}
        onClose={() => setEditingStudent(null)}
      >
        {editingStudent && (
          <form onSubmit={handleSaveMarks} className="space-y-4">
            <div className="space-y-2.5">
              {marksForm.map((sub, idx) => (
                <div
                  key={sub.subject}
                  className="grid grid-cols-12 gap-3 items-center p-2.5 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <div className="col-span-5 font-bold text-sm text-slate-800">{sub.subject}</div>
                  <div className="col-span-3">
                    <label className="block text-[10px] text-slate-500 uppercase font-bold">Max</label>
                    <input
                      type="number"
                      min={1}
                      value={sub.maxMarks}
                      onChange={(e) => {
                        const next = [...marksForm];
                        next[idx].maxMarks = Number(e.target.value);
                        setMarksForm(next);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                    />
                  </div>
                  <div className="col-span-4">
                    <label className="block text-[10px] text-slate-500 uppercase font-bold">Obtained</label>
                    <input
                      type="number"
                      min={0}
                      max={sub.maxMarks}
                      value={sub.obtainedMarks}
                      onChange={(e) => {
                        const next = [...marksForm];
                        next[idx].obtainedMarks = Number(e.target.value);
                        setMarksForm(next);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm font-bold text-[#1E3A8A] bg-white"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-center">
              <div>
                <div className="text-[11px] text-slate-500 font-bold">Total</div>
                <div className="text-base font-extrabold text-[#1E3A8A]">
                  {liveTotalObtained} / {liveTotalMax}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 font-bold">Percentage</div>
                <div className="text-base font-extrabold text-[#1E3A8A]">{livePct}%</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-500 font-bold">Auto Grade</div>
                <div className="text-base font-extrabold text-amber-700">{previewGrade(livePct)}</div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Teacher Remarks</label>
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-sm font-bold"
              >
                <Save className="w-4 h-4 text-[#F59E0B]" />
                <span>{saving ? 'Saving...' : 'Save & Publish Result'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
