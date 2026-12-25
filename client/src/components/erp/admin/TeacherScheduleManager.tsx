import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlarmClock, CalendarDays, Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiRequest } from '../../../lib/api';
import { CLASS_LIST, DEFAULT_SUBJECTS, SECTIONS } from '../../../lib/constants';
import { SubjectItem, Teacher, TimetableDay } from '../../../types';
import { ErpCardGridSkeleton } from '../../common/ErpSkeleton';
import { ProfileAvatar } from '../../common/ProfileAvatar';

interface TeacherScheduleManagerProps {
  onToast: (type: 'success' | 'error', text: string) => void;
}

const WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

const BELL_PRESETS = [
  { periodNo: 1, start: '08:15', end: '08:55', label: 'P1 • 08:15–08:55' },
  { periodNo: 2, start: '08:55', end: '09:35', label: 'P2 • 08:55–09:35' },
  { periodNo: 3, start: '09:35', end: '10:15', label: 'P3 • 09:35–10:15' },
  { periodNo: 4, start: '10:35', end: '11:15', label: 'P4 • 10:35–11:15' },
  { periodNo: 5, start: '11:15', end: '11:55', label: 'P5 • 11:15–11:55' },
  { periodNo: 6, start: '11:55', end: '12:35', label: 'P6 • 11:55–12:35' },
];

