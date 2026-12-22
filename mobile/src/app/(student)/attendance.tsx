import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CalendarCheck, CheckCircle2, Clock, XCircle } from 'lucide-react-native';
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  StatTile,
} from '@/components/AppUI';
import { SoftBlueBackground, StudentTopBar } from '@/components/StudentThemeUI';
import { OptionPicker } from '@/components/OptionPicker';
import { ServiceLockedScreen } from '@/components/ServiceLockedScreen';
import { COLORS, getCurrentMonthISO } from '@/constants/school';
import { useSystemControl } from '@/context/SystemControlContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { studentApi } from '@/services/api';
import type { AttendanceStatus } from '@/types';

const MONTH_OPTIONS = [
  'All Months',
  getCurrentMonthISO(),
  '2026-11',
  '2026-10',
  '2026-09',
  '2026-08',
  '2026-07',
  '2026-05',
  '2026-04',
];

export default function StudentAttendanceScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(student)' });
  const { getModuleBlock, refreshControl } = useSystemControl();
  const moduleBlock = getModuleBlock('attendance');

  const [month, setMonth] = useState<string>('All Months');
  const [entries, setEntries] = useState<
    { date: string; status: AttendanceStatus; remarks?: string }[]
  >([]);
  const [summary, setSummary] = useState({
    totalDays: 0,
    present: 0,
    late: 0,
    absent: 0,
    percentage: 100,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadAttendance = useCallback(async () => {
    try {
      setError('');
      const res = await studentApi.getAttendance(month === 'All Months' ? undefined : month);
      setEntries([...res.entries].reverse());
      setSummary(res.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load attendance');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month]);

  useEffect(() => {
    setLoading(true);
    void loadAttendance();
  }, [loadAttendance]);

  if (moduleBlock) {
    return <ServiceLockedScreen block={moduleBlock} onRetry={refreshControl} />;
  }

  return (
    <SoftBlueBackground>
      <StudentTopBar title={`Attendance (${summary.percentage}%)`} leftMode="back" rightMode="bell" />

      <View style={styles.filterBar}>
        <OptionPicker
          label="Filter by Month"
          value={month}
          options={MONTH_OPTIONS}
          onSelect={setMonth}
        />
      </View>

      {loading && entries.length === 0 ? (
        <LoadingView />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadAttendance();
              }}
              colors={[COLORS.navy]}
            />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void loadAttendance()} /> : null}

          <View style={styles.grid}>
            <StatTile
              label="Attendance %"
              value={`${summary.percentage}%`}
              accentColor={COLORS.navy}
              icon={<CalendarCheck size={16} color={COLORS.navy} />}
              style={styles.half}
            />
            <StatTile
              label="Present Days"
              value={summary.present}
              accentColor={COLORS.success}
              icon={<CheckCircle2 size={16} color={COLORS.success} />}
              style={styles.half}
            />
            <StatTile
              label="Absent Days"
              value={summary.absent}
              accentColor={COLORS.danger}
              icon={<XCircle size={16} color={COLORS.danger} />}
              style={styles.half}
            />
            <StatTile
              label="Late Arrivals"
              value={summary.late}
              accentColor={COLORS.warning}
              icon={<Clock size={16} color={COLORS.warning} />}
              style={styles.half}
            />
          </View>

          <Card>
            <Text style={styles.sectionTitle}>Date-wise Attendance Log ({entries.length})</Text>
            {entries.length === 0 ? (
              <View style={{ marginTop: 10 }}>
                <EmptyState
                  title="No attendance records found"
                  subtitle="Records appear as soon as the class teacher marks attendance."
                />
              </View>
            ) : (
              <View style={{ gap: 8, marginTop: 10 }}>
                {entries.map((item) => (
                  <View key={item.date} style={styles.logRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.logDate}>{item.date}</Text>
                      {item.remarks ? (
                        <Text style={styles.logRemark}>{item.remarks}</Text>
                      ) : null}
                    </View>
                    <Badge
                      label={item.status}
                      tone={
                        item.status === 'Present'
                          ? 'success'
                          : item.status === 'Absent'
                          ? 'danger'
                          : 'warning'
                      }
                    />
                  </View>
                ))}
              </View>
            )}
          </Card>
        </ScrollView>
      )}
    </SoftBlueBackground>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  filterBar: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5EDFC',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 28,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  half: {
    width: '48.4%',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logDate: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  logRemark: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
});
