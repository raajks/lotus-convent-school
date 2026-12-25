import { useEffect, useState } from 'react';
import { Award, Save } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST, DEFAULT_SUBJECTS, EXAM_TYPES, SECTIONS } from '../../../lib/constants';
import { ExamResult, Student, SubjectItem, SubjectMark } from '../../../types';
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
  const [className, setClassName] = useState('Class 8');
  const [section, setSection] = useState('A');
  const [examType, setExamType] = useState<string>('Half-Yearly');
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [masterSubjects, setMasterSubjects] = useState<string[]>(DEFAULT_SUBJECTS);
  const [loading, setLoading] = useState(true);

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [marksForm, setMarksForm] = useState<SubjectMark[]>([]);
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const loadResults = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ rows: ResultRow[] }>(
        `/teacher/results?className=${encodeURIComponent(className)}&section=${section}&examType=${encodeURIComponent(examType)}`
      );
      setRows(res.rows);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load exam records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    apiRequest<{ subjects: SubjectItem[] }>('/teacher/subjects')
      .then((res) => {
        if (res.subjects?.length) setMasterSubjects(res.subjects.map((s) => s.name));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadResults();
  }, [className, section, examType]);

  const openEditor = (row: ResultRow) => {
    setEditingStudent(row.student);
    const defaultMax = examType === 'Unit Test' ? 25 : 100;
    if (row.result && row.result.subjects.length > 0) {
      setMarksForm(row.result.subjects.map((s) => ({ ...s })));
      setRemarks(row.result.remarks || '');
    } else {
      setMarksForm(
        masterSubjects.slice(0, 6).map((sub) => ({
          subject: sub,
          maxMarks: defaultMax,
          obtainedMarks: Math.round(defaultMax * 0.8),
        }))
      );
      setRemarks('Good academic progress.');
    }
  };

  const liveTotalMax = marksForm.reduce((s, x) => s + (Number(x.maxMarks) || 0), 0);
  const liveTotalObtained = marksForm.reduce((s, x) => s + (Number(x.obtainedMarks) || 0), 0);
  const livePct = liveTotalMax > 0 ? Number(((liveTotalObtained / liveTotalMax) * 100).toFixed(2)) : 0;

  const handleSaveMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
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
      loadResults();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save marks');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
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

        <div className="text-xs text-slate-500">
          Automatic Total, Percentage & Grade Calculation enabled
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
              <tr>
                <th className="py-3.5 px-4">Roll #</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">Total Marks</th>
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
                rows.map((row) => (
                  <tr key={row.student._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-[#1E3A8A]">#{row.student.rollNo}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{row.student.name}</div>
                      <div className="text-xs text-slate-500">{row.student.admissionNo}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      {row.result ? `${row.result.totalObtained} / ${row.result.totalMax}` : 'Not Entered'}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#1E3A8A]">
                      {row.result ? `${row.result.percentage}%` : '—'}
                    </td>
                    <td className="py-3 px-4">
                      {row.result ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                          {row.result.grade}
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
                        <span>{row.result ? 'Edit Marks' : 'Enter Marks'}</span>
                      </button>
                    </td>
                  </tr>
                ))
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
