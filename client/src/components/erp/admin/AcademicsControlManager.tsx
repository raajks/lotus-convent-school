import React, { useCallback, useEffect, useState } from 'react';
import { Award, BookOpen, Calendar, Pencil, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST, DEFAULT_SUBJECTS, EXAM_TYPES, SECTIONS } from '../../../lib/constants';
import {
  BehaviourReport,
  ExamResult,
  Homework,
  Student,
  SubjectItem,
  SubjectMark,
} from '../../../types';
import { ErpCardGridSkeleton, ErpTableRowsSkeleton } from '../../common/ErpSkeleton';
import { Modal } from '../../common/Modal';

interface AcademicsControlManagerProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

const TERMS = ['Term 2 (Oct–Mar)', 'Term 1 (Apr–Sep)', 'Monthly Review'] as const;

export function AcademicsControlManager({ onToast }: AcademicsControlManagerProps) {
  const [subTab, setSubTab] = useState<'homework' | 'results' | 'behaviour'>('homework');
  const [className, setClassName] = useState<string>('Class 8');
  const [section, setSection] = useState<string>('A');
  const [examType, setExamType] = useState<string>('Half-Yearly');
  const [term, setTerm] = useState<string>('Term 2 (Oct–Mar)');

  const [subjectNames, setSubjectNames] = useState<string[]>(DEFAULT_SUBJECTS);
  const [homeworkList, setHomeworkList] = useState<Homework[]>([]);
  const [resultRows, setResultRows] = useState<{ student: Student; result: ExamResult | null }[]>([]);
  const [behaviourRows, setBehaviourRows] = useState<
    { student: Student; report: BehaviourReport | null }[]
  >([]);
  const [loading, setLoading] = useState(true);

  // Homework Create/Edit Modal
  const [hwModalOpen, setHwModalOpen] = useState(false);
  const [editingHwId, setEditingHwId] = useState<string | null>(null);
  const [hwForm, setHwForm] = useState({
    className: 'Class 8',
    section: 'A',
    subject: 'Mathematics',
    title: '',
    description: '',
    dueDate: new Date().toISOString().slice(0, 10),
  });
  const [savingHw, setSavingHw] = useState(false);

  // Exam Marks Modal
  const [marksStudent, setMarksStudent] = useState<Student | null>(null);
  const [marksSubjects, setMarksSubjects] = useState<SubjectMark[]>([]);
  const [marksRemarks, setMarksRemarks] = useState('');
  const [savingMarks, setSavingMarks] = useState(false);

  // Behaviour Modal
  const [behStudent, setBehStudent] = useState<Student | null>(null);
  const [behForm, setBehForm] = useState({
    punctuality: 'Excellent',
    classroomConduct: 'Excellent',
    uniformAndNeatness: 'Neat & Proper',
    homeworkRegularity: 'Always Regular',
    peerInteraction: 'Helpful & Polite',
    coCurricular: 'Active participant in morning assembly and school activities.',
    overallConductGrade: 'A+ (Exemplary)',
    strengths: 'Disciplined, attentive in class, and polite with peers.',
    improvementAreas: 'Continue participating actively in classroom discussions.',
    teacherRemarks: 'Pleasure to teach; sets a positive example in class.',
  });
  const [savingBeh, setSavingBeh] = useState(false);

  useEffect(() => {
    apiRequest<{ subjects: SubjectItem[] }>('/admin/subjects')
      .then((res) => {
        if (res.subjects?.length) {
          setSubjectNames(res.subjects.map((s) => s.name));
        }
      })
      .catch(() => {
        // Fallback to DEFAULT_SUBJECTS
      });
  }, []);

  const loadTabData = useCallback(async () => {
    setLoading(true);
    try {
      if (subTab === 'homework') {
        const res = await apiRequest<{ homework: Homework[] }>(
          `/admin/academics/homework?className=${encodeURIComponent(className)}&section=${section}`
        );
        setHomeworkList(res.homework);
      } else if (subTab === 'results') {
        const res = await apiRequest<{ rows: { student: Student; result: ExamResult | null }[] }>(
          `/admin/academics/results?className=${encodeURIComponent(className)}&section=${section}&examType=${encodeURIComponent(examType)}`
        );
        setResultRows(res.rows);
      } else {
        const res = await apiRequest<{ rows: { student: Student; report: BehaviourReport | null }[] }>(
          `/admin/academics/behaviour?className=${encodeURIComponent(className)}&section=${section}&term=${encodeURIComponent(term)}`
        );
        setBehaviourRows(res.rows);
      }
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load academic records');
    } finally {
      setLoading(false);
    }
  }, [className, examType, onToast, section, subTab, term]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  // Homework Handlers
  const openAddHw = () => {
    setEditingHwId(null);
    setHwForm({
      className,
      section,
      subject: subjectNames[0] || 'Mathematics',
      title: '',
      description: '',
      dueDate: new Date().toISOString().slice(0, 10),
    });
    setHwModalOpen(true);
  };

  const openEditHw = (hw: Homework) => {
    setEditingHwId(hw._id);
    setHwForm({
      className: hw.className,
      section: hw.section,
      subject: hw.subject,
      title: hw.title,
      description: hw.description,
      dueDate: hw.dueDate,
    });
    setHwModalOpen(true);
  };

  const handleSaveHw = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHw(true);
    try {
      if (editingHwId) {
        await apiRequest(`/admin/academics/homework/${editingHwId}`, {
          method: 'PUT',
          body: JSON.stringify(hwForm),
        });
        onToast('success', 'Homework updated.');
      } else {
        await apiRequest('/admin/academics/homework', {
          method: 'POST',
          body: JSON.stringify(hwForm),
        });
        onToast('success', 'Homework published to class.');
      }
      setHwModalOpen(false);
      loadTabData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save homework');
    } finally {
      setSavingHw(false);
    }
  };

  const handleDeleteHw = async (id: string) => {
    if (!window.confirm('Delete this homework assignment?')) return;
    try {
      await apiRequest(`/admin/academics/homework/${id}`, { method: 'DELETE' });
      onToast('success', 'Homework deleted.');
      loadTabData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  // Exam Marks Handlers
  const openMarksEditor = (row: { student: Student; result: ExamResult | null }) => {
    setMarksStudent(row.student);
    if (row.result?.subjects?.length) {
      setMarksSubjects(row.result.subjects.map((s) => ({ ...s })));
      setMarksRemarks(row.result.remarks || '');
    } else {
      const list = subjectNames.slice(0, 6);
      setMarksSubjects(
        list.map((subj) => ({ subject: subj, maxMarks: 100, obtainedMarks: 75 }))
      );
      setMarksRemarks('Good academic progress.');
    }
  };

  const handleSaveMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!marksStudent) return;
    setSavingMarks(true);
    try {
      await apiRequest('/admin/academics/results', {
        method: 'POST',
        body: JSON.stringify({
          studentId: marksStudent._id,
          className,
          section,
          examType,
          subjects: marksSubjects,
          remarks: marksRemarks,
        }),
      });
      onToast('success', `Saved ${examType} marks for ${marksStudent.name}.`);
      setMarksStudent(null);
      loadTabData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save marks');
    } finally {
      setSavingMarks(false);
    }
  };

  const handleDeleteResult = async (resultId: string, studentName: string) => {
    if (!window.confirm(`Delete ${examType} exam marks for ${studentName}?`)) return;
    try {
      await apiRequest(`/admin/academics/results/${resultId}`, { method: 'DELETE' });
      onToast('success', 'Exam marks deleted.');
      loadTabData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to delete marks');
    }
  };

  // Behaviour Handlers
  const openBehEditor = (row: { student: Student; report: BehaviourReport | null }) => {
    setBehStudent(row.student);
    const r = row.report;
    setBehForm({
      punctuality: r?.punctuality || 'Excellent',
      classroomConduct: r?.classroomConduct || 'Excellent',
      uniformAndNeatness: r?.uniformAndNeatness || 'Neat & Proper',
      homeworkRegularity: r?.homeworkRegularity || 'Always Regular',
      peerInteraction: r?.peerInteraction || 'Helpful & Polite',
      coCurricular: r?.coCurricular || 'Active participant in morning assembly and school activities.',
      overallConductGrade: r?.overallConductGrade || 'A+ (Exemplary)',
      strengths: r?.strengths || 'Disciplined, attentive in class, and polite with peers.',
      improvementAreas: r?.improvementAreas || 'Continue participating actively in classroom discussions.',
      teacherRemarks: r?.teacherRemarks || 'Pleasure to teach; sets a positive example in class.',
    });
  };

  const handleSaveBeh = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!behStudent) return;
    setSavingBeh(true);
    try {
      await apiRequest('/admin/academics/behaviour', {
        method: 'POST',
        body: JSON.stringify({
          studentId: behStudent._id,
          className,
          section,
          term,
          ...behForm,
        }),
      });
      onToast('success', `Conduct report saved for ${behStudent.name}.`);
      setBehStudent(null);
      loadTabData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save conduct report');
    } finally {
      setSavingBeh(false);
    }
  };

  const handleDeleteBeh = async (reportId: string, studentName: string) => {
    if (!window.confirm(`Delete conduct report for ${studentName}?`)) return;
    try {
      await apiRequest(`/admin/academics/behaviour/${reportId}`, { method: 'DELETE' });
      onToast('success', 'Behaviour report deleted.');
      loadTabData();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'homework', label: 'Homework CRUD', icon: <BookOpen className="w-4 h-4" /> },
            { id: 'results', label: 'Exam Marks CRUD', icon: <Award className="w-4 h-4" /> },
            { id: 'behaviour', label: 'Behaviour Reports CRUD', icon: <ShieldCheck className="w-4 h-4" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as 'homework' | 'results' | 'behaviour')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
                subTab === tab.id
                  ? 'bg-[#1E3A8A] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold bg-white"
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
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold bg-white"
          >
            {SECTIONS.map((s) => (
              <option key={s} value={s}>
                Sec {s}
              </option>
            ))}
          </select>

          {subTab === 'results' && (
            <select
              value={examType}
              onChange={(e) => setExamType(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold bg-white"
            >
              {EXAM_TYPES.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          )}

          {subTab === 'behaviour' && (
            <select
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-bold bg-white"
            >
              {TERMS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          )}

          {subTab === 'homework' && (
            <button
              type="button"
              onClick={openAddHw}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-xs sm:text-sm font-bold"
            >
              <Plus className="w-4 h-4 text-[#F59E0B]" />
              <span>Post Homework</span>
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {subTab === 'homework' ? (
        loading ? (
          <ErpCardGridSkeleton cards={4} cols={2} />
        ) : homeworkList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
            No homework posted for {className}-{section} yet.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {homeworkList.map((hw) => (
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
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">{hw.description}</p>
                  <div className="text-[11px] text-slate-400 mt-2">Posted by {hw.teacherName}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditHw(hw)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-[#1E3A8A]"
                    title="Edit Homework"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteHw(hw._id)}
                    className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete Homework"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : subTab === 'results' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
              <tr>
                <th className="py-3.5 px-4">Roll #</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">Score ({examType})</th>
                <th className="py-3.5 px-4">% / Grade</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <ErpTableRowsSkeleton rows={5} cols={5} />
              ) : resultRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No active students in {className}-{section}.
                  </td>
                </tr>
              ) : (
                resultRows.map((row) => (
                  <tr key={row.student._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-[#1E3A8A]">#{row.student.rollNo}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{row.student.name}</div>
                      <div className="text-xs text-slate-500">{row.student.admissionNo}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      {row.result ? `${row.result.totalObtained} / ${row.result.totalMax}` : 'Not Entered'}
                    </td>
                    <td className="py-3 px-4">
                      {row.result ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold">
                          {row.result.percentage}% • {row.result.grade}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Pending</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openMarksEditor(row)}
                          className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-xs font-bold"
                        >
                          {row.result ? 'Edit Marks' : 'Enter Marks'}
                        </button>
                        {row.result && (
                          <button
                            type="button"
                            onClick={() => handleDeleteResult(row.result!._id, row.student.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete Exam Marks"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
              <tr>
                <th className="py-3.5 px-4">Roll #</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">Conduct Grade</th>
                <th className="py-3.5 px-4">Punctuality &amp; Discipline</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <ErpTableRowsSkeleton rows={5} cols={5} />
              ) : behaviourRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No active students in {className}-{section}.
                  </td>
                </tr>
              ) : (
                behaviourRows.map((row) => (
                  <tr key={row.student._id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-[#1E3A8A]">#{row.student.rollNo}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{row.student.name}</div>
                      <div className="text-xs text-slate-500">{row.student.admissionNo}</div>
                    </td>
                    <td className="py-3 px-4">
                      {row.report ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold">
                          {row.report.overallConductGrade}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Pending</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {row.report
                        ? `${row.report.punctuality} • ${row.report.classroomConduct}`
                        : 'Not evaluated'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openBehEditor(row)}
                          className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#1E3A8A] text-xs font-bold"
                        >
                          {row.report ? 'Edit Report' : 'Add Report'}
                        </button>
                        {row.report && (
                          <button
                            type="button"
                            onClick={() => handleDeleteBeh(row.report!._id, row.student.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete Behaviour Report"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Homework Create / Edit Modal */}
      <Modal
        open={hwModalOpen}
        title={editingHwId ? 'Edit Class Homework' : 'Post Class Homework (Principal)'}
        onClose={() => setHwModalOpen(false)}
      >
        <form onSubmit={handleSaveHw} className="space-y-3.5">
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Class</label>
              <select
                value={hwForm.className}
                onChange={(e) => setHwForm({ ...hwForm, className: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {CLASS_LIST.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Section</label>
              <select
                value={hwForm.section}
                onChange={(e) => setHwForm({ ...hwForm, section: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    Sec {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Due Date *</label>
              <input
                type="date"
                required
                value={hwForm.dueDate}
                onChange={(e) => setHwForm({ ...hwForm, dueDate: e.target.value })}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Subject *</label>
            <select
              value={hwForm.subject}
              onChange={(e) => setHwForm({ ...hwForm, subject: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {subjectNames.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Assignment Title *</label>
            <input
              type="text"
              required
              value={hwForm.title}
              onChange={(e) => setHwForm({ ...hwForm, title: e.target.value })}
              placeholder="e.g., Chapter 4 Worksheet Questions 1–10"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Instructions *</label>
            <textarea
              rows={3}
              required
              value={hwForm.description}
              onChange={(e) => setHwForm({ ...hwForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setHwModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingHw}
              className="px-5 py-2 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold"
            >
              {savingHw ? 'Saving...' : editingHwId ? 'Update Homework' : 'Post Homework'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Exam Marks Modal */}
      <Modal
        open={Boolean(marksStudent)}
        title={`Exam Marks — ${marksStudent?.name || ''} (${examType})`}
        onClose={() => setMarksStudent(null)}
      >
        <form onSubmit={handleSaveMarks} className="space-y-4">
          <div className="space-y-2.5">
            {marksSubjects.map((sub, idx) => (
              <div key={sub.subject + idx} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-5 text-xs font-bold text-slate-800">{sub.subject}</div>
                <div className="col-span-3">
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={sub.maxMarks}
                    onChange={(e) => {
                      const next = [...marksSubjects];
                      next[idx].maxMarks = Number(e.target.value);
                      setMarksSubjects(next);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div className="col-span-4">
                  <input
                    type="number"
                    min={0}
                    max={sub.maxMarks}
                    value={sub.obtainedMarks}
                    onChange={(e) => {
                      const next = [...marksSubjects];
                      next[idx].obtainedMarks = Number(e.target.value);
                      setMarksSubjects(next);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
                  />
                </div>
              </div>
            ))}
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Remarks</label>
            <input
              type="text"
              value={marksRemarks}
              onChange={(e) => setMarksRemarks(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setMarksStudent(null)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingMarks}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold"
            >
              <Save className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>{savingMarks ? 'Saving...' : 'Save Result'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Behaviour Modal */}
      <Modal
        open={Boolean(behStudent)}
        title={`Behaviour Report — ${behStudent?.name || ''} (${term})`}
        onClose={() => setBehStudent(null)}
      >
        <form onSubmit={handleSaveBeh} className="space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Punctuality</label>
              <select
                value={behForm.punctuality}
                onChange={(e) => setBehForm({ ...behForm, punctuality: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Needs Improvement">Needs Improvement</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Classroom Conduct</label>
              <select
                value={behForm.classroomConduct}
                onChange={(e) => setBehForm({ ...behForm, classroomConduct: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Satisfactory">Satisfactory</option>
                <option value="Needs Guidance">Needs Guidance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Uniform &amp; Neatness</label>
              <select
                value={behForm.uniformAndNeatness}
                onChange={(e) => setBehForm({ ...behForm, uniformAndNeatness: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Neat & Proper">Neat &amp; Proper</option>
                <option value="Satisfactory">Satisfactory</option>
                <option value="Needs Attention">Needs Attention</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Overall Conduct Grade</label>
              <select
                value={behForm.overallConductGrade}
                onChange={(e) => setBehForm({ ...behForm, overallConductGrade: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white font-bold text-[#1E3A8A]"
              >
                <option value="A+ (Exemplary)">A+ (Exemplary)</option>
                <option value="A (Very Good)">A (Very Good)</option>
                <option value="B+ (Good)">B+ (Good)</option>
                <option value="B (Satisfactory)">B (Satisfactory)</option>
                <option value="C (Needs Guidance)">C (Needs Guidance)</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Remarks</label>
            <textarea
              rows={2}
              value={behForm.teacherRemarks}
              onChange={(e) => setBehForm({ ...behForm, teacherRemarks: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setBehStudent(null)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingBeh}
              className="px-5 py-2 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold"
            >
              {savingBeh ? 'Saving...' : 'Save Conduct Report'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
