import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CheckCheck, Save } from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  PrimaryButton,
} from '@/components/AppUI';
import { OptionPicker } from '@/components/OptionPicker';
import { StudentProfileModal } from '@/components/PersonProfileModal';
import { ServiceLockedScreen } from '@/components/ServiceLockedScreen';
import {
  ATTENDANCE_STATUSES,
  CLASS_LIST,
  COLORS,
  SECTIONS,
  getTodayISO,
} from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { useSystemControl } from '@/context/SystemControlContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { showApiError, teacherApi } from '@/services/api';
import type { AttendanceRosterItem, AttendanceStatus, StudentProfile } from '@/types';

export default function TeacherAttendanceScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(teacher)' });

  const { user } = useAuth();
  const { getModuleBlock, refreshControl } = useSystemControl();
  const moduleBlock = getModuleBlock('attendance');
  const defaultClass = useMemo(() => {
    const ct = user?.teacherProfile?.classTeacherOf;
    if (ct && ct.includes('-')) {
      const cls = ct.split('-')[0];
      if ((CLASS_LIST as readonly string[]).includes(cls)) return cls;
    }
    const firstAssigned = user?.teacherProfile?.assignedClasses?.[0];
    if (firstAssigned && (CLASS_LIST as readonly string[]).includes(firstAssigned)) {
      return firstAssigned;
    }
    return 'Class 8';
  }, [user]);

  const [className, setClassName] = useState<string>(defaultClass);
  const [section, setSection] = useState<string>('A');
  const [date, setDate] = useState<string>(getTodayISO());
  const [roster, setRoster] = useState<AttendanceRosterItem[]>([]);
  const [studentMap, setStudentMap] = useState<Record<string, StudentProfile>>({});
  const [profileStudent, setProfileStudent] = useState<StudentProfile | null>(null);
  const [alreadyMarked, setAlreadyMarked] = useState(false);
  const [markedByName, setMarkedByName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadRoster = useCallback(async () => {
    try {
      setError('');
      const [res, rosterStudents] = await Promise.all([
        teacherApi.getAttendance(className, section, date.trim() || getTodayISO()),
        teacherApi.getStudents({ className, section }),
      ]);
      const nextMap: Record<string, StudentProfile> = {};
      for (const st of rosterStudents.students) {
        nextMap[st._id] = st;
      }
      setStudentMap(nextMap);
      setRoster(res.roster);
      setAlreadyMarked(res.alreadyMarked);
      setMarkedByName(res.markedByName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load class roster');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [className, date, section]);

  useEffect(() => {
    setLoading(true);
    void loadRoster();
  }, [loadRoster]);

  const updateStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setRoster((prev) =>
      prev.map((item) => (item.studentId === studentId ? { ...item, status } : item))
    );
  };

  const markAllPresent = () => {
    setRoster((prev) => prev.map((item) => ({ ...item, status: 'Present' })));
  };

  const counts = useMemo(() => {
    let p = 0;
    let a = 0;
    let l = 0;
    for (const r of roster) {
      if (r.status === 'Present') p += 1;
      else if (r.status === 'Absent') a += 1;
      else l += 1;
    }
    return { p, a, l };
  }, [roster]);

  const handleSave = async () => {
    if (roster.length === 0) {
      Alert.alert('No Students', 'No active students found in this class/section.');
      return;
    }
    setSaving(true);
    try {
      const res = await teacherApi.saveAttendance({
        date: date.trim() || getTodayISO(),
        className,
        section,
        records: roster.map((r) => ({
          studentId: r.studentId,
          status: r.status,
          remarks: r.remarks || '',
        })),
      });
      setAlreadyMarked(true);
      Alert.alert('Saved Successfully', res.message);
    } catch (err) {
      showApiError(err, 'Save Failed');
    } finally {
      setSaving(false);
    }
  };

  if (moduleBlock) {
    return <ServiceLockedScreen block={moduleBlock} onRetry={refreshControl} />;
  }

  return (
    <View style={styles.root}>
      <AppHeader
        title="Mark Attendance"
        subtitle={`${className} - Sec ${section} • ${date}`}
      />

      <View style={styles.controlsBar}>
        <View style={styles.pickerRow}>
          <OptionPicker
            label="Class"
            value={className}
            options={CLASS_LIST}
            onSelect={setClassName}
          />
          <View style={{ width: 96 }}>
            <OptionPicker
              label="Section"
              value={section}
              options={SECTIONS}
              onSelect={setSection}
            />
          </View>
          <View style={{ width: 118 }}>
            <Text style={styles.dateLabel}>Date</Text>
            <TextInput
              style={styles.dateInput}
              value={date}
              onChangeText={setDate}
              placeholder="YYYY-MM-DD"
            />
          </View>
        </View>

        <View style={styles.summaryStrip}>
          <View style={styles.countPills}>
            <Badge label={`P: ${counts.p}`} tone="success" />
            <Badge label={`A: ${counts.a}`} tone="danger" />
            <Badge label={`L: ${counts.l}`} tone="warning" />
          </View>
          <Pressable onPress={markAllPresent} style={styles.markAllBtn}>
            <CheckCheck size={14} color={COLORS.navy} />
            <Text style={styles.markAllText}>Mark All Present</Text>
          </Pressable>
        </View>

        {alreadyMarked ? (
          <Text style={styles.markedHint}>
            Attendance recorded{markedByName ? ` by ${markedByName}` : ''}. Tap Submit to update.
          </Text>
        ) : null}
      </View>

      {loading && roster.length === 0 ? (
        <LoadingView message={`Loading ${className} roster...`} />
      ) : (
        <FlatList
          data={roster}
          keyExtractor={(item) => item.studentId}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadRoster();
              }}
              colors={[COLORS.navy]}
            />
          }
          ListHeaderComponent={
            error ? (
              <View style={{ marginBottom: 10 }}>
                <ErrorBanner message={error} onRetry={() => void loadRoster()} />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyState
              title={`No students in ${className}-${section}`}
              subtitle="Try selecting another Class or Section above."
            />
          }
          renderItem={({ item }) => (
            <Card style={styles.studentRow}>
              <Pressable
                onPress={() => {
                  const full = studentMap[item.studentId];
                  if (full) setProfileStudent(full);
                }}
                style={{ flex: 1 }}
              >
                <Text style={styles.studentName}>
                  #{item.rollNo} {item.name}
                </Text>
                <Text style={styles.studentMeta}>
                  {item.admissionNo} • Father: {item.fatherName}
                </Text>
                <Text style={{ fontSize: 10, fontWeight: '700', color: COLORS.navy, marginTop: 2 }}>
                  Tap for profile →
                </Text>
              </Pressable>
              <View style={styles.toggleGroup}>
                {ATTENDANCE_STATUSES.map((st) => {
                  const active = item.status === st;
                  const activeColor =
                    st === 'Present'
                      ? COLORS.success
                      : st === 'Absent'
                      ? COLORS.danger
                      : COLORS.warning;
                  return (
                    <Pressable
                      key={st}
                      onPress={() => updateStudentStatus(item.studentId, st)}
                      style={[
                        styles.statusChip,
                        active && { backgroundColor: activeColor, borderColor: activeColor },
                      ]}
                    >
                      <Text style={[styles.statusText, active && { color: COLORS.white }]}>
                        {st === 'Present' ? 'P' : st === 'Absent' ? 'A' : 'L'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          )}
        />
      )}

      {roster.length > 0 ? (
        <View style={styles.footerBar}>
          <PrimaryButton
            title={`Submit Attendance (${roster.length} Students)`}
            onPress={() => void handleSave()}
            loading={saving}
            icon={<Save size={17} color={COLORS.white} />}
          />
        </View>
      ) : null}

      <StudentProfileModal student={profileStudent} onClose={() => setProfileStudent(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  controlsBar: {
    backgroundColor: COLORS.white,
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  pickerRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-end',
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  dateInput: {
    height: 44,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  countPills: {
    flexDirection: 'row',
    gap: 6,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.blueSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navy,
  },
  markedHint: {
    fontSize: 11,
    color: COLORS.success,
    fontWeight: '600',
  },
  listContent: {
    padding: 14,
    gap: 10,
    paddingBottom: 20,
  },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
  },
  studentName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  studentMeta: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
  toggleGroup: {
    flexDirection: 'row',
    gap: 6,
  },
  statusChip: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  footerBar: {
    padding: 12,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
