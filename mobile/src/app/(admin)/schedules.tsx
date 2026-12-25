import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AlarmClock, Plus, Trash2 } from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  PrimaryButton,
} from '@/components/AppUI';
import { AvatarCircle } from '@/components/AvatarCircle';
import { OptionPicker } from '@/components/OptionPicker';
import {
  CLASS_LIST,
  COLORS,
  DAYS_OF_WEEK,
  SCHEDULE_BELL_PRESETS,
  SCHOOL_INFO,
  SECTIONS,
} from '@/constants/school';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { adminApi, showApiError } from '@/services/api';
import type { TeacherProfile, TimetableDayItem } from '@/types';

export default function AdminTeacherScheduleScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(admin)' });

  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [timetables, setTimetables] = useState<TimetableDayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Alarm-style Schedule Setter state
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [periodNo, setPeriodNo] = useState<number>(1);
  const [timeSlot, setTimeSlot] = useState<string>(SCHEDULE_BELL_PRESETS[0].timeSlot);
  const [selectedDays, setSelectedDays] = useState<string[]>(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
  const [className, setClassName] = useState<string>('Class 8');
  const [section, setSection] = useState<string>('A');
  const [subject, setSubject] = useState<string>('Mathematics');
  const [room, setRoom] = useState<string>('Room 101');

  const loadSchedules = useCallback(async () => {
    try {
      setError('');
      const res = await adminApi.getSchedules();
      setTeachers(res.teachers);
      setTimetables(res.timetables);
      if (!selectedTeacherId && res.teachers.length > 0) {
        const first = res.teachers[0];
        setSelectedTeacherId(first._id);
        if (first.subjects?.[0]) setSubject(first.subjects[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load teacher schedules');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedTeacherId]);

  useEffect(() => {
    void loadSchedules();
  }, [loadSchedules]);

  const activeTeacher = useMemo(
    () => teachers.find((t) => t._id === selectedTeacherId) || teachers[0] || null,
    [selectedTeacherId, teachers]
  );

  const toggleDay = (day: string) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? (prev.length > 1 ? prev.filter((d) => d !== day) : prev) : [...prev, day]
    );
  };

  const applyPreset = (pNo: number) => {
    setPeriodNo(pNo);
    const preset = SCHEDULE_BELL_PRESETS.find((x) => x.periodNo === pNo);
    if (preset) setTimeSlot(preset.timeSlot);
  };

  const handleAssignSlot = async () => {
    if (!activeTeacher) {
      Alert.alert('Validation', 'Please select a teacher first.');
      return;
    }
    if (!subject.trim() || !timeSlot.trim() || selectedDays.length === 0) {
      Alert.alert('Validation', 'Subject, Time Slot, and at least one weekday are required.');
      return;
    }

    setSaving(true);
    try {
      const res = await adminApi.saveScheduleSlot({
        teacherId: activeTeacher._id,
        days: selectedDays,
        className,
        section,
        periodNo,
        timeSlot: timeSlot.trim(),
        subject: subject.trim(),
        room: room.trim(),
      });
      Alert.alert('Schedule Synced', res.message || 'Lecture alarm updated on Teacher Portal.');
      await loadSchedules();
    } catch (err) {
      showApiError(err, 'Save Schedule Failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSlot = (day: string, cName: string, sec: string, pNo: number) => {
    Alert.alert(
      'Remove Scheduled Period',
      `Remove Period ${pNo} (${cName}-${sec}) on ${day}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            void adminApi
              .deleteScheduleSlot({ className: cName, section: sec, day, periodNo: pNo })
              .then(() => loadSchedules())
              .catch((err) => showApiError(err, 'Remove Failed'));
          },
        },
      ]
    );
  };

  const teacherWeeklyRows = useMemo(() => {
    if (!activeTeacher) return [];
    return DAYS_OF_WEEK.map((day) => {
      const entries: Array<{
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
            entries.push({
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
      entries.sort((a, b) => a.periodNo - b.periodNo);
      return { day, entries };
    });
  }, [activeTeacher, timetables]);

  if (loading && teachers.length === 0) {
    return (
      <View style={styles.root}>
        <AppHeader title="Teacher Schedules" subtitle="Principal Alarm-Style Scheduler" />
        <LoadingView message="Loading faculty schedules..." />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <AppHeader
        title="Teacher Schedules"
        subtitle={`${SCHOOL_INFO.name} • Alarm-Style Slot Setter`}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadSchedules();
            }}
            colors={[COLORS.navy]}
          />
        }
      >
        {error ? <ErrorBanner message={error} onRetry={() => void loadSchedules()} /> : null}

        <Card style={styles.alarmCard}>
          <View style={styles.alarmHeader}>
            <View style={styles.alarmIconBox}>
              <AlarmClock size={22} color={COLORS.navy} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.alarmTitle}>Fix Teacher Period & Alarm Time</Text>
              <Text style={styles.alarmSub}>
                Updates sync live to Teacher Today's Schedule & Director Desk
              </Text>
            </View>
          </View>

          {teachers.length > 0 ? (
            <OptionPicker
              label="Select Teacher"
              value={activeTeacher ? `${activeTeacher.name} (${activeTeacher.employeeId})` : ''}
              options={teachers.map((t) => `${t.name} (${t.employeeId})`)}
              onSelect={(label) => {
                const match = teachers.find((t) => `${t.name} (${t.employeeId})` === label);
                if (match) {
                  setSelectedTeacherId(match._id);
                  if (match.subjects?.[0]) setSubject(match.subjects[0]);
                }
              }}
            />
          ) : null}

          <View style={{ marginTop: 12 }}>
            <Text style={styles.fieldLbl}>Bell Period Preset (Tap to Set Time)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetRow}>
              {SCHEDULE_BELL_PRESETS.map((p) => {
                const active = periodNo === p.periodNo;
                return (
                  <Pressable
                    key={p.periodNo}
                    onPress={() => applyPreset(p.periodNo)}
                    style={[styles.presetPill, active && styles.presetPillActive]}
                  >
                    <Text style={[styles.presetNum, active && { color: COLORS.white }]}>P{p.periodNo}</Text>
                    <Text style={[styles.presetTime, active && { color: '#DBEAFE' }]}>{p.start}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={{ marginTop: 10 }}>
            <Text style={styles.fieldLbl}>Custom Bell Time Window</Text>
            <TextInput
              style={styles.input}
              value={timeSlot}
              onChangeText={setTimeSlot}
              placeholder="e.g. 08:00 AM - 08:40 AM"
            />
          </View>

          <View style={{ marginTop: 12 }}>
            <View style={styles.daysHeader}>
              <Text style={styles.fieldLbl}>Repeat Days (Mon – Sat)</Text>
              <Pressable onPress={() => setSelectedDays([...DAYS_OF_WEEK])}>
                <Text style={styles.allDaysLink}>All Mon–Sat</Text>
              </Pressable>
            </View>
            <View style={styles.dayGrid}>
              {DAYS_OF_WEEK.map((day) => {
                const active = selectedDays.includes(day);
                return (
                  <Pressable
                    key={day}
                    onPress={() => toggleDay(day)}
                    style={[styles.dayChip, active && styles.dayChipActive]}
                  >
                    <Text style={[styles.dayChipText, active && { color: COLORS.white }]}>
                      {day.slice(0, 3)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1.3 }}>
              <OptionPicker label="Class" value={className} options={CLASS_LIST} onSelect={setClassName} />
            </View>
            <View style={{ flex: 0.7 }}>
              <OptionPicker label="Section" value={section} options={SECTIONS} onSelect={setSection} />
            </View>
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1.3 }}>
              <Text style={styles.fieldLbl}>Subject *</Text>
              <TextInput
                style={styles.input}
                value={subject}
                onChangeText={setSubject}
                placeholder="Mathematics"
              />
            </View>
            <View style={{ flex: 0.7 }}>
              <Text style={styles.fieldLbl}>Room</Text>
              <TextInput
                style={styles.input}
                value={room}
                onChangeText={setRoom}
                placeholder="101"
              />
            </View>
          </View>

          <PrimaryButton
            title="Set & Sync Teacher Schedule"
            loading={saving}
            onPress={() => void handleAssignSlot()}
            icon={<Plus size={16} color={COLORS.white} />}
            style={{ marginTop: 14 }}
          />
        </Card>

        {activeTeacher ? (
          <Card style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <AvatarCircle name={activeTeacher.name} photo={activeTeacher.profilePhoto} size={42} />
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>{activeTeacher.name} — Weekly Schedule</Text>
                <Text style={styles.alarmSub}>
                  {activeTeacher.classTeacherOf && activeTeacher.classTeacherOf !== 'None'
                    ? `Class Teacher: ${activeTeacher.classTeacherOf}`
                    : activeTeacher.qualification}
                </Text>
              </View>
            </View>

            {teacherWeeklyRows.map((row) => (
              <View key={row.day} style={styles.daySection}>
                <View style={styles.dayHeaderRow}>
                  <Badge label={row.day} tone={row.entries.length > 0 ? 'navy' : 'neutral'} />
                  <Text style={styles.lectureCount}>
                    {row.entries.length} lecture{row.entries.length === 1 ? '' : 's'}
                  </Text>
                </View>

                {row.entries.length === 0 ? (
                  <Text style={styles.emptyDay}>No periods assigned on {row.day}.</Text>
                ) : (
                  row.entries.map((lec) => (
                    <View key={`${row.day}-${lec.className}-${lec.section}-${lec.periodNo}`} style={styles.slotRow}>
                      <View style={styles.slotPeriodBox}>
                        <Text style={styles.slotPeriodTxt}>P{lec.periodNo}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.slotSubject}>
                          {lec.subject} • {lec.className}-{lec.section}
                        </Text>
                        <Text style={styles.slotMeta}>
                          {lec.timeSlot}{lec.room ? ` • Room ${lec.room}` : ''}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => handleDeleteSlot(row.day, lec.className, lec.section, lec.periodNo)}
                        style={styles.delBtn}
                      >
                        <Trash2 size={14} color={COLORS.danger} />
                      </Pressable>
                    </View>
                  ))
                )}
              </View>
            ))}
          </Card>
        ) : (
          <EmptyState title="No Teachers Found" subtitle="Add faculty members on the Web ERP first." />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 28 },
  alarmCard: { borderColor: '#BFDBFE', backgroundColor: COLORS.white },
  alarmHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  alarmIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alarmTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navyDark },
  alarmSub: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  fieldLbl: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 5 },
  input: {
    height: 42,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    backgroundColor: COLORS.white,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  presetRow: { gap: 8, paddingVertical: 2 },
  presetPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  presetPillActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  presetNum: { fontSize: 12, fontWeight: '800', color: COLORS.navyDark },
  presetTime: { fontSize: 10, color: COLORS.muted, marginTop: 1 },
  daysHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  allDaysLink: { fontSize: 11, fontWeight: '800', color: COLORS.royalBlue },
  dayGrid: { flexDirection: 'row', gap: 6 },
  dayChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
  },
  dayChipActive: { backgroundColor: COLORS.gold, borderColor: COLORS.gold },
  dayChipText: { fontSize: 11, fontWeight: '800', color: COLORS.textSecondary },
  twoCol: { flexDirection: 'row', gap: 10, marginTop: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navyDark },
  daySection: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
    gap: 8,
  },
  dayHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  lectureCount: { fontSize: 11, fontWeight: '700', color: COLORS.muted },
  emptyDay: { fontSize: 12, color: COLORS.muted, fontStyle: 'italic' },
  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  slotPeriodBox: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotPeriodTxt: { color: COLORS.white, fontSize: 12, fontWeight: '800' },
  slotSubject: { fontSize: 13, fontWeight: '800', color: COLORS.navyDark },
  slotMeta: { fontSize: 11, color: COLORS.muted, marginTop: 1 },
  delBtn: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: COLORS.dangerBg,
  },
});
