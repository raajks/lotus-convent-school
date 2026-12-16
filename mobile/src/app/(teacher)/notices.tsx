import React, { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Bell, LogOut } from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  PrimaryButton,
} from '@/components/AppUI';
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { teacherApi } from '@/services/api';
import type { NoticeItem, TeacherProfile } from '@/types';

export default function TeacherNoticesProfileScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(teacher)' });

  const { user, signOut } = useAuth();
  const [teacher, setTeacher] = useState<TeacherProfile | null>(user?.teacherProfile || null);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      setError('');
      const res = await teacherApi.getDashboard();
      if (res.teacher) setTeacher(res.teacher);
      setNotices(res.notices);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load circulars');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Log out of the Teacher ERP Portal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  if (loading && notices.length === 0) {
    return (
      <View style={styles.root}>
        <AppHeader title="Circulars & Profile" subtitle={SCHOOL_INFO.name} />
        <LoadingView />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <AppHeader title="Circulars & Profile" subtitle={SCHOOL_INFO.name} />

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

        <Card style={{ gap: 8 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.profileName}>{teacher?.name || user?.name}</Text>
            <Badge label={teacher?.status || 'Faculty'} tone="gold" />
          </View>
          <Text style={styles.metaText}>
            Employee ID: {teacher?.employeeId || user?.loginId}
          </Text>
          <Text style={styles.metaText}>Email: {teacher?.email || user?.email}</Text>
          {teacher ? (
            <>
              <Text style={styles.metaText}>Phone: {teacher.phone}</Text>
              <Text style={styles.metaText}>Qualification: {teacher.qualification}</Text>
              <Text style={styles.metaText}>
                Experience:{' '}
                {teacher.experienceYears !== undefined
                  ? `${teacher.experienceYears} years${teacher.joiningDate ? ` (Joined ${teacher.joiningDate})` : ''}`
                  : 'Active'}
              </Text>
              <Text style={styles.metaText}>
                Subjects: {teacher.subjects.join(', ') || 'General'}
              </Text>
              <Text style={styles.metaText}>
                Assigned Classes: {teacher.assignedClasses.join(', ') || 'All Junior Wings'}
              </Text>
              <Text style={styles.metaText}>
                Class Teacher Of: {teacher.classTeacherOf || 'None'}
              </Text>
            </>
          ) : null}
        </Card>

        <Card style={{ gap: 10 }}>
          <View style={styles.titleRow}>
            <Bell size={17} color={COLORS.navy} />
            <Text style={styles.sectionTitle}>School Notices & Circulars</Text>
          </View>
          {notices.length === 0 ? (
            <EmptyState title="No notices right now" subtitle="Circulars from the Principal appear here." />
          ) : (
            notices.map((n) => (
              <View key={n._id} style={styles.noticeBox}>
                <View style={styles.rowBetween}>
                  <Badge label={n.category} tone="navy" />
                  {n.eventDate ? <Text style={styles.metaText}>{n.eventDate}</Text> : null}
                </View>
                <Text style={styles.noticeTitle}>{n.title}</Text>
                <Text style={styles.noticeBody}>{n.content}</Text>
              </View>
            ))
          )}
        </Card>

        <PrimaryButton
          title="Sign Out"
          variant="danger"
          onPress={confirmLogout}
          icon={<LogOut size={17} color={COLORS.white} />}
        />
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
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.muted,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  noticeBox: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  noticeBody: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
});
