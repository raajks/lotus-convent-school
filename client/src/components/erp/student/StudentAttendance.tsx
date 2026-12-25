import { useEffect, useState } from 'react';
import { Calendar } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { ErpCardGridSkeleton } from '../../common/ErpSkeleton';

interface AttendanceEntry {
  date: string;
  status: 'Present' | 'Absent' | 'Late';
  remarks?: string;
}

interface StudentAttendanceResponse {
  entries: AttendanceEntry[];
  summary: {
    totalDays: number;
    present: number;
    late: number;
    absent: number;
    percentage: number;
  };
}

export function StudentAttendance() {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [data, setData] = useState<StudentAttendanceResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<StudentAttendanceResponse>(`/student/attendance?month=${month}`)
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, [month]);

  const [yearNum, monthNum] = month.split('-').map(Number);
  const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
  const firstWeekday = new Date(yearNum, monthNum - 1, 1).getDay(); // 0=Sun

  const entryMap = new Map((data?.entries || []).map((e) => [e.date, e]));

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-extrabold text-[#1E3A8A]">Monthly Attendance Calendar</h3>
          <p className="text-xs text-slate-500">Visual attendance overview for parents & students</p>
        </div>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#1E3A8A]" />
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
          />
        </div>
      </div>

      {data && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 text-center">
            <div className="text-xs font-bold text-slate-500 uppercase">Overall %</div>
            <div className="text-2xl font-extrabold text-[#1E3A8A] mt-1">{data.summary.percentage}%</div>
          </div>
          <div className="bg-emerald-50 rounded-2xl border border-emerald-200 p-4 text-center">
            <div className="text-xs font-bold text-emerald-700 uppercase">Present</div>
            <div className="text-2xl font-extrabold text-emerald-800 mt-1">{data.summary.present}</div>
          </div>
          <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4 text-center">
            <div className="text-xs font-bold text-amber-700 uppercase">Late</div>
            <div className="text-2xl font-extrabold text-amber-800 mt-1">{data.summary.late}</div>
          </div>
          <div className="bg-rose-50 rounded-2xl border border-rose-200 p-4 text-center">
            <div className="text-xs font-bold text-[#E11D48] uppercase">Absent</div>
            <div className="text-2xl font-extrabold text-[#E11D48] mt-1">{data.summary.absent}</div>
          </div>
        </div>
      )}

      {/* Calendar Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        {loading ? (
          <ErpCardGridSkeleton cards={28} cols={7} />
        ) : (
          <>
            <div className="grid grid-cols-7 gap-2 text-center text-xs font-extrabold text-slate-500 uppercase mb-3">
              <div className="text-rose-500">Sun</div>
              <div>Mon</div>
              <div>Tue</div>
              <div>Wed</div>
              <div>Thu</div>
              <div>Fri</div>
              <div>Sat</div>
            </div>
            <div className="grid grid-cols-7 gap-2">
              {cells.map((dayNum, idx) => {
                if (!dayNum) {
                  return <div key={`empty-${idx}`} className="h-16 sm:h-20 rounded-xl bg-slate-50/50" />;
                }
                const iso = `${month}-${String(dayNum).padStart(2, '0')}`;
                const entry = entryMap.get(iso);
                const isSunday = new Date(yearNum, monthNum - 1, dayNum).getDay() === 0;

                let cellStyle = 'bg-slate-50 border-slate-200 text-slate-700';
                let label = isSunday ? 'Sun' : '—';
                if (entry?.status === 'Present') {
                  cellStyle = 'bg-emerald-50 border-emerald-200 text-emerald-900';
                  label = 'Present';
                } else if (entry?.status === 'Absent') {
                  cellStyle = 'bg-rose-50 border-rose-200 text-rose-900';
                  label = 'Absent';
                } else if (entry?.status === 'Late') {
                  cellStyle = 'bg-amber-50 border-amber-200 text-amber-900';
                  label = 'Late';
                }

                return (
                  <div
                    key={iso}
                    className={`h-16 sm:h-20 rounded-xl border p-2 flex flex-col justify-between ${cellStyle}`}
                  >
                    <span className="text-xs sm:text-sm font-extrabold">{dayNum}</span>
                    <span className="text-[10px] sm:text-xs font-bold truncate">{label}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500" /> Present
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#F59E0B]" /> Late
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#E11D48]" /> Absent
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
