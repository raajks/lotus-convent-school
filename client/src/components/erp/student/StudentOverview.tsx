import { useState } from 'react';
import {
  CalendarCheck,
  IndianRupee,
  BookOpen,
  Award,
  BellRing,
  Printer,
  TrendingUp,
  ShieldCheck,
  Receipt,
} from 'lucide-react';
import { formatINR } from '../../../lib/constants';
import {
  BehaviourReport,
  ExamResult,
  FeePayment,
  FeeSummary,
  Homework,
  Notice,
  Student,
} from '../../../types';
import { Modal } from '../../common/Modal';
import { PrintableFeeReceipt } from '../../print/PrintableFeeReceipt';
import { PrintableReportCard } from '../../print/PrintableReportCard';
import { PrintableBehaviourReport } from '../../print/PrintableBehaviourReport';

export interface StudentDashboardData {
  student: Student;
  attendanceSummary: {
    totalDays: number;
    present: number;
    late: number;
    absent: number;
    percentage: number;
  };
  recentAttendance?: { date: string; status: 'Present' | 'Absent' | 'Late' }[];
  feeSummary: FeeSummary;
  recentPayments?: FeePayment[];
  recentHomework: Homework[];
  notices: Notice[];
  latestResult: ExamResult | null;
  results?: ExamResult[];
  latestBehaviour?: BehaviourReport | null;
}

