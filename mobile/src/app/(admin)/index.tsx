import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  CalendarCheck,
  Clock,
  IndianRupee,
  Receipt,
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
import { FeeReceiptModal } from '@/components/FeeReceiptModal';
import { COLORS, SCHOOL_INFO, formatINR } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { adminApi, notificationApi } from '@/services/api';
import type { AdminDashboardResponse, FeePaymentItem } from '@/types';

export default function AdminDashboardScreen() {
  const { user } = useAuth();
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [activeReceipt, setActiveReceipt] = useState<FeePaymentItem | null>(null);
  const [liveCount, setLiveCount] = useState(0);

  usePortalBackHandler({ isHomeTab: true, confirmExit: true });

  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      const [res, notif] = await Promise.all([
        adminApi.getDashboard(),
        notificationApi.getFeed().catch(() => null),
      ]);
      setData(res);
      if (notif) {
        setLiveCount((notif.notices?.length || 0) + (notif.newEnquiries?.length || 0));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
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
        <AppHeader title="Principal Dashboard" subtitle={SCHOOL_INFO.name} />
        <LoadingView />
      </View>
    );
  }

  const kpis = data?.kpis;

  return (
    <View style={styles.root}>
      <AppHeader
        title={`Welcome, ${user?.name?.split(' ')[0] || 'Principal'}`}
        subtitle={`${SCHOOL_INFO.name} • Principal / Admin ERP`}
        rightElement={<HeaderBellButton hasUnread={liveCount > 0} />}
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

        {kpis ? (
          <>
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
                hint={`${kpis.presentCount}/${kpis.totalMarked} (${kpis.attendanceDateUsed})`}
                accentColor={COLORS.success}
                icon={<CalendarCheck size={16} color={COLORS.success} />}
                style={styles.gridHalf}
              />
              <StatTile
                label="New Enquiries"
                value={kpis.newEnquiriesCount}
                hint={`${kpis.totalEnquiriesCount} total leads`}
                accentColor={COLORS.rose}
                icon={<UserPlus size={16} color={COLORS.rose} />}
                style={styles.gridHalf}
              />
              <StatTile
                label="Fee Collected"
                value={formatINR(kpis.totalFeeCollected)}
                hint={`Session ${SCHOOL_INFO.academicYear}`}
                accentColor={COLORS.success}
                icon={<IndianRupee size={16} color={COLORS.success} />}
                style={styles.gridHalf}
              />
              <StatTile
                label="Pending Dues"
                value={formatINR(kpis.totalPendingDues)}
                hint={`${kpis.noticesCount} active notices`}
                accentColor={COLORS.gold}
                icon={<Bell size={16} color={COLORS.gold} />}
                style={styles.gridHalf}
              />
            </View>

            <Card>
              <Text style={styles.sectionTitle}>Quick Actions</Text>
              <View style={styles.quickRow}>
                <Pressable
                  onPress={() => router.navigate('/(admin)/students')}
                  style={({ pressed }) => [styles.quickBtn, pressed && { opacity: 0.85 }]}
                >
                  <IndianRupee size={18} color={COLORS.white} />
                  <Text style={styles.quickBtnText}>Collect Fee</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.navigate('/(admin)/notices')}
                  style={({ pressed }) => [
                    styles.quickBtn,
                    { backgroundColor: COLORS.gold },
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Bell size={18} color={COLORS.white} />
                  <Text style={styles.quickBtnText}>Notices & CRM</Text>
                </Pressable>
              </View>
              <View style={styles.quickRow}>
                <Pressable
                  onPress={() => router.navigate('/(admin)/schedules')}
                  style={({ pressed }) => [
                    styles.quickBtn,
                    { backgroundColor: COLORS.royalBlue },
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <Clock size={18} color={COLORS.white} />
                  <Text style={styles.quickBtnText}>Set Teacher Schedules (Alarm)</Text>
                </Pressable>
              </View>
            </Card>

            <Card>
              <Text style={styles.sectionTitle}>Enrollment by Academic Wing</Text>
              <View style={{ gap: 8, marginTop: 10 }}>
                {data.enrollmentByWing.map((item) => (
                  <View key={item.wing} style={styles.wingRow}>
                    <Text style={styles.wingName}>{item.wing}</Text>
                    <Badge label={`${item.count} Students`} tone="navy" />
                  </View>
                ))}
              </View>
            </Card>

            <Card>
              <Text style={styles.sectionTitle}>Recent Fee Receipts</Text>
              {data.recentPayments.length === 0 ? (
                <EmptyState title="No payments yet" subtitle="Collected fees will appear here." />
              ) : (
                <View style={{ gap: 10, marginTop: 10 }}>
                  {data.recentPayments.map((pay) => (
                    <Pressable
                      key={pay._id}
                      onPress={() => setActiveReceipt(pay)}
                      style={styles.paymentRow}
                    >
                      <View style={styles.receiptIcon}>
                        <Receipt size={16} color={COLORS.navy} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.payStudent}>{pay.studentName}</Text>
                        <Text style={styles.payMeta}>
                          {pay.receiptNo} • {pay.className}-{pay.section} • {pay.paymentMode}
                        </Text>
                      </View>
                      <Text style={styles.payAmt}>{formatINR(pay.totalAmount)}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </Card>

            <Card>
              <Text style={styles.sectionTitle}>Latest Admission Enquiries</Text>
              {data.recentEnquiries.length === 0 ? (
                <EmptyState title="No enquiries yet" subtitle="Online leads sync here automatically." />
              ) : (
                <View style={{ gap: 10, marginTop: 10 }}>
                  {data.recentEnquiries.map((enq) => (
                    <Pressable
                      key={enq._id}
                      onPress={() => router.navigate('/(admin)/notices')}
                      style={styles.enqRow}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.payStudent}>
                          {enq.studentName} ({enq.applyingClass})
                        </Text>
                        <Text style={styles.payMeta}>
                          Parent: {enq.parentName} • {enq.villageAddress}
                        </Text>
                      </View>
                      <Badge
                        label={enq.status}
                        tone={enq.status === 'New' ? 'danger' : enq.status === 'Admitted' ? 'success' : 'gold'}
                      />
                    </Pressable>
                  ))}
                </View>
              )}
            </Card>
          </>
        ) : null}
      </ScrollView>

      <FeeReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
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
    gap: 8,
  },
  quickBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  wingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  wingName: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  receiptIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payStudent: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  payMeta: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
  payAmt: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.success,
  },
  enqRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
});
