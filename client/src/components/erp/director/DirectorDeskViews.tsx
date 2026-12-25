import { useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarCheck,
  Clock,
  Eye,
  GraduationCap,
  IndianRupee,
  Lock,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { StatCard } from '../../common/StatCard';
import { ProfileAvatar } from '../../common/ProfileAvatar';
import { StudentProfileModal, TeacherProfileModal } from '../PersonProfileModals';
import { formatINR } from '../../../lib/constants';
import {
  AdmissionEnquiry,
  BehaviourReport,
  ExamResult,
  FeePayment,
  Homework,
  Notice,
  Student,
  Teacher,
} from '../../../types';

export interface DirectorScheduleLecture {
  day: string;
  className: string;
  section: string;
  periodNo: number;
  timeSlot: string;
  subject: string;
  room: string;
}

export interface DirectorOverviewData {
  targetDate: string;
  activeDay: string;
  kpis: {
    totalStudents: number;
    totalTeachers: number;
    todayAttendancePct: number;
    attendanceDateUsed: string;
    totalFeeCollected: number;
    totalPendingDues: number;
    newEnquiriesCount: number;
    totalEnquiriesCount: number;
    noticesCount: number;
    galleryCount: number;
    classesMarkedOnDate: number;
    totalActiveClasses: number;
    homeworkCount: number;
  };
  teacherSchedules: Array<{
    teacher: Teacher;
    todayLectures: DirectorScheduleLecture[];
    weeklyLectures: DirectorScheduleLecture[];
  }>;
  attendanceStatusByClass: Array<{
    className: string;
    section: string;
    enrolled: number;
    marked: boolean;
    present: number;
    absent: number;
    markedByName: string;
  }>;
  absentAlerts: Array<{
    studentId: string;
    name: string;
    admissionNo: string;
    className: string;
    section: string;
    fatherName: string;
    contactNo: string;
    remarks: string;
  }>;
  recentHomework: Homework[];
  recentResults: Array<Omit<ExamResult, 'studentId'> & { studentId: Student | string }>;
  recentBehaviour: Array<Omit<BehaviourReport, 'studentId'> & { studentId: Student | string }>;
  recentPayments: FeePayment[];
  recentEnquiries: AdmissionEnquiry[];
  notices: Notice[];
}

export function DirectorReadOnlyBanner({
  targetDate,
  onChangeDate,
}: {
  targetDate?: string;
  onChangeDate?: (val: string) => void;
}) {
  return (
    <div className="bg-gradient-to-r from-[#0F2152] to-[#1E3A8A] text-white rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-sm border border-amber-400/25">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#F59E0B] text-[#0F2152] flex items-center justify-center shrink-0">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-extrabold text-sm sm:text-base">
              Director Desk • Executive Read-Only Oversight
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-extrabold uppercase">
              View Only
            </span>
          </div>
          <p className="text-xs text-blue-100 mt-0.5">
            Monitor Principal analytics, Teacher live schedules, daily class attendance, homework, fees & profiles without editing records.
          </p>
        </div>
      </div>

      {onChangeDate && targetDate && (
        <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-white/15">
          <span className="text-xs font-bold text-amber-300">Activity Date:</span>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => onChangeDate(e.target.value)}
            className="bg-transparent text-xs font-bold text-white focus:outline-none [color-scheme:dark]"
          />
        </div>
      )}
    </div>
  );
}

