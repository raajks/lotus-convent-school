import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCheck,
  CheckCircle2,
  ClipboardEdit,
  Phone,
  Save,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST, SECTIONS } from '../../../lib/constants';
import { ErpDashboardSkeleton, ErpModuleTableSkeleton } from '../../common/ErpSkeleton';
import { ProfileAvatar } from '../../common/ProfileAvatar';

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

interface SheetStudent {
  studentId: string;
  admissionNo: string;
  rollNo: number;
  name: string;
  fatherName: string;
  profilePhoto?: string;
  status: 'Present' | 'Absent' | 'Late';
  remarks: string;
}

export function AttendanceMonitor({
  onToast,
}: {
  onToast?: (type: 'success' | 'error', text: string) => void;
}) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const [subTab, setSubTab] = useState<'overview' | 'mark'>('overview');
  const [date, setDate] = useState(todayStr);
  const [data, setData] = useState<AttendanceMonitorData | null>(null);
  const [loading, setLoading] = useState(true);

  // Principal Attendance CRUD Sheet State
  const [sheetClass, setSheetClass] = useState<string>('Class 8');
  const [sheetSection, setSheetSection] = useState<string>('A');
  const [sheetDate, setSheetDate] = useState<string>(todayStr);
  const [roster, setRoster] = useState<SheetStudent[]>([]);
  const [sheetLoading, setSheetLoading] = useState(false);
  const [alreadyMarked, setAlreadyMarked] = useState(false);
  const [markedByName, setMarkedByName] = useState<string | null>(null);
  const [savingSheet, setSavingSheet] = useState(false);

  const loadMonitor = useCallback(async (selectedDate: string) => {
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
  }, []);

  const loadSheet = useCallback(async () => {
    setSheetLoading(true);
    try {
      const res = await apiRequest<{
        alreadyMarked: boolean;
        markedByName: string | null;
        roster: SheetStudent[];
      }>(
        `/admin/attendance/sheet?className=${encodeURIComponent(sheetClass)}&section=${sheetSection}&date=${sheetDate}`
      );
      setRoster(res.roster);
      setAlreadyMarked(res.alreadyMarked);
      setMarkedByName(res.markedByName);
    } catch (err) {
      onToast?.('error', err instanceof Error ? err.message : 'Failed to load class roster');
    } finally {
      setSheetLoading(false);
    }
  }, [onToast, sheetClass, sheetDate, sheetSection]);

  useEffect(() => {
    loadMonitor(date);
  }, [date, loadMonitor]);

  useEffect(() => {
    if (subTab === 'mark') {
      loadSheet();
    }
  }, [loadSheet, subTab]);

  const handleSaveSheet = async () => {
    if (roster.length === 0) return;
    setSavingSheet(true);
    try {
      const res = await apiRequest<{ message: string }>('/admin/attendance/sheet', {
        method: 'POST',
        body: JSON.stringify({
          date: sheetDate,
          className: sheetClass,
          section: sheetSection,
          records: roster.map((r) => ({
            studentId: r.studentId,
            status: r.status,
            remarks: r.remarks || '',
          })),
        }),
      });
      onToast?.('success', res.message);
      setAlreadyMarked(true);
      await Promise.all([loadSheet(), loadMonitor(date)]);
    } catch (err) {
      onToast?.('error', err instanceof Error ? err.message : 'Failed to save attendance');
    } finally {
      setSavingSheet(false);
    }
  };

  const handleDeleteSheet = async (cls: string, sec: string, targetDate: string) => {
    if (!window.confirm(`Clear recorded attendance for ${cls}-${sec} on ${targetDate}?`)) return;
    try {
      const res = await apiRequest<{ message: string }>(
        `/admin/attendance/sheet?className=${encodeURIComponent(cls)}&section=${sec}&date=${targetDate}`,
        { method: 'DELETE' }
      );
      onToast?.('success', res.message);
      await loadMonitor(date);
      if (subTab === 'mark') await loadSheet();
    } catch (err) {
      onToast?.('error', err instanceof Error ? err.message : 'Failed to clear attendance');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('overview')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              subTab === 'overview'
                ? 'bg-[#1E3A8A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Daily Monitor &amp; Alerts
          </button>
          <button
            type="button"
            onClick={() => setSubTab('mark')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
              subTab === 'mark'
                ? 'bg-[#1E3A8A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ClipboardEdit className="w-4 h-4 text-[#F59E0B]" />
            <span>Mark / Edit Any Class (CRUD)</span>
          </button>
        </div>

        {subTab === 'overview' && (
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#1E3A8A]" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
            />
          </div>
        )}
      </div>

      {subTab === 'mark' ? (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={sheetClass}
                onChange={(e) => setSheetClass(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold bg-white"
              >
                {CLASS_LIST.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={sheetSection}
                onChange={(e) => setSheetSection(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold bg-white"
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    Sec {s}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={sheetDate}
                onChange={(e) => setSheetDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setRoster((prev) => prev.map((r) => ({ ...r, status: 'Present' })))}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-extrabold"
              >
                <CheckCheck className="w-4 h-4" /> Mark All Present
              </button>
              {alreadyMarked && (
                <button
                  type="button"
                  onClick={() => handleDeleteSheet(sheetClass, sheetSection, sheetDate)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-extrabold"
                >
                  <Trash2 className="w-4 h-4" /> Clear Record
                </button>
              )}
              <button
                type="button"
                disabled={savingSheet || roster.length === 0}
                onClick={handleSaveSheet}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-xs sm:text-sm font-bold disabled:opacity-60"
              >
                <Save className="w-4 h-4 text-[#F59E0B]" />
                <span>{savingSheet ? 'Saving...' : alreadyMarked ? 'Update Sheet' : 'Save Attendance'}</span>
              </button>
            </div>
          </div>

          {alreadyMarked && markedByName && (
            <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-[#1E3A8A]">
              Already marked by {markedByName}. Any edits saved here update all ERP &amp; Parent portals immediately.
            </div>
          )}

          {sheetLoading ? (
            <ErpModuleTableSkeleton rows={6} cols={4} />
          ) : roster.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
              No active students found in {sheetClass}-{sheetSection}.
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600 font-bold">
                  <tr>
                    <th className="py-3 px-4">Roll #</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {roster.map((st) => (
                    <tr key={st.studentId} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-extrabold text-[#1E3A8A]">#{st.rollNo}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <ProfileAvatar name={st.name} photo={st.profilePhoto} size="sm" />
                          <div>
                            <div className="font-bold text-slate-900">{st.name}</div>
                            <div className="text-xs text-slate-500">{st.admissionNo}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
                          {(['Present', 'Absent', 'Late'] as const).map((status) => {
                            const active = st.status === status;
                            return (
                              <button
                                key={status}
                                type="button"
                                onClick={() =>
                                  setRoster((prev) =>
                                    prev.map((x) =>
                                      x.studentId === st.studentId ? { ...x, status } : x
                                    )
                                  )
                                }
                                className={`px-3 py-1 rounded-lg text-xs font-extrabold ${
                                  active
                                    ? status === 'Present'
                                      ? 'bg-emerald-600 text-white'
                                      : status === 'Absent'
                                      ? 'bg-[#E11D48] text-white'
                                      : 'bg-[#F59E0B] text-[#0F2152]'
                                    : 'text-slate-600 hover:bg-white'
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
                          onChange={(e) =>
                            setRoster((prev) =>
                              prev.map((x) =>
                                x.studentId === st.studentId ? { ...x, remarks: e.target.value } : x
                              )
                            )
                          }
                          placeholder="Optional note"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : loading || !data ? (
        <ErpDashboardSkeleton kpiCount={4} showBanner={false} />
      ) : (
        <>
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
                        <th className="py-2.5 px-3 text-center">P / L / A</th>
                        <th className="py-2.5 px-3 text-right">%</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.classWiseToday.map((c) => (
                        <tr key={`${c.className}-${c.section}`}>
                          <td className="py-2.5 px-3 font-bold text-slate-900">
                            {c.className}-{c.section}
                          </td>
                          <td className="py-2.5 px-3 text-center text-xs font-bold">
                            <span className="text-emerald-700">{c.present}</span> /{' '}
                            <span className="text-amber-600">{c.late}</span> /{' '}
                            <span className="text-rose-600">{c.absent}</span>
                          </td>
                          <td className="py-2.5 px-3 text-right font-extrabold text-[#1E3A8A]">
                            {c.percentage}%
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setSheetClass(c.className);
                                  setSheetSection(c.section);
                                  setSheetDate(data.date);
                                  setSubTab('mark');
                                }}
                                className="px-2 py-1 rounded bg-blue-50 text-[#1E3A8A] text-[11px] font-bold hover:bg-blue-100"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSheet(c.className, c.section, data.date)}
                                className="p-1 rounded text-rose-500 hover:bg-rose-50"
                                title="Clear Attendance"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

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
