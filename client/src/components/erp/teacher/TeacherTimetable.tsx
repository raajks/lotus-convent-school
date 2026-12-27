import { useEffect, useMemo, useState } from 'react';
import { Clock, Lock } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { TimetableDay, TimetablePeriod } from '../../../types';
import { ErpCardGridSkeleton } from '../../common/ErpSkeleton';

interface MyScheduleDay {
  day: string;
  lectures: (TimetablePeriod & { className: string; section: string })[];
}

export function TeacherTimetable() {
  const { user } = useAuth();
  const isTeacher = user?.role === 'teacher';

  const [mySchedule, setMySchedule] = useState<MyScheduleDay[]>([]);
  const [classTimetables, setClassTimetables] = useState<TimetableDay[]>([]);
  const [viewMode, setViewMode] = useState<'mine' | 'class'>('mine');
  const [selectedClassKey, setSelectedClassKey] = useState<string>('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ mySchedule: MyScheduleDay[]; classTimetables: TimetableDay[] }>('/teacher/timetable')
      .then((res) => {
        setMySchedule(res.mySchedule);
        setClassTimetables(res.classTimetables);
        if (res.classTimetables.length > 0) {
          setSelectedClassKey(`${res.classTimetables[0].className}-${res.classTimetables[0].section}`);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const classOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const tt of classTimetables) {
      const key = `${tt.className}-${tt.section}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(key);
      }
    }
    return list;
  }, [classTimetables]);

  const filteredClassTimetables = useMemo(() => {
    if (!selectedClassKey) return classTimetables;
    return classTimetables.filter((tt) => `${tt.className}-${tt.section}` === selectedClassKey);
  }, [classTimetables, selectedClassKey]);

  if (loading) {
    return <ErpCardGridSkeleton cards={4} cols={2} />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-[#1E3A8A] flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#F59E0B]" /> Weekly Lecture Schedule
          </h3>
          <p className="text-xs text-slate-500">
            {isTeacher
              ? 'Shows strictly periods and classes assigned to your profile by Principal Office'
              : 'Arranged by Principal Office — updates immediately across schedules'}
          </p>
        </div>

        {isTeacher ? (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-[#1E3A8A] text-xs font-extrabold">
            <Lock className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>My Assigned Lectures Only</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('mine')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                viewMode === 'mine' ? 'bg-[#1E3A8A] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              My Assigned Lectures
            </button>
            <button
              type="button"
              onClick={() => setViewMode('class')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                viewMode === 'class' ? 'bg-[#1E3A8A] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Class Timetable View
            </button>
            {viewMode === 'class' && classOptions.length > 0 && (
              <select
                value={selectedClassKey}
                onChange={(e) => setSelectedClassKey(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
              >
                {classOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {isTeacher || viewMode === 'mine' ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {mySchedule.map((day) => (
            <div key={day.day} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h4 className="font-extrabold text-[#1E3A8A] border-b border-slate-100 pb-2 mb-3">
                {day.day}
              </h4>
              {day.lectures.length === 0 ? (
                <p className="text-xs text-slate-400">No lectures scheduled.</p>
              ) : (
                <div className="space-y-2.5">
                  {day.lectures.map((lec, idx) => (
                    <div
                      key={`${lec.periodNo}-${idx}`}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/80"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#1E3A8A]">Period {lec.periodNo}</span>
                        <span className="text-slate-500 font-semibold">{lec.timeSlot}</span>
                      </div>
                      <div className="font-bold text-slate-900 text-sm mt-1">{lec.subject}</div>
                      <div className="text-xs text-amber-700 font-semibold mt-0.5">
                        {lec.className}-{lec.section}{lec.room ? ` • ${lec.room}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filteredClassTimetables.map((day) => (
            <div key={`${day.className}-${day.section}-${day.day}`} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <h4 className="font-extrabold text-[#1E3A8A] border-b border-slate-100 pb-2 mb-3">
                {day.day} — {day.className}-{day.section}
              </h4>
              {day.periods.length === 0 ? (
                <p className="text-xs text-slate-400">No periods scheduled.</p>
              ) : (
                <div className="space-y-2">
                  {day.periods.map((p) => (
                    <div
                      key={p.periodNo}
                      className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50"
                    >
                      <div>
                        <span className="font-extrabold text-[#1E3A8A] mr-2">P{p.periodNo}</span>
                        <span className="font-bold text-slate-900">{p.subject}</span>
                        <span className="text-slate-500 ml-2">({p.teacherName})</span>
                      </div>
                      <span className="font-semibold text-slate-600">{p.timeSlot}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
