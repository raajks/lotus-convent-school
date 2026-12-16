import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  FileSpreadsheet,
  GraduationCap,
  LogOut,
  Receipt,
} from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
} from '@/components/AppUI';
import { FeeReceiptModal } from '@/components/FeeReceiptModal';
import { StudentProfileModal } from '@/components/PersonProfileModal';
import { COLORS, SCHOOL_INFO, formatINR } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { studentApi } from '@/services/api';
import type { FeePaymentItem, StudentDashboardResponse } from '@/types';

export default function StudentHomeScreen() {
  const { signOut } = useAuth();
  const [data, setData] = useState<StudentDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [activeReceipt, setActiveReceipt] = useState<FeePaymentItem | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);

  usePortalBackHandler({ isHomeTab: true, confirmExit: true });

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const res = await studentApi.getDashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load student home');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Log out from Student / Parent Portal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  if (loading && !data) {
    return (
      <View style={styles.root}>
        <AppHeader title="Student & Parent Portal" subtitle={SCHOOL_INFO.name} />
        <LoadingView />
      </View>
    );
  }

  const st = data?.student;
  const att = data?.attendanceSummary;
  const fee = data?.feeSummary;
  const latestPay = data?.recentPayments?.[0] || null;
  const latestRes = data?.latestResult;
  const latestBeh = data?.latestBehaviour;

  return (
    <View style={styles.root}>
      <AppHeader
        title={st ? st.name : 'Student & Parent Portal'}
        subtitle={st ? `${st.className} - Sec ${st.section} • Adm ${st.admissionNo}` : SCHOOL_INFO.name}
        rightElement={
          <Pressable onPress={confirmLogout} style={styles.logoutIconBtn} hitSlop={10}>
            <LogOut size={18} color={COLORS.white} />
          </Pressable>
        }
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

        {st ? (
          <Pressable
            onPress={() => setShowProfileModal(true)}
            style={({ pressed }) => [pressed && { opacity: 0.9 }]}
          >
            <Card style={styles.profileCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.studentName}>{st.name}</Text>
                  <Text style={styles.studentMeta}>
                    {st.className} - Sec {st.section} • Roll No. #{st.rollNo}
                  </Text>
                  <Text style={styles.studentMeta}>
                    Father: {st.fatherName} • {st.villageOrSector}
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: COLORS.navy, marginTop: 6 }}>
                    Tap to View Full Student Profile →
                  </Text>
                </View>
                <Badge label={st.admissionNo} tone="navy" />
              </View>
            </Card>
          </Pressable>
        ) : null}

        {fee && fee.pendingDue > 0 ? (
          <Pressable
            onPress={() => router.navigate('/(student)/fees')}
            style={styles.dueAlert}
          >
            <AlertTriangle size={20} color={COLORS.warning} />
            <View style={{ flex: 1 }}>
              <Text style={styles.dueTitle}>Pending Fee Balance: {formatINR(fee.pendingDue)}</Text>
              <Text style={styles.dueSub}>Tap to view fee ledger & download receipts</Text>
            </View>
          </Pressable>
        ) : null}

        {/* Parent 6-in-1 Front Hub */}
        <Text style={styles.hubHeading}>Parent Quick Hub</Text>
        <View style={styles.hubGrid}>
          <Pressable
            onPress={() =>
              latestPay ? setActiveReceipt(latestPay) : router.navigate('/(student)/fees')
            }
            style={({ pressed }) => [styles.hubTile, pressed && { opacity: 0.85 }]}
          >
            <View style={[styles.hubIcon, { backgroundColor: COLORS.successBg }]}>
              <Receipt size={18} color={COLORS.success} />
            </View>
            <Text style={styles.hubTitle}>Fee Receipt</Text>
            <Text style={styles.hubVal}>
              {latestPay ? formatINR(latestPay.totalAmount) : 'View Ledger'}
            </Text>
            <Text style={styles.hubSub} numberOfLines={1}>
              {latestPay ? latestPay.receiptNo : 'All receipts'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.navigate('/(student)/attendance')}
            style={({ pressed }) => [styles.hubTile, pressed && { opacity: 0.85 }]}
          >
            <View style={[styles.hubIcon, { backgroundColor: COLORS.blueSoft }]}>
              <CalendarCheck size={18} color={COLORS.navy} />
            </View>
            <Text style={styles.hubTitle}>Attendance</Text>
            <Text style={styles.hubVal}>{att ? `${att.percentage}%` : '-'}</Text>
            <Text style={styles.hubSub}>
              {att ? `${att.present + att.late}/${att.totalDays} days` : 'Monthly log'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.navigate({ pathname: '/(student)/academics', params: { tab: 'homework' } })
            }
            style={({ pressed }) => [styles.hubTile, pressed && { opacity: 0.85 }]}
          >
            <View style={[styles.hubIcon, { backgroundColor: COLORS.goldSoft }]}>
              <BookOpen size={18} color={COLORS.gold} />
            </View>
            <Text style={styles.hubTitle}>Homework</Text>
            <Text style={styles.hubVal}>{data?.recentHomework.length || 0} Active</Text>
            <Text style={styles.hubSub} numberOfLines={1}>
              {data?.recentHomework[0]?.subject || 'Daily tasks'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.navigate({ pathname: '/(student)/academics', params: { tab: 'results' } })
            }
            style={({ pressed }) => [styles.hubTile, pressed && { opacity: 0.85 }]}
          >
            <View style={[styles.hubIcon, { backgroundColor: '#F3E8FF' }]}>
              <GraduationCap size={18} color="#7E22CE" />
            </View>
            <Text style={styles.hubTitle}>Exam Result</Text>
            <Text style={styles.hubVal}>
              {latestRes ? `${latestRes.percentage}% (${latestRes.grade})` : 'Pending'}
            </Text>
            <Text style={styles.hubSub} numberOfLines={1}>
              {latestRes?.examType || 'Report card'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.navigate({ pathname: '/(student)/academics', params: { tab: 'results' } })
            }
            style={({ pressed }) => [styles.hubTile, pressed && { opacity: 0.85 }]}
          >
            <View style={[styles.hubIcon, { backgroundColor: COLORS.blueSoft }]}>
              <FileSpreadsheet size={18} color={COLORS.royalBlue} />
            </View>
            <Text style={styles.hubTitle}>Academic Report</Text>
            <Text style={styles.hubVal}>{data?.results.length || 0} Published</Text>
            <Text style={styles.hubSub}>Subject-wise progress</Text>
          </Pressable>

          <Pressable
            onPress={() =>
              router.navigate({ pathname: '/(student)/academics', params: { tab: 'behaviour' } })
            }
            style={({ pressed }) => [styles.hubTile, pressed && { opacity: 0.85 }]}
          >
            <View style={[styles.hubIcon, { backgroundColor: COLORS.dangerBg }]}>
              <Award size={18} color={COLORS.rose} />
            </View>
            <Text style={styles.hubTitle}>Behaviour Report</Text>
            <Text style={styles.hubVal} numberOfLines={1}>
              {latestBeh ? latestBeh.overallConductGrade.split(' ')[0] : 'View'}
            </Text>
            <Text style={styles.hubSub} numberOfLines={1}>
              {latestBeh ? latestBeh.term : 'Conduct & discipline'}
            </Text>
          </Pressable>
        </View>

        <Card>
          <View style={styles.rowBetween}>
            <View style={styles.titleIconRow}>
              <Bell size={16} color={COLORS.gold} />
              <Text style={styles.sectionTitle}>Latest School Notices</Text>
            </View>
          </View>
          {!data?.notices?.length ? (
            <EmptyState title="No notices right now" subtitle="Circulars from school appear here." />
          ) : (
            <View style={{ gap: 10, marginTop: 10 }}>
              {data.notices.slice(0, 4).map((n) => (
                <View key={n._id} style={styles.noticeBox}>
                  <View style={styles.rowBetween}>
                    <Badge label={n.category} tone="navy" />
                    {n.eventDate ? <Text style={styles.studentMeta}>{n.eventDate}</Text> : null}
                  </View>
                  <Text style={styles.noticeTitle}>{n.title}</Text>
                  <Text style={styles.noticeBody}>{n.content}</Text>
                </View>
              ))}
            </View>
          )}
        </Card>
      </ScrollView>

      <FeeReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
      <StudentProfileModal
        student={showProfileModal ? st || null : null}
        onClose={() => setShowProfileModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  logoutIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 28,
  },
  profileCard: {
    padding: 14,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  studentName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  studentMeta: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  dueAlert: {
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 14,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dueTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.warning,
  },
  dueSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  hubHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  hubGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  hubTile: {
    width: '48.4%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  hubIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  hubTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  hubVal: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  hubSub: {
    fontSize: 11,
    color: COLORS.muted,
  },
  titleIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  noticeBox: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 11,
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
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
});