export function StudentOverview({
  data,
  onNavigateTab,
}: {
  data: StudentDashboardData;
  onNavigateTab: (tab: string) => void;
}) {
  const {
    student,
    attendanceSummary,
    recentAttendance = [],
    feeSummary,
    recentPayments = [],
    latestResult,
    results = [],
    latestBehaviour,
  } = data;

  const [previewReceipt, setPreviewReceipt] = useState<FeePayment | null>(null);
  const [previewResult, setPreviewResult] = useState<ExamResult | null>(null);
  const [previewBehaviour, setPreviewBehaviour] = useState<BehaviourReport | null>(null);

  return (
    <div className="space-y-6">
      {/* Scholar Identity Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#1E3A8A] to-[#0F2152] text-white p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold">
            Scholar No: {student.admissionNo} • Roll #{student.rollNo}
          </span>
          <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-extrabold">
            {student.name} — Parent & Student Hub
          </h2>
          <p className="text-sm text-blue-100 mt-0.5">
            {student.className}-{student.section} • Parent: {student.fatherName} • {student.villageOrSector}
          </p>
        </div>
        <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-xs space-y-1">
          <div className="inline-flex items-center gap-1.5 text-amber-300 font-bold">
            <ShieldCheck className="w-4 h-4" /> Academic Session
          </div>
          <div className="text-white font-semibold">2026-27 • {student.status}</div>
        </div>
      </div>

      {/* Quick 6-Priority Navigation Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { id: 'fees', label: 'Fee Receipt', val: `${recentPayments.length} Paid`, icon: Receipt, tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
          { id: 'homework', label: 'Homework', val: `${data.recentHomework.length} Active`, icon: BookOpen, tone: 'text-amber-700 bg-amber-50 border-amber-200' },
          { id: 'attendance', label: 'Attendance', val: `${attendanceSummary.percentage}%`, icon: CalendarCheck, tone: 'text-[#1E3A8A] bg-blue-50 border-blue-200' },
          { id: 'report-card', label: 'Exam Result', val: latestResult ? `${latestResult.percentage}%` : 'Pending', icon: Award, tone: 'text-[#E11D48] bg-rose-50 border-rose-200' },
          { id: 'academic-report', label: 'Academic Report', val: `${results.length} Term(s)`, icon: TrendingUp, tone: 'text-[#1E3A8A] bg-indigo-50 border-indigo-200' },
          { id: 'behaviour', label: 'Behaviour Report', val: latestBehaviour ? latestBehaviour.overallConductGrade.split(' ')[0] : 'Pending', icon: ShieldCheck, tone: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateTab(item.id)}
              className={`rounded-2xl border p-3.5 text-left hover:shadow-md transition-shadow ${item.tone}`}
            >
              <div className="flex items-center justify-between">
                <Icon className="w-4 h-4" />
                <span className="text-xs font-extrabold">{item.val}</span>
              </div>
              <div className="mt-2 text-xs font-extrabold text-slate-900">{item.label} →</div>
            </button>
          );
        })}
      </div>

      {/* Main 6 Front-Screen Parent Cards (2-Column Balanced Grid) */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* 1. Fee Receipt & Dues */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
                <IndianRupee className="w-5 h-5 text-[#F59E0B]" /> Fee Ledger & Receipts
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('fees')}
                className="text-xs font-bold text-[#1E3A8A] hover:underline"
              >
                All Receipts →
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] font-bold text-emerald-700 uppercase">Total Paid</div>
                <div className="text-lg font-extrabold text-emerald-800">{formatINR(feeSummary.totalPaid)}</div>
              </div>
              <div
                className={`p-3 rounded-xl border ${
                  feeSummary.pendingDue > 0
                    ? 'bg-rose-50 border-rose-200'
                    : 'bg-emerald-50 border-emerald-200'
                }`}
              >
                <div className="text-[11px] font-bold text-slate-600 uppercase">Pending Due</div>
                <div
                  className={`text-lg font-extrabold ${
                    feeSummary.pendingDue > 0 ? 'text-[#E11D48]' : 'text-emerald-700'
                  }`}
                >
                  {formatINR(feeSummary.pendingDue)}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {recentPayments.length === 0 ? (
                <p className="text-sm text-slate-500">No fee receipts generated yet.</p>
              ) : (
                recentPayments.map((p) => (
                  <div
                    key={p._id}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                        {p.receiptNo} • {p.monthsCovered}
                      </div>
                      <div className="text-xs text-slate-500">
                        {p.paidDate} • {p.paymentMode} • <strong>{formatINR(p.totalAmount)}</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewReceipt(p)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-xs font-bold shrink-0"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#F59E0B]" /> Receipt
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* 2. Attendance Overview */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-emerald-600" /> Attendance Report
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('attendance')}
                className="text-xs font-bold text-[#1E3A8A] hover:underline"
              >
                Full Calendar →
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 mb-4 text-center">
              <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                <div className="text-lg font-extrabold text-[#1E3A8A]">{attendanceSummary.percentage}%</div>
                <div className="text-[10px] font-bold text-slate-600 uppercase">Overall</div>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-lg font-extrabold text-emerald-700">{attendanceSummary.present}</div>
                <div className="text-[10px] font-bold text-emerald-700 uppercase">Present</div>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-lg font-extrabold text-amber-700">{attendanceSummary.late}</div>
                <div className="text-[10px] font-bold text-amber-700 uppercase">Late</div>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200">
                <div className="text-lg font-extrabold text-[#E11D48]">{attendanceSummary.absent}</div>
                <div className="text-[10px] font-bold text-[#E11D48] uppercase">Absent</div>
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-slate-500 uppercase mb-2">
                Recent School Days
              </div>
              {recentAttendance.length === 0 ? (
                <p className="text-sm text-slate-500">Attendance records will appear here.</p>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {recentAttendance.map((d) => {
                    const badgeCls =
                      d.status === 'Present'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : d.status === 'Late'
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-rose-50 border-rose-200 text-rose-800';
                    return (
                      <div
                        key={d.date}
                        className={`p-2 rounded-xl border text-center ${badgeCls}`}
                      >
                        <div className="text-[10px] font-semibold">{d.date.slice(5)}</div>
                        <div className="text-xs font-extrabold mt-0.5">{d.status}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. Daily Homework */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#F59E0B]" /> Daily Homework
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('homework')}
              className="text-xs font-bold text-[#1E3A8A] hover:underline"
            >
              View All →
            </button>
          </div>
          <div className="space-y-3">
            {data.recentHomework.length === 0 ? (
              <p className="text-sm text-slate-500">No homework posted yet.</p>
            ) : (
              data.recentHomework.slice(0, 3).map((hw) => (
                <div key={hw._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-[#1E3A8A]">{hw.subject}</span>
                    <span className="font-bold text-[#E11D48]">Due: {hw.dueDate}</span>
                  </div>
                  <div className="font-bold text-sm text-slate-900">{hw.title}</div>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">{hw.description}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 4. Exam Result & Academic Report */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
                <Award className="w-5 h-5 text-[#E11D48]" /> Exam Result & Academic Report
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('academic-report')}
                className="text-xs font-bold text-[#1E3A8A] hover:underline"
              >
                Full Academic Report →
              </button>
            </div>

            {!latestResult ? (
              <p className="text-sm text-slate-500">Exam results have not been published yet.</p>
            ) : (
              <>
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <div className="text-xs font-bold text-slate-600">
                      {latestResult.examType} ({latestResult.academicYear})
                    </div>
                    <div className="text-xl font-extrabold text-[#1E3A8A]">
                      {latestResult.percentage}% • Grade {latestResult.grade}
                    </div>
                    <div className="text-xs text-slate-600">
                      Total: {latestResult.totalObtained} / {latestResult.totalMax}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewResult(latestResult)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-xs font-bold"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#F59E0B]" /> Print Report Card
                  </button>
                </div>

                {/* Subject-wise mini bars */}
                <div className="space-y-2">
                  {latestResult.subjects.slice(0, 5).map((sub) => {
                    const pct = Math.round((sub.obtainedMarks / sub.maxMarks) * 100);
                    return (
                      <div key={sub.subject} className="text-xs">
                        <div className="flex justify-between font-semibold text-slate-700 mb-0.5">
                          <span>{sub.subject}</span>
                          <span>
                            {sub.obtainedMarks}/{sub.maxMarks} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#1E3A8A]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* 5. Student Behaviour & Conduct Report */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" /> Behaviour & Conduct Report
              </h3>
              <button
                type="button"
                onClick={() => onNavigateTab('behaviour')}
                className="text-xs font-bold text-[#1E3A8A] hover:underline"
              >
                Full Report →
              </button>
            </div>

            {!latestBehaviour ? (
              <p className="text-sm text-slate-500">No behaviour report published yet.</p>
            ) : (
              <div className="space-y-3">
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-emerald-700">{latestBehaviour.term}</div>
                    <div className="text-lg font-extrabold text-emerald-900">
                      Conduct: {latestBehaviour.overallConductGrade}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewBehaviour(latestBehaviour)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Conduct Report
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Punctuality</span>
                    <span className="font-bold text-slate-900">{latestBehaviour.punctuality}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Classroom Conduct</span>
                    <span className="font-bold text-slate-900">{latestBehaviour.classroomConduct}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Homework Habit</span>
                    <span className="font-bold text-slate-900">{latestBehaviour.homeworkRegularity}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-slate-500 block">Uniform & Neatness</span>
                    <span className="font-bold text-slate-900">{latestBehaviour.uniformAndNeatness}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-slate-800">
                  <strong className="text-amber-900">Teacher Remark: </strong>
                  {latestBehaviour.teacherRemarks}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 6. School Notices & Circulars */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
              <BellRing className="w-5 h-5 text-[#F59E0B]" /> School Circulars & Notices
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('homework')}
              className="text-xs font-bold text-[#1E3A8A] hover:underline"
            >
              All Circulars →
            </button>
          </div>
          <div className="space-y-3">
            {data.notices.slice(0, 4).map((n) => (
              <div key={n._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-900">{n.title}</span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">
                    {n.category}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{n.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Print Modals directly from Parent Overview */}
      <Modal
        open={Boolean(previewReceipt)}
        title={`Official Fee Receipt — ${previewReceipt?.receiptNo || ''}`}
        onClose={() => setPreviewReceipt(null)}
        maxWidth="max-w-3xl"
        isPrintModal
      >
        {previewReceipt && <PrintableFeeReceipt receipt={previewReceipt} student={student} />}
      </Modal>

      <Modal
        open={Boolean(previewResult)}
        title={`Progress Report Card — ${previewResult?.examType || ''}`}
        onClose={() => setPreviewResult(null)}
        maxWidth="max-w-3xl"
        isPrintModal
      >
        {previewResult && <PrintableReportCard student={student} result={previewResult} />}
      </Modal>

      <Modal
        open={Boolean(previewBehaviour)}
        title={`Behaviour & Conduct Report — ${previewBehaviour?.term || ''}`}
        onClose={() => setPreviewBehaviour(null)}
        maxWidth="max-w-3xl"
        isPrintModal
      >
        {previewBehaviour && (
          <PrintableBehaviourReport student={student} report={previewBehaviour} />
        )}
      </Modal>
    </div>
  );
}