function formatTime12Or24(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

function to24Hour(part: string): string {
  const m = part.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!m) return '08:15';
  let h = Number(m[1]);
  const mins = m[2];
  const mer = m[3]?.toUpperCase();
  if (mer === 'PM' && h < 12) h += 12;
  if (mer === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${mins}`;
}

export function TeacherScheduleManager({ onToast }: TeacherScheduleManagerProps) {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [timetables, setTimetables] = useState<TimetableDay[]>([]);
  const [subjectNames, setSubjectNames] = useState<string[]>(DEFAULT_SUBJECTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingOriginal, setEditingOriginal] = useState<{
    className: string;
    section: string;
    day: string;
    periodNo: number;
  } | null>(null);

  // Alarm-style builder state
  const [teacherId, setTeacherId] = useState('');
  const [className, setClassName] = useState<string>('Class 8');
  const [section, setSection] = useState<string>('A');
  const [periodNo, setPeriodNo] = useState<number>(1);
  const [startTime, setStartTime] = useState('08:15');
  const [endTime, setEndTime] = useState('08:55');
  const [selectedDays, setSelectedDays] = useState<string[]>(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
  const [subject, setSubject] = useState('Mathematics');
  const [room, setRoom] = useState('Room 204');

  // Viewer filter state
  const [viewMode, setViewMode] = useState<'teacher' | 'class'>('teacher');
  const [filterTeacherId, setFilterTeacherId] = useState('');
  const [filterClassKey, setFilterClassKey] = useState('Class 8-A');

  const loadSchedules = useCallback(async () => {
    setLoading(true);
    try {
      const [res, subRes] = await Promise.all([
        apiRequest<{ teachers: Teacher[]; timetables: TimetableDay[] }>('/admin/schedules'),
        apiRequest<{ subjects: SubjectItem[] }>('/admin/subjects').catch(() => ({ subjects: [] })),
      ]);
      setTeachers(res.teachers);
      setTimetables(res.timetables);
      if (subRes.subjects?.length) {
        setSubjectNames(subRes.subjects.map((s) => s.name));
      }
      if (res.teachers.length > 0) {
        setTeacherId((prev) => prev || res.teachers[0]._id);
        setFilterTeacherId((prev) => prev || res.teachers[0]._id);
        if (!subject && res.teachers[0].subjects[0]) {
          setSubject(res.teachers[0].subjects[0]);
        }
      }
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load teacher schedules');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadSchedules();
  }, [loadSchedules]);

  const handleTeacherPick = (id: string) => {
    setTeacherId(id);
    const chosen = teachers.find((t) => t._id === id);
    if (chosen?.subjects?.[0]) {
      setSubject(chosen.subjects[0]);
    }
    if (chosen?.classTeacherOf && chosen.classTeacherOf.includes('-')) {
      const idx = chosen.classTeacherOf.lastIndexOf('-');
      setClassName(chosen.classTeacherOf.slice(0, idx));
      setSection(chosen.classTeacherOf.slice(idx + 1));
    }
  };

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const applyBellPreset = (preset: (typeof BELL_PRESETS)[number]) => {
    setPeriodNo(preset.periodNo);
    setStartTime(preset.start);
    setEndTime(preset.end);
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherId || selectedDays.length === 0 || !subject.trim()) {
      onToast('error', 'Select teacher, at least one day, and subject.');
      return;
    }

    const timeSlot = `${formatTime12Or24(startTime)} - ${formatTime12Or24(endTime)}`;
    setSaving(true);
    try {
      const res = await apiRequest<{ message: string }>('/admin/schedules/slot', {
        method: 'POST',
        body: JSON.stringify({
          teacherId,
          days: selectedDays,
          className,
          section,
          periodNo,
          timeSlot,
          subject: subject.trim(),
          room: room.trim(),
          editOriginal: editingOriginal || undefined,
        }),
      });
      onToast('success', res.message);
      setEditingOriginal(null);
      await loadSchedules();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to save schedule');
    } finally {
      setSaving(false);
    }
  };

  const handleStartEditSlot = (params: {
    teacherId?: string;
    teacherName?: string;
    className: string;
    section: string;
    day: string;
    periodNo: number;
    timeSlot: string;
    subject: string;
    room?: string;
  }) => {
    const matchedTeacher =
      teachers.find((t) => params.teacherId && String(t._id) === String(params.teacherId)) ||
      teachers.find((t) => params.teacherName && t.name === params.teacherName) ||
      teachers[0];
    if (matchedTeacher) setTeacherId(matchedTeacher._id);
    setClassName(params.className);
    setSection(params.section);
    setPeriodNo(params.periodNo);
    const [sPart, ePart] = String(params.timeSlot || '08:15 AM - 08:55 AM').split('-');
    if (sPart) setStartTime(to24Hour(sPart));
    if (ePart) setEndTime(to24Hour(ePart));
    setSelectedDays([params.day]);
    setSubject(params.subject);
    setRoom(params.room || '');
    setEditingOriginal({
      className: params.className,
      section: params.section,
      day: params.day,
      periodNo: params.periodNo,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSlot = async (cls: string, sec: string, day: string, pNo: number) => {
    try {
      const res = await apiRequest<{ message: string }>(
        `/admin/schedules/slot?className=${encodeURIComponent(cls)}&section=${sec}&day=${day}&periodNo=${pNo}`,
        { method: 'DELETE' }
      );
      onToast('success', res.message);
      await loadSchedules();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to remove period');
    }
  };

  const activeTeacher = useMemo(
    () => teachers.find((t) => t._id === filterTeacherId) || teachers[0] || null,
    [filterTeacherId, teachers]
  );

  const teacherWeekRows = useMemo(() => {
    if (!activeTeacher) return [];
    return WEEK_DAYS.map((day) => {
      const lectures: Array<{
        className: string;
        section: string;
        periodNo: number;
        timeSlot: string;
        subject: string;
        room?: string;
      }> = [];
      for (const tt of timetables.filter((t) => t.day === day)) {
        for (const p of tt.periods) {
          if (
            (p.teacherId && String(p.teacherId) === String(activeTeacher._id)) ||
            p.teacherName === activeTeacher.name
          ) {
            lectures.push({
              className: tt.className,
              section: tt.section,
              periodNo: p.periodNo,
              timeSlot: p.timeSlot,
              subject: p.subject,
              room: p.room,
            });
          }
        }
      }
      lectures.sort((a, b) => a.periodNo - b.periodNo);
      return { day, lectures };
    });
  }, [activeTeacher, timetables]);

  const classTimetables = useMemo(() => {
    return timetables.filter((tt) => `${tt.className}-${tt.section}` === filterClassKey);
  }, [filterClassKey, timetables]);

  const classOptions = useMemo(
    () => CLASS_LIST.flatMap((c) => SECTIONS.map((s) => `${c}-${s}`)),
    []
  );

  return (
    <div className="space-y-6">
      {/* Alarm-Style Schedule Composer */}
      <form
        onSubmit={handleSaveSlot}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlarmClock className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-[#1E3A8A]">
                Set Teacher Lecture Schedule (Alarm-Style Time Setter)
              </h3>
              <p className="text-xs text-slate-500">
                Assign Teacher, Time Slot, Repeat Days, Class & Subject — syncs immediately to Teacher’s Today Schedule & Director Desk
              </p>
            </div>
          </div>
        </div>

        {/* Bell Quick Presets */}
        <div>
          <span className="block text-[11px] font-bold uppercase text-slate-500 mb-2">
            Quick School Bell Presets (1-Click Time Fill)
          </span>
          <div className="flex flex-wrap gap-2">
            {BELL_PRESETS.map((p) => (
              <button
                key={p.periodNo}
                type="button"
                onClick={() => applyBellPreset(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                  periodNo === p.periodNo && startTime === p.start
                    ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-blue-50'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-xs font-bold text-slate-600 mb-1">Select Teacher *</label>
            <select
              value={teacherId}
              onChange={(e) => handleTeacherPick(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white"
            >
              {teachers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name} ({t.subjects.join(', ') || t.employeeId})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Start Time (Alarm) *</label>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">End Time *</label>
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Class *</label>
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white"
            >
              {CLASS_LIST.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Section *</label>
            <select
              value={section}
              onChange={(e) => setSection(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white"
            >
              {SECTIONS.map((s) => (
                <option key={s} value={s}>
                  Section {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Period No. *</label>
            <select
              value={periodNo}
              onChange={(e) => setPeriodNo(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold bg-white"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  Period {n}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Subject *</label>
            <input
              type="text"
              required
              list="lcs-subjects-list"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Mathematics"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <datalist id="lcs-subjects-list">
              {subjectNames.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Room / Lab (Optional)</label>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Room 204 / Science Lab"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="lg:col-span-3">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-600">
                Repeat Schedule Days (Like Alarm Repeat) *
              </label>
              <button
                type="button"
                onClick={() =>
                  setSelectedDays((prev) =>
                    prev.length === WEEK_DAYS.length ? ['Monday'] : [...WEEK_DAYS]
                  )
                }
                className="text-[11px] font-bold text-[#1E3A8A] hover:underline"
              >
                {selectedDays.length === WEEK_DAYS.length ? 'Only Monday' : 'Select All (Mon–Sat)'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {WEEK_DAYS.map((day) => {
                const active = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all ${
                      active
                        ? 'bg-[#F59E0B] border-[#F59E0B] text-[#0F2152] shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {editingOriginal && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-amber-900">
              Editing Slot: Period {editingOriginal.periodNo} on {editingOriginal.day} ({editingOriginal.className}-{editingOriginal.section})
            </span>
            <button
              type="button"
              onClick={() => setEditingOriginal(null)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-amber-300 font-bold text-slate-700"
            >
              <X className="w-3 h-3" /> Cancel Edit
            </button>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 flex-wrap gap-3">
          <div className="text-xs font-semibold text-slate-600">
            Preview Slot: <strong className="text-[#1E3A8A]">{formatTime12Or24(startTime)} - {formatTime12Or24(endTime)}</strong> •{' '}
            <strong className="text-amber-700">{className}-{section}</strong> ({selectedDays.length} day{selectedDays.length > 1 ? 's' : ''})
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1E3A8A] hover:bg-[#0F2152] text-white text-sm font-bold shadow-sm disabled:opacity-60"
          >
            <Plus className="w-4 h-4 text-[#F59E0B]" />
            <span>{saving ? 'Saving Schedule...' : editingOriginal ? 'Update Timetable Slot' : 'Save & Sync Schedule'}</span>
          </button>
        </div>
      </form>

      {/* Schedule Viewer */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#F59E0B]" />
            <h3 className="text-base font-extrabold text-[#1E3A8A]">
              Live Teacher & Class Timetables
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('teacher')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                viewMode === 'teacher' ? 'bg-[#1E3A8A] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              By Teacher
            </button>
            <button
              type="button"
              onClick={() => setViewMode('class')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold ${
                viewMode === 'class' ? 'bg-[#1E3A8A] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              By Class
            </button>

            {viewMode === 'teacher' ? (
              <select
                value={filterTeacherId}
                onChange={(e) => setFilterTeacherId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
              >
                {teachers.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                  </option>
                ))}
              </select>
            ) : (
              <select
                value={filterClassKey}
                onChange={(e) => setFilterClassKey(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold bg-white"
              >
                {classOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {loading ? (
          <ErpCardGridSkeleton cards={3} cols={1} />
        ) : viewMode === 'teacher' && activeTeacher ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-blue-50/70 border border-blue-200">
              <ProfileAvatar name={activeTeacher.name} photo={activeTeacher.profilePhoto} size="sm" />
              <div>
                <div className="font-extrabold text-[#1E3A8A] text-sm">{activeTeacher.name}</div>
                <div className="text-xs text-slate-600">
                  {activeTeacher.qualification} • Class Teacher: {activeTeacher.classTeacherOf || 'None'}
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
              {teacherWeekRows.map((row) => (
                <div key={row.day} className="rounded-xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/60">
                  <h4 className="font-extrabold text-[#1E3A8A] text-sm border-b border-slate-200 pb-1.5">
                    {row.day}
                  </h4>
                  {row.lectures.length === 0 ? (
                    <p className="text-xs text-slate-400">No periods assigned.</p>
                  ) : (
                    row.lectures.map((lec) => (
                      <div
                        key={`${lec.periodNo}-${lec.className}`}
                        className="bg-white rounded-xl border border-slate-200 p-3 flex items-start justify-between gap-2"
                      >
                        <div className="text-xs space-y-0.5">
                          <div className="font-extrabold text-[#1E3A8A]">
                            P{lec.periodNo} • {lec.timeSlot}
                          </div>
                          <div className="font-bold text-slate-900">{lec.subject}</div>
                          <div className="text-amber-700 font-semibold">
                            {lec.className}-{lec.section}{lec.room ? ` • ${lec.room}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleStartEditSlot({
                                teacherId: activeTeacher._id,
                                teacherName: activeTeacher.name,
                                className: lec.className,
                                section: lec.section,
                                day: row.day,
                                periodNo: lec.periodNo,
                                timeSlot: lec.timeSlot,
                                subject: lec.subject,
                                room: lec.room,
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-[#1E3A8A]"
                            title="Edit slot"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteSlot(lec.className, lec.section, row.day, lec.periodNo)
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete slot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {WEEK_DAYS.map((day) => {
              const doc = classTimetables.find((t) => t.day === day);
              return (
                <div key={day} className="rounded-xl border border-slate-200 p-4 space-y-2.5 bg-slate-50/60">
                  <h4 className="font-extrabold text-[#1E3A8A] text-sm border-b border-slate-200 pb-1.5">
                    {day} ({filterClassKey})
                  </h4>
                  {!doc || doc.periods.length === 0 ? (
                    <p className="text-xs text-slate-400">No periods scheduled.</p>
                  ) : (
                    doc.periods.map((p) => (
                      <div
                        key={p.periodNo}
                        className="bg-white rounded-xl border border-slate-200 p-3 flex items-start justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-extrabold text-[#1E3A8A]">
                            P{p.periodNo} • {p.timeSlot}
                          </div>
                          <div className="font-bold text-slate-900">{p.subject}</div>
                          <div className="text-slate-600">{p.teacherName}{p.room ? ` • ${p.room}` : ''}</div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleStartEditSlot({
                                teacherId: p.teacherId,
                                teacherName: p.teacherName,
                                className: doc.className,
                                section: doc.section,
                                day,
                                periodNo: p.periodNo,
                                timeSlot: p.timeSlot,
                                subject: p.subject,
                                room: p.room,
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-[#1E3A8A]"
                            title="Edit slot"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteSlot(doc.className, doc.section, day, p.periodNo)
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Delete slot"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
