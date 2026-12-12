import React, { useEffect, useState } from 'react';
import { ShieldCheck, Save } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST, SECTIONS } from '../../../lib/constants';
import { BehaviourReport, Student } from '../../../types';
import { Modal } from '../../common/Modal';

interface BehaviourRow {
  student: Student;
  report: BehaviourReport | null;
}

interface BehaviourManagerProps {
  defaultClass?: string;
  onToast: (type: 'success' | 'error', text: string) => void;
}

const TERMS = ['Term 2 (Oct–Mar)', 'Term 1 (Apr–Sep)', 'Monthly Review'] as const;

export function BehaviourManager({ defaultClass = 'Class 8', onToast }: BehaviourManagerProps) {
  const [className, setClassName] = useState(defaultClass);
  const [section, setSection] = useState('A');
  const [term, setTerm] = useState<string>('Term 2 (Oct–Mar)');
  const [rows, setRows] = useState<BehaviourRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    punctuality: 'Excellent',
    classroomConduct: 'Excellent',
    uniformAndNeatness: 'Neat & Proper',
    homeworkRegularity: 'Always Regular',
    peerInteraction: 'Helpful & Polite',
    coCurricular: '',
    overallConductGrade: 'A+ (Exemplary)',
    strengths: '',
    improvementAreas: '',
    teacherRemarks: '',
  });

  const loadBehaviour = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ rows: BehaviourRow[] }>(
        `/teacher/behaviour?className=${encodeURIComponent(className)}&section=${section}&term=${encodeURIComponent(term)}`
      );
      setRows(res.rows);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load behaviour reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBehaviour();
  }, [className, section, term]);

  const openEditor = (row: BehaviourRow) => {
    setEditingStudent(row.student);
    const r = row.report;
    setForm({
      punctuality: r?.punctuality || 'Excellent',
      classroomConduct: r?.classroomConduct || 'Excellent',
      uniformAndNeatness: r?.uniformAndNeatness || 'Neat & Proper',
      homeworkRegularity: r?.homeworkRegularity || 'Always Regular',
      peerInteraction: r?.peerInteraction || 'Helpful & Polite',
      coCurricular: r?.coCurricular || 'Participates actively in morning assembly and sports.',
      overallConductGrade: r?.overallConductGrade || 'A+ (Exemplary)',
      strengths: r?.strengths || 'Polite, disciplined, and attentive in class.',
      improvementAreas: r?.improvementAreas || 'Keep up neat notebook work.',
      teacherRemarks: r?.teacherRemarks || 'Good progress and positive conduct.',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSaving(true);
    try {
      await apiRequest('/teacher/behaviour', {
        method: 'POST',
        body: JSON.stringify({
          studentId: editingStudent._id,
          className,
          section,
          term,
          ...form,
        }),
      });
      onToast('success', `Behaviour report saved for ${editingStudent.name}.`);
      setEditingStudent(null);
      loadBehaviour();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save behaviour report');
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
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold bg-white"
          >
            {TERMS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <span className="text-xs text-slate-500">
          Published behaviour reports appear immediately on Parent / Student Portal
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
              <tr>
                <th className="py-3.5 px-4">Roll #</th>
                <th className="py-3.5 px-4">Student Name</th>
                <th className="py-3.5 px-4">Conduct Grade</th>
                <th className="py-3.5 px-4">Punctuality & Homework</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Loading students...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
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
                    <td className="py-3 px-4">
                      {row.report ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold">
                          {row.report.overallConductGrade}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Not Evaluated</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {row.report
                        ? `${row.report.punctuality} • ${row.report.homeworkRegularity}`
                        : '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEditor(row)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-xs font-bold"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#F59E0B]" />
                        <span>{row.report ? 'Edit Report' : 'Evaluate Conduct'}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(editingStudent)}
        title={`Behaviour & Conduct Report — ${editingStudent?.name || ''}`}
        onClose={() => setEditingStudent(null)}
      >
        {editingStudent && (
          <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Punctuality</label>
              <select
                value={form.punctuality}
                onChange={(e) => setForm({ ...form, punctuality: e.target.value })}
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
                value={form.classroomConduct}
                onChange={(e) => setForm({ ...form, classroomConduct: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Excellent">Excellent</option>
                <option value="Good">Good</option>
                <option value="Satisfactory">Satisfactory</option>
                <option value="Needs Guidance">Needs Guidance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Uniform & Neatness</label>
              <select
                value={form.uniformAndNeatness}
                onChange={(e) => setForm({ ...form, uniformAndNeatness: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Neat & Proper">Neat & Proper</option>
                <option value="Satisfactory">Satisfactory</option>
                <option value="Needs Attention">Needs Attention</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Homework Regularity</label>
              <select
                value={form.homeworkRegularity}
                onChange={(e) => setForm({ ...form, homeworkRegularity: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Always Regular">Always Regular</option>
                <option value="Mostly Regular">Mostly Regular</option>
                <option value="Needs Follow-up">Needs Follow-up</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Peer Interaction</label>
              <select
                value={form.peerInteraction}
                onChange={(e) => setForm({ ...form, peerInteraction: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Helpful & Polite">Helpful & Polite</option>
                <option value="Cooperative">Cooperative</option>
                <option value="Reserved">Reserved</option>
                <option value="Needs Guidance">Needs Guidance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Overall Conduct Grade</label>
              <select
                value={form.overallConductGrade}
                onChange={(e) => setForm({ ...form, overallConductGrade: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold bg-white"
              >
                <option value="A+ (Exemplary)">A+ (Exemplary)</option>
                <option value="A (Very Good)">A (Very Good)</option>
                <option value="B+ (Good)">B+ (Good)</option>
                <option value="B (Satisfactory)">B (Satisfactory)</option>
                <option value="C (Needs Guidance)">C (Needs Guidance)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-600 mb-1">Co-Curricular Activities</label>
              <input
                type="text"
                value={form.coCurricular}
                onChange={(e) => setForm({ ...form, coCurricular: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-600 mb-1">Strengths & Positive Traits</label>
              <textarea
                rows={2}
                value={form.strengths}
                onChange={(e) => setForm({ ...form, strengths: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-600 mb-1">Areas for Growth</label>
              <textarea
                rows={2}
                value={form.improvementAreas}
                onChange={(e) => setForm({ ...form, improvementAreas: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-600 mb-1">Teacher Remarks</label>
              <input
                type="text"
                value={form.teacherRemarks}
                onChange={(e) => setForm({ ...form, teacherRemarks: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-200">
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
                <span>{saving ? 'Saving...' : 'Publish Behaviour Report'}</span>
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
