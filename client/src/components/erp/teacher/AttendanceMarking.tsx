import { useEffect, useState } from 'react';
import { CheckCheck, Save, CalendarCheck } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST, SECTIONS } from '../../../lib/constants';

interface RosterStudent {
  studentId: string;
  admissionNo: string;
  rollNo: number;
  name: string;
  fatherName: string;
  status: 'Present' | 'Absent' | 'Late';
  remarks: string;
}

interface AttendanceMarkingProps {
  defaultClass?: string;
  onToast: (type: 'success' | 'error', text: string) => void;
}

export function AttendanceMarking({ defaultClass = 'Class 8', onToast }: AttendanceMarkingProps) {
  const [className, setClassName] = useState(defaultClass);
  const [section, setSection] = useState('A');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [alreadyMarked, setAlreadyMarked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadRoster = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{
        alreadyMarked: boolean;
        roster: RosterStudent[];
      }>(`/teacher/attendance?className=${encodeURIComponent(className)}&section=${section}&date=${date}`);
      setRoster(res.roster);
      setAlreadyMarked(res.alreadyMarked);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load class roster');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoster();
  }, [className, section, date]);

  const setStudentStatus = (studentId: string, status: 'Present' | 'Absent' | 'Late') => {
    setRoster((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, status } : row))
    );
  };

  const setStudentRemarks = (studentId: string, remarks: string) => {
    setRoster((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, remarks } : row))
    );
  };

  const markAllPresent = () => {
    setRoster((prev) => prev.map((row) => ({ ...row, status: 'Present', remarks: '' })));
    onToast('success', 'All students toggled to Present. Click Save Attendance to confirm.');
  };

  const handleSave = async () => {
    if (roster.length === 0) return;
    setSaving(true);
    try {
      await apiRequest('/teacher/attendance', {
        method: 'POST',
        body: JSON.stringify({
          date,
          className,
          section,
          records: roster.map((r) => ({
            studentId: r.studentId,
            status: r.status,
            remarks: r.remarks,
          })),
        }),
      });
      setAlreadyMarked(true);
      onToast('success', `Attendance saved for ${className}-${section} (${date}).`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const counts = {
    present: roster.filter((r) => r.status === 'Present').length,
    absent: roster.filter((r) => r.status === 'Absent').length,
    late: roster.filter((r) => r.status === 'Late').length,
  };

  return (
    <div className="space-y-5">
      {/* Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Class</label>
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
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Section</label>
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
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={markAllPresent}
            disabled={roster.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-sm font-bold"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All Present</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || roster.length === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-sm font-bold shadow-sm"
          >
            <Save className="w-4 h-4 text-[#F59E0B]" />
            <span>{saving ? 'Saving...' : 'Save Attendance'}</span>
          </button>
        </div>
      </div>

      {/* Live Status Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 px-5 py-3.5 text-xs sm:text-sm">
        <div className="flex items-center gap-2 font-bold text-[#1E3A8A]">
          <CalendarCheck className="w-4 h-4 text-[#F59E0B]" />
          <span>
            {className}-{section} • {date}
          </span>
          {alreadyMarked && (
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-extrabold">
              Already Marked (Editable)
            </span>
          )}
        </div>
        <div className="flex items-center gap-4 font-bold">
          <span className="text-emerald-700">Present: {counts.present}</span>
          <span className="text-amber-600">Late: {counts.late}</span>
          <span className="text-[#E11D48]">Absent: {counts.absent}</span>
        </div>
      </div>

      {/* Student Roster Sheet */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading class students...</div>
        ) : roster.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            No active students enrolled in {className}-{section}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
                <tr>
                  <th className="py-3 px-4 w-20">Roll No.</th>
                  <th className="py-3 px-4">Student Name & Adm. No.</th>
                  <th className="py-3 px-4">Quick Attendance Toggle</th>
                  <th className="py-3 px-4">Remarks (Optional)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {roster.map((st) => (
                  <tr key={st.studentId} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-extrabold text-[#1E3A8A]">#{st.rollNo}</td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{st.name}</div>
                      <div className="text-xs text-slate-500">
                        {st.admissionNo} • S/o {st.fatherName}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
                        {(['Present', 'Absent', 'Late'] as const).map((status) => {
                          const active = st.status === status;
                          const activeStyles =
                            status === 'Present'
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : status === 'Absent'
                              ? 'bg-[#E11D48] text-white shadow-sm'
                              : 'bg-[#F59E0B] text-[#0F2152] shadow-sm';
                          return (
                            <button
                              key={status}
                              type="button"
                              onClick={() => setStudentStatus(st.studentId, status)}
                              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                                active ? activeStyles : 'text-slate-600 hover:bg-white'
                              }`}
                            >
                              {status}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={st.remarks}
                        onChange={(e) => setStudentRemarks(st.studentId, e.target.value)}
                        placeholder="e.g., Medical leave, arrived 10 min late"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
