import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  BookOpen,
  CalendarCheck,
  Clock,
  Eye,
  IndianRupee,
  Lock,
  UserPlus,
  Users,
} from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  HeaderBellButton,
  LoadingView,
  StatTile,
} from '@/components/AppUI';
import { AvatarCircle } from '@/components/AvatarCircle';
import { COLORS, SCHOOL_INFO, formatINR, getTodayISO } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { directorApi, notificationApi } from '@/services/api';
import type { DirectorOverviewResponse } from '@/types';

export default function DirectorOverviewScreen() {
  usePortalBackHandler({ isHomeTab: true, confirmExit: true });
  const { user } = useAuth();

  const [targetDate, setTargetDate] = useState(getTodayISO());
  const [data, setData] = useState<DirectorOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [liveCount, setLiveCount] = useState(0);

  const loadOverview = useCallback(async () => {
    try {
      setError('');
      const [res, notif] = await Promise.all([
        directorApi.getOverview(targetDate.trim() || getTodayISO()),
        notificationApi.getFeed().catch(() => null),
      ]);
      setData(res);
      if (notif) {
        setLiveCount((notif.notices?.length || 0) + (notif.newEnquiries?.length || 0));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Director Desk overview');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [targetDate]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (loading && !data) {
    return (
      <View style={styles.root}>
        <AppHeader title="Director Desk" subtitle={`${SCHOOL_INFO.name} • Read-Only`} />
        <LoadingView message="Loading Campus Activity & Principal Desk Monitor..." />
      </View>
    );
  }

  const kpis = data?.kpis;

  return (
    <View style={styles.root}>
      <AppHeader
        title={`Director Desk • ${user?.name?.split(' ')[0] || 'Director'}`}
        subtitle={`${SCHOOL_INFO.name} • Live Oversight (Read-Only)`}
        rightElement={<HeaderBellButton hasUnread={liveCount > 0} />}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadOverview();
            }}
            colors={[COLORS.navy]}
          />
        }
      >
        <Card style={styles.readOnlyCard}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <Eye size={18} color={COLORS.goldBright} />
              <Text style={styles.readOnlyTitle}>Director Read-Only Desk</Text>
            </View>
            <View style={styles.lockPill}>
              <Lock size={11} color="#FEF3C7" />
              <Text style={styles.lockText}>{data?.activeDay || 'Today'}</Text>
            </View>
          </View>
          <Text style={styles.readOnlyDesc}>
            Monitor Principal KPIs, Teacher schedules, daily attendance, homework, exam marks & fee receipts live without editing permissions.
          </Text>
          <View style={styles.dateRow}>
            <Text style={styles.dateLbl}>Inspect Date:</Text>
            <TextInput
              style={styles.dateInput}
              value={targetDate}
              onChangeText={setTargetDate}
              placeholder="YYYY-MM-DD"
            />
          </View>
        </Card>

        {error ? <ErrorBanner message={error} onRetry={() => void loadOverview()} /> : null}

        {kpis ? (
          <View style={styles.grid}>
            <StatTile
              label="Total Students"
              value={kpis.totalStudents}
              hint="Nursery to Class VIII"
              accentColor={COLORS.navy}
              icon={<Users size={16} color={COLORS.navy} />}
              style={styles.gridHalf}
            />
            <StatTile
              label="Teaching Staff"
              value={kpis.totalTeachers}
              hint="Active faculty"
              accentColor={COLORS.royalBlue}
              icon={<Users size={16} color={COLORS.royalBlue} />}
              style={styles.gridHalf}
            />
            <StatTile
              label="Attendance Rate"
              value={`${kpis.todayAttendancePct}%`}
              hint={`${kpis.classesMarkedOnDate}/${kpis.totalActiveClasses} classes marked`}
              accentColor={COLORS.success}
              icon={<CalendarCheck size={16} color={COLORS.success} />}
              style={styles.gridHalf}
            />
            <StatTile
              label="Homework Posted"
              value={kpis.homeworkCount}
              hint="Teacher assignments"
              accentColor={COLORS.gold}
              icon={<BookOpen size={16} color={COLORS.gold} />}
              style={styles.gridHalf}
            />
            <StatTile
              label="Fee Collected"
              value={formatINR(kpis.totalFeeCollected)}
              hint={`Pending: ${formatINR(kpis.totalPendingDues)}`}
              accentColor={COLORS.success}
              icon={<IndianRupee size={16} color={COLORS.success} />}
              style={styles.gridHalf}
            />
            <StatTile
              label="Enquiries"
              value={kpis.newEnquiriesCount}
              hint={`${kpis.totalEnquiriesCount} website leads`}
              accentColor={COLORS.rose}
              icon={<UserPlus size={16} color={COLORS.rose} />}
              style={styles.gridHalf}
            />
          </View>
        ) : null}

        <Card style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <Clock size={17} color={COLORS.navy} />
              <Text style={styles.sectionTitle}>Teachers Scheduled ({data?.activeDay})</Text>
            </View>
            <Pressable onPress={() => router.navigate('/(director)/schedules')}>
              <Text style={styles.linkText}>View All →</Text>
            </Pressable>
          </View>

          {!data?.teacherSchedules?.length ? (
            <EmptyState title="No faculty records" subtitle="Teachers appear here once configured." />
          ) : (
            data.teacherSchedules.map(({ teacher, todayLectures }) => (
              <View key={teacher._id} style={styles.teacherScheduleRow}>
                <AvatarCircle name={teacher.name} photo={teacher.profilePhoto} size={40} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.tName}>{teacher.name}</Text>
                  <Text style={styles.tMeta}>
                    {todayLectures.length > 0
                      ? todayLectures
                          .map((l) => `P${l.periodNo}: ${l.className}-${l.section} (${l.timeSlot})`)
                          .join(' • ')
                      : 'Free / No lecture periods scheduled today'}
                  </Text>
                </View>
              </View>
            ))
          )}
        </Card>

        <Card style={{ gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Class Attendance Progress</Text>
            <Pressable onPress={() => router.navigate('/(director)/activity')}>
              <Text style={styles.linkText}>Details →</Text>
            </Pressable>
          </View>
          {!data?.attendanceStatusByClass?.length ? (
            <EmptyState title="No classes active" subtitle="Class enrollment rows appear here." />
          ) : (
            data.attendanceStatusByClass.map((cls) => (
              <View key={`${cls.className}-${cls.section}`} style={styles.attRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.tName}>
                    {cls.className} - Sec {cls.section}
                  </Text>
                  <Text style={styles.tMeta}>
                    {cls.marked
                      ? `Present: ${cls.present} • Absent: ${cls.absent} (${cls.markedByName})`
                      : `${cls.enrolled} enrolled • Pending teacher mark`}
                  </Text>
                </View>
                <Badge
                  label={cls.marked ? 'Marked' : 'Pending'}
                  tone={cls.marked ? 'success' : 'warning'}
                />
              </View>
            ))
          )}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16, gap: 14, paddingBottom: 28 },
  readOnlyCard: { backgroundColor: COLORS.navyDark, borderColor: COLORS.navy },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  readOnlyTitle: { fontSize: 15, fontWeight: '800', color: COLORS.white },
  readOnlyDesc: { fontSize: 12, color: '#CBD5E1', lineHeight: 17, marginTop: 6 },
  lockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  lockText: { fontSize: 11, fontWeight: '700', color: '#FEF3C7' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 },
  dateLbl: { fontSize: 12, fontWeight: '700', color: '#E2E8F0' },
  dateInput: {
    flex: 1,
    height: 36,
    backgroundColor: COLORS.white,
    borderRadius: 9,
    paddingHorizontal: 10,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  gridHalf: { width: '48.4%' },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navyDark },
  linkText: { fontSize: 12, fontWeight: '800', color: COLORS.royalBlue },
  teacherScheduleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  tName: { fontSize: 13, fontWeight: '800', color: COLORS.navyDark },
  tMeta: { fontSize: 11, color: COLORS.muted, marginTop: 2, lineHeight: 16 },
  attRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
});
