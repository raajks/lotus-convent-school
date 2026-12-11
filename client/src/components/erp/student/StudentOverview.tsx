import { CalendarCheck, IndianRupee, BookOpen, Award, Bus, BellRing } from 'lucide-react';
import { StatCard } from '../../common/StatCard';
import { formatINR } from '../../../lib/constants';
import { ExamResult, FeeSummary, Homework, Notice, Student } from '../../../types';

export interface StudentDashboardData {
  student: Student;
  attendanceSummary: {
    totalDays: number;
    present: number;
    late: number;
    absent: number;
    percentage: number;
  };
  feeSummary: FeeSummary;
  recentHomework: Homework[];
  notices: Notice[];
  latestResult: ExamResult | null;
}

export function StudentOverview({
  data,
  onNavigateTab,
}: {
  data: StudentDashboardData;
  onNavigateTab: (tab: string) => void;
}) {
  const { student, attendanceSummary, feeSummary, latestResult } = data;

  return (
    <div className="space-y-6">
      {/* Scholar Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#1E3A8A] to-[#0F2152] text-white p-6 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-bold">
            Scholar No: {student.admissionNo} • Roll #{student.rollNo}
          </span>
          <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-extrabold">
            Welcome, {student.name}
          </h2>
          <p className="text-sm text-blue-100 mt-0.5">
            {student.className}-{student.section} • Parent: {student.fatherName} • {student.villageOrSector}
          </p>
        </div>
        <div className="px-4 py-2.5 rounded-2xl bg-white/10 border border-white/15 text-xs space-y-1">
          <div className="inline-flex items-center gap-1.5 text-amber-300 font-bold">
            <Bus className="w-4 h-4" /> Transport Route
          </div>
          <div className="text-white font-semibold">{student.transportRoute}</div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Attendance %"
          value={`${attendanceSummary.percentage}%`}
          subtitle={`${attendanceSummary.present} Present / ${attendanceSummary.totalDays} Days`}
          icon={<CalendarCheck className="w-6 h-6" />}
          accent="emerald"
        />
        <StatCard
          title="Pending Fee Due"
          value={formatINR(feeSummary.pendingDue)}
          subtitle={`Paid to Date: ${formatINR(feeSummary.totalPaid)}`}
          icon={<IndianRupee className="w-6 h-6" />}
          accent={feeSummary.pendingDue > 0 ? 'rose' : 'emerald'}
        />
        <StatCard
          title="Active Homework"
          value={data.recentHomework.length}
          subtitle="Subjects assigned"
          icon={<BookOpen className="w-6 h-6" />}
          accent="gold"
        />
        <StatCard
          title="Latest Result"
          value={latestResult ? `${latestResult.percentage}% (${latestResult.grade})` : 'Pending'}
          subtitle={latestResult ? latestResult.examType : 'Exam results'}
          icon={<Award className="w-6 h-6" />}
          accent="navy"
        />
      </div>

      {/* Homework & Notices */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-extrabold text-[#1E3A8A]">Latest Homework</h3>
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
              data.recentHomework.slice(0, 4).map((hw) => (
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

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
              <BellRing className="w-4 h-4 text-[#F59E0B]" /> School Circulars & Notices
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
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                    {n.category}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">{n.content}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
