import { useEffect, useState } from 'react';
import { Calendar, AlertTriangle, CheckCircle2, Phone } from 'lucide-react';
import { apiRequest } from '../../../lib/api';

interface AttendanceMonitorData {
  date: string;
  month: string;
  totalActiveStudents: number;
  classWiseToday: {
    className: string;
    section: string;
    total: number;
    present: number;
    late: number;
    absent: number;
    percentage: number;
    markedByName: string;
  }[];
  absentAlerts: {
    studentId: string;
    name: string;
    admissionNo: string;
    className: string;
    section: string;
    fatherName: string;
    contactNo: string;
    remarks: string;
  }[];
  monthlyReport: {
    className: string;
    section: string;
    daysMarked: number;
    presentSlots: number;
    totalSlots: number;
    avgPercentage: number;
  }[];
}

export function AttendanceMonitor() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayStr);
  const [data, setData] = useState<AttendanceMonitorData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMonitor = async (selectedDate: string) => {
    setLoading(true);
    try {
      const month = selectedDate.slice(0, 7);
      const res = await apiRequest<AttendanceMonitorData>(
        `/admin/attendance/monitor?date=${selectedDate}&month=${month}`
      );
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMonitor(date);
  }, [date]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-extrabold text-[#1E3A8A]">Daily & Monthly Attendance Monitor</h3>
          <p className="text-xs text-slate-500">
            Track class-wise daily registers, absent student alerts, and monthly attendance averages
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#1E3A8A]" />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
          />
        </div>
      </div>

      {loading || !data ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
          Loading attendance report...
        </div>
      ) : (
        <>
          {/* Absent Student Alerts */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h4 className="text-sm font-extrabold text-[#E11D48] flex items-center gap-2 mb-4">
              <AlertTriangle className="w-4 h-4" />
              Absent Student Alerts ({data.absentAlerts.length} on {data.date})
            </h4>
            {data.absentAlerts.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 p-3.5 rounded-xl border border-emerald-200">
                <CheckCircle2 className="w-4 h-4" />
                <span>No absent alerts recorded for {data.date}.</span>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.absentAlerts.map((ab) => (
                  <div
                    key={ab.studentId}
                    className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-slate-900">{ab.name}</span>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white text-[#1E3A8A]">
                          {ab.className}-{ab.section}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1">
                        Father: {ab.fatherName} ({ab.admissionNo})
                      </div>
                      <div className="text-[11px] text-rose-700 mt-1">{ab.remarks}</div>
                    </div>
                    <a
                      href={`tel:${ab.contactNo}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E3A8A] hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5" /> Call Parent: {ab.contactNo}
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Daily Class-Wise Stats */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h4 className="text-sm font-extrabold text-[#1E3A8A] mb-4">
                Class-wise Daily Attendance ({data.date})
              </h4>
              {data.classWiseToday.length === 0 ? (
                <p className="text-sm text-slate-500">No classes marked yet on {data.date}.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs text-slate-600 uppercase">
                      <tr>
                        <th className="py-2.5 px-3">Class</th>
                        <th className="py-2.5 px-3 text-center">Present</th>
                        <th className="py-2.5 px-3 text-center">Late</th>
                        <th className="py-2.5 px-3 text-center">Absent</th>
                        <th className="py-2.5 px-3 text-right">%</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.classWiseToday.map((c) => (
                        <tr key={`${c.className}-${c.section}`}>
                          <td className="py-2.5 px-3 font-bold text-slate-900">
                            {c.className}-{c.section}
                          </td>
                          <td className="py-2.5 px-3 text-center text-emerald-700 font-bold">{c.present}</td>
                          <td className="py-2.5 px-3 text-center text-amber-600 font-bold">{c.late}</td>
                          <td className="py-2.5 px-3 text-center text-rose-600 font-bold">{c.absent}</td>
                          <td className="py-2.5 px-3 text-right font-extrabold text-[#1E3A8A]">
                            {c.percentage}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Monthly Summary */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h4 className="text-sm font-extrabold text-[#1E3A8A] mb-4">
                Monthly Attendance Report ({data.month})
              </h4>
              {data.monthlyReport.length === 0 ? (
                <p className="text-sm text-slate-500">No monthly attendance records available.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-xs text-slate-600 uppercase">
                      <tr>
                        <th className="py-2.5 px-3">Class</th>
                        <th className="py-2.5 px-3 text-center">Days Marked</th>
                        <th className="py-2.5 px-3 text-center">Present Slots</th>
                        <th className="py-2.5 px-3 text-right">Avg %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.monthlyReport.map((m) => (
                        <tr key={`${m.className}-${m.section}`}>
                          <td className="py-2.5 px-3 font-bold text-slate-900">
                            {m.className}-{m.section}
                          </td>
                          <td className="py-2.5 px-3 text-center">{m.daysMarked}</td>
                          <td className="py-2.5 px-3 text-center">
                            {m.presentSlots} / {m.totalSlots}
                          </td>
                          <td className="py-2.5 px-3 text-right font-extrabold text-emerald-700">
                            {m.avgPercentage}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
