import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import { AppHeader, Badge, Card, EmptyState, ErrorBanner, LoadingView } from '@/components/AppUI';
import { AvatarCircle } from '@/components/AvatarCircle';
import { OptionPicker } from '@/components/OptionPicker';
import { COLORS, DAYS_OF_WEEK, SCHOOL_INFO } from '@/constants/school';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { directorApi } from '@/services/api';
import type { DirectorOverviewResponse } from '@/types';

const DAY_FILTERS = ['Today', ...DAYS_OF_WEEK] as const;

export default function DirectorSchedulesScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(director)' });

  const [selectedDay, setSelectedDay] = useState<string>('Today');
  const [activeDay, setActiveDay] = useState<string>('');
  const [teacherSchedules, setTeacherSchedules] = useState<
    DirectorOverviewResponse['teacherSchedules']
  >([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      setError('');
      const res = await directorApi.getSchedules(selectedDay === 'Today' ? undefined : selectedDay);
      setActiveDay(res.activeDay);
      setTeacherSchedules(res.teacherSchedules);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load schedules');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedDay]);

  useEffect(() => {
    setLoading(true);
    void loadData();
  }, [loadData]);

  return (
    <View style={styles.root}>
      <AppHeader
        title="Teacher Schedules"
        subtitle={`${SCHOOL_INFO.name} • Read-Only (${activeDay || selectedDay})`}
      />

      <View style={styles.filterBar}>
        <OptionPicker
          label="Filter Schedule Day (Mon – Sat)"
          value={selectedDay}
          options={DAY_FILTERS}
          onSelect={setSelectedDay}
        />
      </View>

      {loading && teacherSchedules.length === 0 ? (
        <LoadingView message="Loading teacher schedules..." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadData();
              }}
              colors={[COLORS.navy]}
            />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void loadData()} /> : null}

          {teacherSchedules.length === 0 ? (
            <EmptyState
              title="No teacher schedules found"
              subtitle="Schedules fixed by the Principal appear here live."
            />
          ) : (
            teacherSchedules.map(({ teacher, todayLectures }) => (
              <Card key={teacher._id} style={{ gap: 10 }}>
                <View style={styles.teacherHeader}>
                  <AvatarCircle name={teacher.name} photo={teacher.profilePhoto} size={46} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.teacherName}>{teacher.name}</Text>
                    <Text style={styles.teacherSub}>
                      {teacher.employeeId} • {teacher.qualification}
                    </Text>
                    <Text style={styles.teacherSub}>
                      Class Teacher: {teacher.classTeacherOf || 'None'}
                    </Text>
                  </View>
                  <Badge
                    label={`${todayLectures.length} Period${todayLectures.length === 1 ? '' : 's'}`}
                    tone={todayLectures.length > 0 ? 'navy' : 'neutral'}
                  />
                </View>

                {todayLectures.length === 0 ? (
                  <Text style={styles.freeText}>
                    No scheduled lectures on {activeDay || selectedDay}.
                  </Text>
                ) : (
                  <View style={{ gap: 7 }}>
                    {todayLectures.map((lec, idx) => (
                      <View key={`${teacher._id}-${lec.periodNo}-${idx}`} style={styles.slotRow}>
                        <View style={styles.periodPill}>
                          <Text style={styles.periodText}>P{lec.periodNo}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.slotSubject}>
                            {lec.subject} — {lec.className}-{lec.section}
                          </Text>
                          <View style={styles.timeRow}>
                            <Clock size={12} color={COLORS.gold} />
                            <Text style={styles.slotMeta}>
                              {lec.timeSlot}{lec.room ? ` • Room ${lec.room}` : ''}
                            </Text>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </Card>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  filterBar: {
    backgroundColor: COLORS.white,
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  scrollContent: { padding: 16, gap: 12, paddingBottom: 28 },
  teacherHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  teacherName: { fontSize: 15, fontWeight: '800', color: COLORS.navyDark },
  teacherSub: { fontSize: 11, color: COLORS.muted, marginTop: 1 },
  freeText: { fontSize: 12, color: COLORS.muted, fontStyle: 'italic' },
  slotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    borderRadius: 11,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  periodPill: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodText: { fontSize: 12, fontWeight: '800', color: COLORS.white },
  slotSubject: { fontSize: 13, fontWeight: '800', color: COLORS.navyDark },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  slotMeta: { fontSize: 11, color: COLORS.muted },
});
