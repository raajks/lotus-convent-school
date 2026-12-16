import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  CalendarCheck,
  GraduationCap,
  IdCard,
  LogOut,
  Star,
  User,
} from 'lucide-react-native';
import { ErrorBanner, LoadingView } from '@/components/AppUI';
import {
  AttendanceRing,
  SoftBlueBackground,
  StudentTopBar,
} from '@/components/StudentThemeUI';
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { studentApi } from '@/services/api';
import type { StudentDashboardResponse } from '@/types';

export default function StudentProfileScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(student)' });
  const { signOut } = useAuth();

  const [data, setData] = useState<StudentDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      setError('');
      const res = await studentApi.getDashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const confirmLogout = () => {
    Alert.alert('Logout', 'Do you want to sign out of Lotus Convent School App?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  if (loading && !data) {
    return (
      <SoftBlueBackground>
        <StudentTopBar title="Profile" leftMode="back" rightMode="settings" onRightPress={confirmLogout} />
        <LoadingView message="Loading Student Profile..." />
      </SoftBlueBackground>
    );
  }

  const st = data?.student;
  const att = data?.attendanceSummary;
  const initials = (st?.name || 'LC')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <SoftBlueBackground>
      <StudentTopBar
        title="Profile"
        leftMode="back"
        rightMode="settings"
        onRightPress={confirmLogout}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadData();
            }}
            colors={[COLORS.royalBlue]}
          />
        }
      >
        {error ? <ErrorBanner message={error} onRetry={() => void loadData()} /> : null}

        {/* Page 4: Blue Banner Card with Floating Avatar */}
        <View style={styles.heroCardWrap}>
          <View style={styles.blueBanner}>
            <View style={styles.bannerDecoCircle} />
            <View style={styles.avatarRing}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <Text style={styles.profileName}>{st?.name || 'Student'}</Text>
            <Text style={styles.profileClass}>
              Class : {st ? `${st.className} - ${st.section}` : '-'}
            </Text>
          </View>
        </View>

        {/* Page 4: Roll No & Student No Stat Cards */}
        <View style={styles.twoColRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconBox}>
              <CalendarCheck size={20} color={COLORS.royalBlue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.statLabel}>Roll No</Text>
              <Text style={styles.statValue}>{st?.rollNo ?? '-'}</Text>
            </View>
          </View>

          <View style={styles.statCard}>
            <View style={styles.statIconBox}>
              <IdCard size={20} color={COLORS.royalBlue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.statLabel}>Student No</Text>
              <Text style={[styles.statValue, { fontSize: 13 }]} numberOfLines={1}>
                {st?.admissionNo || '-'}
              </Text>
            </View>
          </View>
        </View>

        {/* Page 4: Personal Details */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <User size={18} color={COLORS.royalBlue} />
            <Text style={styles.sectionTitle}>Personal Details</Text>
          </View>
          <DetailRow label="Date of Birth" value={st?.dob || 'Not Recorded'} />
          <DetailRow
            label="Gender / Blood"
            value={`${st?.gender || '-'} • ${st?.bloodGroup || 'B+'}`}
          />
          <DetailRow label="Father's Name" value={st?.fatherName || '-'} />
          <DetailRow label="Mother's Name" value={st?.motherName || 'Not Recorded'} />
          <DetailRow
            label="Contact No."
            value={st?.contactNo || '-'}
            onPress={
              st?.contactNo
                ? () => void Linking.openURL(`tel:${st.contactNo.replace(/\s+/g, '')}`)
                : undefined
            }
          />
          <DetailRow label="Address" value={st?.villageOrSector || '-'} last />
        </View>

        {/* Page 4: Academic Details */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <GraduationCap size={18} color={COLORS.royalBlue} />
            <Text style={styles.sectionTitle}>Academic Details</Text>
          </View>
          <DetailRow
            label="Class"
            value={st ? `${st.className} - ${st.section}` : '-'}
          />
          <DetailRow label="Session" value="2026 - 2027" />
          <DetailRow label="Transport Route" value={st?.transportRoute || 'Self / Walk'} />
          <DetailRow label="School" value={SCHOOL_INFO.name} last />
        </View>

        {/* Page 4: Attendance Overview Card */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Star size={18} color={COLORS.royalBlue} />
            <Text style={styles.sectionTitle}>Attendance Overview</Text>
          </View>

          <View style={styles.attOverviewRow}>
            <AttendanceRing
              percentage={att?.percentage ?? 100}
              size={66}
              strokeWidth={6}
              fontSize={13}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.attSmallLabel}>Attendance</Text>
              <Text style={styles.attBigVal}>
                {(att?.percentage ?? 100).toFixed(1)}%
              </Text>
            </View>
            <View style={styles.attDivider} />
            <View style={styles.totalDaysBox}>
              <Text style={styles.attSmallLabel}>Total Days</Text>
              <Text style={styles.attBigVal}>{att?.totalDays ?? 0}</Text>
            </View>
          </View>
        </View>

        <Pressable
          onPress={confirmLogout}
          style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.85 }]}
        >
          <LogOut size={17} color={COLORS.danger} />
          <Text style={styles.logoutBtnText}>Sign Out of Student Portal</Text>
        </Pressable>
      </ScrollView>
    </SoftBlueBackground>
  );
}

function DetailRow({
  label,
  value,
  last = false,
  onPress,
}: {
  label: string;
  value: string;
  last?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={[styles.detailRow, !last && styles.detailRowBorder]}
    >
      <Text style={styles.detailLbl}>{label}</Text>
      <Text style={[styles.detailVal, onPress && { color: COLORS.royalBlue }]}>{value}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 28,
  },
  heroCardWrap: {
    marginTop: 18,
  },
  blueBanner: {
    backgroundColor: COLORS.royalBlue,
    borderRadius: 24,
    paddingTop: 48,
    paddingBottom: 20,
    paddingHorizontal: 18,
    alignItems: 'center',
    overflow: 'visible',
    shadowColor: COLORS.royalBlue,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
  },
  bannerDecoCircle: {
    position: 'absolute',
    right: -20,
    top: -10,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  avatarRing: {
    position: 'absolute',
    top: -36,
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: '#DBEAFE',
    borderWidth: 4,
    borderColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 5,
  },
  avatarText: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.royalBlue,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.white,
  },
  profileClass: {
    fontSize: 13,
    fontWeight: '600',
    color: '#DBEAFE',
    marginTop: 4,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#E5EDFC',
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  statIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EEF4FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5EDFC',
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    gap: 12,
  },
  detailRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  detailLbl: {
    fontSize: 13,
    color: COLORS.muted,
    fontWeight: '500',
  },
  detailVal: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navyDark,
    textAlign: 'right',
    flex: 1,
  },
  attOverviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 6,
  },
  attSmallLabel: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '600',
  },
  attBigVal: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.navyDark,
    marginTop: 2,
  },
  attDivider: {
    width: 1,
    height: 36,
    backgroundColor: '#E5EDFC',
  },
  totalDaysBox: {
    paddingRight: 8,
  },
  logoutBtn: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.danger,
  },
});
