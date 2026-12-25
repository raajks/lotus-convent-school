import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import {
  BookOpen,
  CalendarCheck,
  Clock,
  GraduationCap,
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
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { teacherApi } from '@/services/api';
import type { TeacherDashboardResponse } from '@/types';

export default function TeacherDashboardScreen() {
  const { user } = useAuth();
  const [data, setData] = useState<TeacherDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  usePortalBackHandler({ isHomeTab: true, confirmExit: true });

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const res = await teacherApi.getDashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load teacher dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  if (loading && !data) {
    return (
      <View style={styles.root}>
        <AppHeader
          title="Teacher Portal"
          subtitle={SCHOOL_INFO.name}
          rightElement={<HeaderBellButton />}
        />
        <LoadingView />
      </View>
    );
  }

  const teacher = data?.teacher;
  const stats = data?.stats;

  return (
    <View style={styles.root}>
      <AppHeader
        title={`Hello, ${teacher?.name || user?.name || 'Teacher'}`}
        subtitle={`${SCHOOL_INFO.name} • Faculty Portal`}
        rightElement={<HeaderBellButton hasUnread={(data?.notices?.length || 0) > 0} />}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadDashboard();
            }}
            colors={[COLORS.navy]}
          />
        }
      >
        {error ? <ErrorBanner message={error} onRetry={() => void loadDashboard()} /> : null}

        {teacher ? (
          <Card style={styles.teacherBanner}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 }}>
                <AvatarCircle
                  name={teacher.name}
                  photo={teacher.profilePhoto || user?.profilePhoto}
                  size={48}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.tName}>{teacher.name}</Text>
                  <Text style={styles.tSub}>
                    {teacher.employeeId} • {teacher.qualification}
                  </Text>
                </View>
              </View>
              {teacher.classTeacherOf && teacher.classTeacherOf !== 'None' ? (
                <Badge label={`Class Teacher: ${teacher.classTeacherOf}`} tone="gold" />
              ) : null}
            </View>
            <View style={styles.chipRow}>
              {teacher.subjects.map((sub) => (
                <Badge key={sub} label={sub} tone="navy" />
              ))}
            </View>
            <Text style={styles.assignedText}>
              Assigned Classes: {teacher.assignedClasses.join(', ') || 'All Junior Wings'}
            </Text>
          </Card>
        ) : null}

        {stats ? (
          <View style={styles.grid}>
            <StatTile
              label="My Class Students"
              value={stats.classTeacherStudents}
              accentColor={COLORS.navy}
              icon={<Users size={16} color={COLORS.navy} />}
              style={styles.gridHalf}
            />
            <StatTile
              label="Today's Lectures"
              value={stats.todayLecturesCount}
              accentColor={COLORS.royalBlue}
              icon={<Clock size={16} color={COLORS.royalBlue} />}
              style={styles.gridHalf}
            />
            <StatTile
              label="Homework Posted"
              value={stats.homeworkPosted}
              accentColor={COLORS.gold}
              icon={<BookOpen size={16} color={COLORS.gold} />}
              style={styles.gridHalf}
            />
            <StatTile
              label="Marked Today"
              value={stats.markedClassesTodayCount}
              hint="Classes saved"
              accentColor={COLORS.success}
              icon={<CalendarCheck size={16} color={COLORS.success} />}
              style={styles.gridHalf}
            />
          </View>
        ) : null}

        <Card>
          <Text style={styles.sectionTitle}>Quick Teacher Actions</Text>
          <View style={styles.quickRow}>
            <Pressable
              onPress={() => router.navigate('/(teacher)/attendance')}
              style={styles.quickBtn}
            >
              <CalendarCheck size={17} color={COLORS.white} />
              <Text style={styles.quickBtnText}>Mark Attendance</Text>
            </Pressable>
            <Pressable
              onPress={() => router.navigate('/(teacher)/academics')}
              style={[styles.quickBtn, { backgroundColor: COLORS.gold }]}
            >
              <GraduationCap size={17} color={COLORS.white} />
              <Text style={styles.quickBtnText}>Homework & Marks</Text>
            </Pressable>
          </View>
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Today's Schedule</Text>
          {!data?.todayLectures?.length ? (
            <EmptyState
              title="No scheduled periods found today"
              subtitle="Check class timetable or post today's homework."
            />
          ) : (
            <View style={{ gap: 8, marginTop: 10 }}>
              {data.todayLectures.map((lec, idx) => (
                <View key={`${lec.className}-${lec.periodNo}-${idx}`} style={styles.lectureRow}>
                  <View style={styles.periodPill}>
                    <Text style={styles.periodNum}>P{lec.periodNo}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.lectureSub}>{lec.subject}</Text>
                    <Text style={styles.lectureMeta}>
                      {lec.className} - Sec {lec.section} • {lec.timeSlot}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </Card>

        {data?.notices?.length ? (
          <Card>
            <Text style={styles.sectionTitle}>Staff & School Circulars</Text>
            <View style={{ gap: 10, marginTop: 10 }}>
              {data.notices.slice(0, 3).map((n) => (
                <View key={n._id} style={styles.noticeRow}>
                  <View style={styles.rowBetween}>
                    <Badge label={n.category} tone="navy" />
                    {n.eventDate ? <Text style={styles.lectureMeta}>{n.eventDate}</Text> : null}
                  </View>
                  <Text style={styles.noticeTitle}>{n.title}</Text>
                  <Text style={styles.noticeBody} numberOfLines={2}>
                    {n.content}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 28,
  },
  teacherBanner: {
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  tName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  tSub: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  assignedText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  gridHalf: {
    width: '48.4%',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  quickBtn: {
    flex: 1,
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  quickBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  lectureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  periodPill: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodNum: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '800',
  },
  lectureSub: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  lectureMeta: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
  noticeRow: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  noticeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 2,
  },
  noticeBody: {
    fontSize: 12,
    color: COLORS.muted,
  },
});