export function DirectorOverviewTab({
  data,
  onNavigateTab,
}: {
  data: DirectorOverviewData;
  onNavigateTab: (tab: string) => void;
}) {
  const { kpis } = data;

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard
          title="Active Students"
          value={kpis.totalStudents}
          subtitle="Nursery to Class 8"
          icon={<GraduationCap className="w-6 h-6" />}
          accent="navy"
        />
        <StatCard
          title="Teaching Staff"
          value={kpis.totalTeachers}
          subtitle="Scheduled Faculty"
          icon={<Users className="w-6 h-6" />}
          accent="gold"
        />
        <StatCard
          title="Classes Marked"
          value={`${kpis.classesMarkedOnDate}/${kpis.totalActiveClasses}`}
          subtitle={`Attendance Rate: ${kpis.todayAttendancePct}%`}
          icon={<CalendarCheck className="w-6 h-6" />}
          accent="emerald"
        />
        <StatCard
          title="Fee Collected"
          value={formatINR(kpis.totalFeeCollected)}
          subtitle={`Pending: ${formatINR(kpis.totalPendingDues)}`}
          icon={<IndianRupee className="w-6 h-6" />}
          accent="gold"
        />
        <StatCard
          title="Admission Leads"
          value={kpis.newEnquiriesCount}
          subtitle={`Total Enquiries: ${kpis.totalEnquiriesCount}`}
          icon={<UserPlus className="w-6 h-6" />}
          accent="rose"
        />
      </div>

      {/* Attendance Coverage by Class + Teacher Today Lectures */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-[#1E3A8A]">
                Class Attendance Status ({data.targetDate})
              </h3>
              <p className="text-xs text-slate-500">
                Which teacher marked attendance today vs classes still pending
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('attendance')}
              className="text-xs font-bold text-[#1E3A8A] hover:underline"
            >
              View Full Sheet →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase">
                <tr>
                  <th className="py-2.5 px-3">Class</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Present / Absent</th>
                  <th className="py-2.5 px-3">Marked By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.attendanceStatusByClass.map((row) => (
                  <tr key={`${row.className}-${row.section}`}>
                    <td className="py-2.5 px-3 font-extrabold text-[#1E3A8A]">
                      {row.className}-{row.section} ({row.enrolled})
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          row.marked
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {row.marked ? 'Marked' : 'Pending'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-700">
                      {row.marked ? `${row.present} / ${row.absent}` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{row.markedByName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-extrabold text-[#1E3A8A]">
                Teacher Schedules Snapshot ({data.activeDay})
              </h3>
              <p className="text-xs text-slate-500">
                Which teacher is scheduled in which class & period right now
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('schedules')}
              className="text-xs font-bold text-[#1E3A8A] hover:underline"
            >
              All Schedules →
            </button>
          </div>
          <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
            {data.teacherSchedules.map(({ teacher, todayLectures }) => (
              <div
                key={teacher._id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ProfileAvatar name={teacher.name} photo={teacher.profilePhoto} size="sm" />
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 truncate">{teacher.name}</div>
                      <div className="text-[11px] text-slate-500">
                        Class Teacher: {teacher.classTeacherOf || 'None'}
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A] text-[11px] font-bold shrink-0">
                    {todayLectures.length} periods
                  </span>
                </div>
                {todayLectures.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {todayLectures.map((l, idx) => (
                      <span
                        key={`${l.periodNo}-${idx}`}
                        className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700"
                      >
                        P{l.periodNo} ({l.timeSlot}): <strong>{l.className}-{l.section}</strong> • {l.subject}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-400">No periods scheduled on {data.activeDay}.</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Homework Feed + Absent Alerts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#F59E0B]" /> Recent Teacher Homework Activity
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab('homework')}
              className="text-xs font-bold text-[#1E3A8A] hover:underline"
            >
              View All →
            </button>
          </div>
          <div className="space-y-2.5">
            {data.recentHomework.slice(0, 6).map((hw) => (
              <div key={hw._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-[#1E3A8A]">
                    {hw.className}-{hw.section} • {hw.subject}
                  </span>
                  <span className="text-slate-500">Due: {hw.dueDate}</span>
                </div>
                <div className="font-bold text-sm text-slate-900 mt-1">{hw.title}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Posted by: {hw.teacherName}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-base font-extrabold text-[#E11D48] mb-4">
            Absent Student Alerts ({data.targetDate})
          </h3>
          {data.absentAlerts.length === 0 ? (
            <p className="text-sm text-slate-500">No absent students recorded on {data.targetDate}.</p>
          ) : (
            <div className="space-y-2.5 max-h-[300px] overflow-y-auto">
              {data.absentAlerts.map((a) => (
                <div
                  key={`${a.studentId}-${a.className}`}
                  className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900">
                      {a.name} ({a.className}-{a.section})
                    </div>
                    <div className="text-xs text-slate-600">
                      Parent: {a.fatherName} • {a.contactNo}
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#E11D48]">{a.remarks}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function DirectorSchedulesTab({
  teacherSchedules,
  activeDay,
}: {
  teacherSchedules: DirectorOverviewData['teacherSchedules'];
  activeDay: string;
}) {
  const [selectedDay, setSelectedDay] = useState(activeDay || 'All');
  const [search, setSearch] = useState('');

  const filtered = teacherSchedules.filter(({ teacher }) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      teacher.name.toLowerCase().includes(q) ||
      teacher.employeeId.toLowerCase().includes(q) ||
      teacher.subjects.some((s) => s.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter teacher name or subject..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDay(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                selectedDay === d ? 'bg-[#1E3A8A] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {d === 'All' ? 'All Days' : d.slice(0, 3)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {filtered.map(({ teacher, weeklyLectures }) => {
          const dayLectures =
            selectedDay === 'All'
              ? weeklyLectures
              : weeklyLectures.filter((l) => l.day === selectedDay);

          return (
            <div key={teacher._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <ProfileAvatar name={teacher.name} photo={teacher.profilePhoto} size="md" />
                  <div className="min-w-0">
                    <h4 className="font-extrabold text-slate-900 truncate">{teacher.name}</h4>
                    <p className="text-xs text-slate-500">
                      {teacher.employeeId} • Class Teacher: {teacher.classTeacherOf || 'None'}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold shrink-0">
                  {dayLectures.length} Slots
                </span>
              </div>

              {dayLectures.length === 0 ? (
                <p className="text-xs text-slate-400">No lectures scheduled for {selectedDay}.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {dayLectures.map((l, idx) => (
                    <div
                      key={`${l.day}-${l.periodNo}-${idx}`}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
                    >
                      <div>
                        <span className="font-extrabold text-[#1E3A8A]">
                          {selectedDay === 'All' ? `${l.day.slice(0, 3)} • ` : ''}P{l.periodNo}
                        </span>
                        <span className="font-bold text-slate-900 ml-2">{l.subject}</span>
                        <span className="text-amber-700 font-semibold ml-2">
                          ({l.className}-{l.section}{l.room ? `, ${l.room}` : ''})
                        </span>
                      </div>
                      <span className="font-bold text-slate-600 shrink-0 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#F59E0B]" />
                        {l.timeSlot}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DirectorHomeworkAndAcademicsTab({
  homework,
  results,
  behaviour,
}: {
  homework: Homework[];
  results: DirectorOverviewData['recentResults'];
  behaviour: DirectorOverviewData['recentBehaviour'];
}) {
  const [sub, setSub] = useState<'homework' | 'results' | 'behaviour'>('homework');

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap gap-2">
        {[
          { id: 'homework', label: `Teacher Homework (${homework.length})`, icon: <BookOpen className="w-4 h-4" /> },
          { id: 'results', label: `Exam Results (${results.length})`, icon: <Award className="w-4 h-4" /> },
          { id: 'behaviour', label: `Behaviour Reports (${behaviour.length})`, icon: <ShieldCheck className="w-4 h-4" /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSub(item.id as typeof sub)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold ${
              sub === item.id ? 'bg-[#1E3A8A] text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {sub === 'homework' ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {homework.map((hw) => (
            <div key={hw._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1E3A8A] font-bold">
                  {hw.className}-{hw.section}
                </span>
                <span className="font-bold text-amber-700">Due: {hw.dueDate}</span>
              </div>
              <div className="text-xs font-extrabold uppercase text-slate-500">{hw.subject}</div>
              <h4 className="font-extrabold text-slate-900 text-sm">{hw.title}</h4>
              <p className="text-xs text-slate-600 leading-relaxed">{hw.description}</p>
              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 font-semibold">
                Teacher: {hw.teacherName}
              </div>
            </div>
          ))}
        </div>
      ) : sub === 'results' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
              <tr>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Class & Exam</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-4">Grade</th>
                <th className="py-3 px-4">Entered By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((r) => {
                const st = typeof r.studentId === 'object' ? r.studentId : null;
                return (
                  <tr key={r._id}>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {st?.name || 'Student'} <span className="text-xs text-slate-500">({st?.admissionNo || ''})</span>
                    </td>
                    <td className="py-3 px-4 text-xs font-semibold text-[#1E3A8A]">
                      {r.className}-{r.section} • {r.examType}
                    </td>
                    <td className="py-3 px-4 font-bold">
                      {r.totalObtained}/{r.totalMax} ({r.percentage}%)
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold">
                        {r.grade}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">{r.enteredBy || 'Faculty'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {behaviour.map((b) => {
            const st = typeof b.studentId === 'object' ? b.studentId : null;
            return (
              <div key={b._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-extrabold text-[#1E3A8A]">
                    {st?.name || 'Student'} ({b.className}-{b.section})
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-xs font-bold">
                    {b.overallConductGrade}
                  </span>
                </div>
                <div className="text-xs text-slate-600">
                  Punctuality: <strong>{b.punctuality}</strong> • Conduct: <strong>{b.classroomConduct}</strong> • Uniform: <strong>{b.uniformAndNeatness}</strong>
                </div>
                {b.teacherRemarks && <p className="text-xs text-slate-500">{b.teacherRemarks}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DirectorDirectoryReadOnlyTab({
  students,
  teachers,
}: {
  students: Student[];
  teachers: Teacher[];
}) {
  const [mode, setMode] = useState<'students' | 'teachers'>('students');
  const [search, setSearch] = useState('');
  const [viewStudent, setViewStudent] = useState<Student | null>(null);
  const [viewTeacher, setViewTeacher] = useState<Teacher | null>(null);

  const q = search.trim().toLowerCase();
  const filteredStudents = students.filter(
    (s) =>
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.admissionNo.toLowerCase().includes(q) ||
      s.className.toLowerCase().includes(q)
  );
  const filteredTeachers = teachers.filter(
    (t) =>
      !q ||
      t.name.toLowerCase().includes(q) ||
      t.employeeId.toLowerCase().includes(q) ||
      t.subjects.some((s) => s.toLowerCase().includes(q))
  );

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('students')}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              mode === 'students' ? 'bg-[#1E3A8A] text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Students ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('teachers')}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              mode === 'teachers' ? 'bg-[#1E3A8A] text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            Teachers & Staff ({teachers.length})
          </button>
        </div>

        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, ID, class..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      {mode === 'students' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
              <tr>
                <th className="py-3 px-4">Student</th>
                <th className="py-3 px-4">Adm. No. & Class</th>
                <th className="py-3 px-4">Parent / Contact</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((st) => (
                <tr key={st._id}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <ProfileAvatar name={st.name} photo={st.profilePhoto} size="sm" />
                      <div>
                        <div className="font-bold text-slate-900">{st.name}</div>
                        <div className="text-xs text-slate-500">{st.villageOrSector}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs font-bold text-[#1E3A8A]">
                    {st.admissionNo} • {st.className}-{st.section} (#{st.rollNo})
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <div className="font-semibold text-slate-800">{st.fatherName}</div>
                    <div className="text-slate-500">{st.contactNo}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                      {st.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setViewStudent(st)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-[#1E3A8A] text-xs font-bold hover:bg-blue-100"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredTeachers.map((t) => (
            <div key={t._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <ProfileAvatar name={t.name} photo={t.profilePhoto} size="md" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-amber-700">{t.employeeId}</div>
                  <h4 className="font-extrabold text-slate-900 truncate">{t.name}</h4>
                  <div className="text-xs text-[#1E3A8A] font-semibold">{t.qualification}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    Class Teacher: {t.classTeacherOf || 'None'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewTeacher(t)}
                className="p-2 rounded-lg bg-blue-50 text-[#1E3A8A] hover:bg-blue-100 shrink-0"
                title="View Profile"
              >
                <Eye className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Strictly read-only modals (no onEdit passed) */}
      <StudentProfileModal student={viewStudent} onClose={() => setViewStudent(null)} />
      <TeacherProfileModal teacher={viewTeacher} onClose={() => setViewTeacher(null)} />
    </div>
  );
}

export function DirectorNoticesReadOnlyTab({ notices }: { notices: Notice[] }) {
  const [filter, setFilter] = useState<'ALL' | 'All' | 'Teachers' | 'StudentsParents'>('ALL');

  const items = notices.filter((n) => {
    if (filter === 'ALL') return true;
    if (filter === 'Teachers') return n.targetAudience === 'Teachers' || n.targetAudience === 'All';
    if (filter === 'StudentsParents') return n.targetAudience === 'Students' || n.targetAudience === 'Parents' || n.targetAudience === 'All';
    return n.targetAudience === filter;
  });

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap gap-2">
        {[
          { key: 'ALL', label: `All Notices (${notices.length})` },
          { key: 'Teachers', label: 'For Teachers / Faculty' },
          { key: 'StudentsParents', label: 'For Students & Parents' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key as typeof filter)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold ${
              filter === t.key ? 'bg-[#1E3A8A] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
          No notices match this filter.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {items.map((n) => (
            <div key={n._id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    n.targetAudience === 'Teachers'
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-blue-50 text-[#1E3A8A]'
                  }`}
                >
                  {n.targetAudience === 'Teachers' ? 'Teachers Only' : n.targetAudience}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                  {n.senderRole === 'teacher' ? 'From Teacher' : 'From Principal'}
                </span>
              </div>
              <h4 className="font-extrabold text-slate-900">{n.title}</h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{n.content}</p>
              <div className="text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                {n.createdBy} • {new Date(n.createdAt).toLocaleString('en-IN')}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
