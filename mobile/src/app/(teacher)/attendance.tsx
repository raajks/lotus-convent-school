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
import { router } from 'expo-router';
import { CheckCheck, Lock, Save } from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  HeaderBellButton,
  LoadingView,
  PrimaryButton,
} from '@/components/AppUI';
import { AvatarCircle } from '@/components/AvatarCircle';
import { OptionPicker } from '@/components/OptionPicker';
import { StudentProfileModal } from '@/components/PersonProfileModal';
import { ServiceLockedScreen } from '@/components/ServiceLockedScreen';
import {
  ATTENDANCE_STATUSES,
  COLORS,
  getTodayISO,
} from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { useSystemControl } from '@/context/SystemControlContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { showApiError, teacherApi } from '@/services/api';
import type {
  AttendanceClassOption,
  AttendanceRosterItem,
  AttendanceStatus,
  StudentProfile,
} from '@/types';

export default function TeacherAttendanceScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(teacher)' });

  const { user } = useAuth();
  const { getModuleBlock, refreshControl } = useSystemControl();
  const moduleBlock = getModuleBlock('attendance');

  const [serverAllowed, setServerAllowed] = useState<AttendanceClassOption[] | null>(null);
  const allowedClasses = useMemo<AttendanceClassOption[]>(
    () => serverAllowed ?? user?.allowedAttendanceClasses ?? [],
    [serverAllowed, user?.allowedAttendanceClasses]
  );

  const [selectedLabel, setSelectedLabel] = useState<string>(
    allowedClasses[0]?.label || ''
  );

  useEffect(() => {
    if (allowedClasses.length === 0) return;
    if (!allowedClasses.some((c) => c.label === selectedLabel)) {
      setSelectedLabel(allowedClasses[0].label);
    }
  }, [allowedClasses, selectedLabel]);

  const activeClass = useMemo(
    () => allowedClasses.find((c) => c.label === selectedLabel) || allowedClasses[0] || null,
    [allowedClasses, selectedLabel]
  );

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
    if (!activeClass) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      setError('');
      const [res, rosterStudents] = await Promise.all([
        teacherApi.getAttendance(
          activeClass.className,
          activeClass.section,
          date.trim() || getTodayISO()
        ),
        teacherApi.getStudents({
          className: activeClass.className,
          section: activeClass.section,
        }),
      ]);
      if (res.allowedClasses && res.allowedClasses.length > 0) {
        setServerAllowed(res.allowedClasses);
      }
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
  }, [activeClass, date]);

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
    for (const r of roster) {
      if (r.status === 'Absent') a += 1;
      else p += 1;
    }
    return { p, a };
  }, [roster]);

  const handleSave = async () => {
    if (!activeClass) return;
    if (roster.length === 0) {
      Alert.alert('No Students', 'No active students found in this class/section.');
      return;
    }
    setSaving(true);
    try {
      const res = await teacherApi.saveAttendance({
        date: date.trim() || getTodayISO(),
        className: activeClass.className,
        section: activeClass.section,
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
        subtitle={
          activeClass
            ? `${activeClass.label} • ${date}`
            : 'Assigned Class Restricted'
        }
        rightElement={<HeaderBellButton />}
      />

      {!activeClass ? (
        <View style={{ padding: 16 }}>
          <EmptyState
            title="No Class Assigned for Attendance"
            subtitle="Only your assigned Class Teacher / teaching classes can be marked here. Contact the Principal / Admin to assign your class."
          />
        </View>
      ) : (
        <>
          <View style={styles.controlsBar}>
            <View style={styles.pickerRow}>
              <View style={{ flex: 1 }}>
                {allowedClasses.length === 1 ? (
                  <View>
                    <Text style={styles.dateLabel}>Assigned Class (Locked)</Text>
                    <View style={styles.lockedClassPill}>
                      <Lock size={14} color={COLORS.navy} />
                      <Text style={styles.lockedClassText} numberOfLines={1}>
                        {activeClass.label}
                      </Text>
                      {activeClass.isClassTeacher ? (
                        <Badge label="Class Teacher" tone="gold" />
                      ) : null}
                    </View>
                  </View>
                ) : (
                  <OptionPicker
                    label="Your Assigned Class"
                    value={activeClass.label}
                    options={allowedClasses.map((c) => c.label)}
                    onSelect={setSelectedLabel}
                  />
                )}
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
            <LoadingView message={`Loading ${activeClass.label} roster...`} />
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
                  title={`No students in ${activeClass.label}`}
                  subtitle="Please verify enrolled students with School Admin."
                />
              }
              renderItem={({ item }) => {
                const fullStudent = studentMap[item.studentId];
                return (
                  <Card style={styles.studentRow}>
                    <Pressable
                      onPress={() => {
                        if (fullStudent) setProfileStudent(fullStudent);
                      }}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}
                    >
                      <AvatarCircle
                        name={item.name}
                        photo={item.profilePhoto || fullStudent?.profilePhoto}
                        size={42}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.studentName} numberOfLines={1}>
                          #{item.rollNo} {item.name}
                        </Text>
                        <Text style={styles.studentMeta} numberOfLines={1}>
                          {item.admissionNo} • {item.fatherName}
                        </Text>
                      </View>
                    </Pressable>
                    <View style={styles.toggleGroup}>
                      {ATTENDANCE_STATUSES.map((st) => {
                        const active = item.status === st;
                        const activeColor = st === 'Present' ? COLORS.success : COLORS.danger;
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
                              {st === 'Present' ? 'P' : 'A'}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </Card>
                );
              }}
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
        </>
      )}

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
  lockedClassPill: {
    height: 44,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  lockedClassText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.navyDark,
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
