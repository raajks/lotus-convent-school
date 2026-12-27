import { Users, BookOpen, CalendarCheck, Clock, BellRing, Lock } from 'lucide-react';
import { StatCard } from '../../common/StatCard';
import { AttendanceClassOption, Notice, Teacher, TimetablePeriod } from '../../../types';

export interface TeacherDashboardData {
  teacher: Teacher | null;
  allowedClasses?: AttendanceClassOption[];
  allowedAttendanceClasses?: AttendanceClassOption[];
  allowedSubjects?: string[];
  stats: {
    classTeacherStudents: number;
    homeworkPosted: number;
    markedClassesTodayCount: number;
    todayLecturesCount: number;
  };
  markedClassesToday: string[];
  todayLectures: (TimetablePeriod & { className: string; section: string })[];
  notices: Notice[];
}

export function TeacherOverview({
  data,
  onNavigateTab,
}: {
  data: TeacherDashboardData;
  onNavigateTab: (tab: string) => void;
}) {
  const assignedClasses = data.allowedClasses || [];
  const assignedSubjects = data.allowedSubjects || data.teacher?.subjects || [];

  return (
    <div className="space-y-6">
      {/* Assigned Scope Summary Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1E3A8A]">
            <Lock className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>Your Principal-Assigned Access Scope</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Classes:</span>
            {assignedClasses.length === 0 ? (
              <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">
                No classes assigned yet
              </span>
            ) : (
              assignedClasses.map((cls) => (
                <span
                  key={cls.label}
                  className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                    cls.isClassTeacher
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-blue-50 text-[#1E3A8A]'
                  }`}
                >
                  {cls.label}
                  {cls.isClassTeacher ? ' (Class Teacher)' : ''}
                </span>
              ))
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Subjects:</span>
            {assignedSubjects.length === 0 ? (
              <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">
                No subjects assigned yet
              </span>
            ) : (
              assignedSubjects.map((sub) => (
                <span
                  key={sub}
                  className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold"
                >
                  {sub}
                </span>
              ))
            )}
          </div>
        </div>
        <p className="text-xs text-slate-500 max-w-sm">
          Access is restricted strictly to students, homework, exam marks, and schedules within your assigned classes and subjects.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="My Students"
          value={data.stats.classTeacherStudents}
          subtitle={
            data.teacher?.classTeacherOf && data.teacher.classTeacherOf !== 'None'
              ? `Class Teacher: ${data.teacher.classTeacherOf}`
              : `${assignedClasses.length} Assigned Class${assignedClasses.length === 1 ? '' : 'es'}`
          }
          icon={<Users className="w-6 h-6" />}
          accent="navy"
        />
        <StatCard
          title="Today's Lectures"
          value={data.stats.todayLecturesCount}
          subtitle="Your scheduled periods"
          icon={<Clock className="w-6 h-6" />}
          accent="gold"
        />
        <StatCard
          title="My Subject Homework"
          value={data.stats.homeworkPosted}
          subtitle="Assigned classes & subjects"
          icon={<BookOpen className="w-6 h-6" />}
          accent="rose"
        />
        <StatCard
          title="Attendance Marked Today"
          value={data.stats.markedClassesTodayCount}
          subtitle={data.markedClassesToday.join(', ') || 'Pending for today'}
          icon={<CalendarCheck className="w-6 h-6" />}
          accent="emerald"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('attendance')}
          className="p-5 rounded-2xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-left shadow-sm transition-colors"
        >
          <div className="text-xs uppercase font-bold text-amber-300">Quick Action</div>
          <div className="text-lg font-extrabold mt-1">Mark Daily Attendance →</div>
          <p className="text-xs text-blue-100 mt-1">1-click "Mark All Present" &amp; quick toggles</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('homework')}
          className="p-5 rounded-2xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-left transition-colors"
        >
          <div className="text-xs uppercase font-bold text-amber-700">Academics</div>
          <div className="text-lg font-extrabold text-[#0F2152] mt-1">Assign Homework →</div>
          <p className="text-xs text-amber-900/80 mt-1">Post homework for your assigned subjects</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('marks')}
          className="p-5 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-left shadow-sm transition-colors"
        >
          <div className="text-xs uppercase font-bold text-[#E11D48]">Examinations</div>
          <div className="text-lg font-extrabold text-[#1E3A8A] mt-1">Enter Exam Marks →</div>
          <p className="text-xs text-slate-500 mt-1">Auto-calculates %, total &amp; grade</p>
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-base font-extrabold text-[#1E3A8A] mb-4">Today’s Lecture Schedule</h3>
          {data.todayLectures.length === 0 ? (
            <p className="text-sm text-slate-500">No lectures assigned for today.</p>
          ) : (
            <div className="space-y-3">
              {data.todayLectures.map((lec, i) => (
                <div
                  key={`${lec.periodNo}-${i}`}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900">
                      Period {lec.periodNo}: {lec.subject}
                    </div>
                    <div className="text-xs text-slate-500">
                      {lec.className}-{lec.section} • {lec.room || 'Classroom'}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#1E3A8A] text-xs font-bold">
                    {lec.timeSlot}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2 mb-4">
            <BellRing className="w-4 h-4 text-[#F59E0B]" /> Staff Notices &amp; Circulars
          </h3>
          <div className="space-y-3">
            {data.notices.map((n) => (
              <div key={n._id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-900">{n.title}</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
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
