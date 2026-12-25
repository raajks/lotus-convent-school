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
  Lock,
  LogOut,
  Star,
  User,
} from 'lucide-react-native';
import { ErrorBanner, LoadingView } from '@/components/AppUI';
import { AvatarCircle } from '@/components/AvatarCircle';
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
  const { user, signOut } = useAuth();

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

  const st = data?.student || user?.studentProfile;
  const att = data?.attendanceSummary;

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

        <View style={styles.heroCardWrap}>
          <View style={styles.blueBanner}>
            <View style={styles.bannerDecoCircle} />
            <View style={styles.avatarRing}>
              <AvatarCircle
                name={st?.name || 'LC'}
                photo={st?.profilePhoto || user?.profilePhoto}
                size={76}
                backgroundColor="#DBEAFE"
                textColor={COLORS.royalBlue}
                borderColor={COLORS.white}
              />
            </View>
            <Text style={styles.profileName}>{st?.name || 'Student'}</Text>
            <Text style={styles.profileClass}>
              Class : {st ? `${st.className} - ${st.section}` : '-'}
            </Text>

            <View style={styles.readOnlyPill}>
              <Lock size={12} color="#E0E7FF" />
              <Text style={styles.readOnlyPillText}>
                Verified Record • School Office Managed
              </Text>
            </View>
          </View>
        </View>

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
          <DetailRow label="Login Email" value={user?.email || '-'} />
          <DetailRow label="Address" value={st?.villageOrSector || '-'} last />
        </View>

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
          <DetailRow label="School" value={SCHOOL_INFO.name} last />
        </View>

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

        <View style={styles.officeNoteCard}>
          <Text style={styles.officeNoteText}>
            For profile corrections, passport photo updates, or password resets, please contact the Principal / School Office in Bambawar.
          </Text>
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
    paddingBottom: 18,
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
    width: 82,
    height: 82,
    borderRadius: 41,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 5,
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
  readOnlyPill: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15, 33, 82, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  readOnlyPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#E0E7FF',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navyDark,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    alignItems: 'center',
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
    fontWeight: '600',
  },
  detailVal: {
    fontSize: 13,
    color: COLORS.text,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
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
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navyDark,
    marginTop: 2,
  },
  attDivider: {
    width: 1,
    height: 44,
    backgroundColor: '#E2E8F0',
  },
  totalDaysBox: {
    paddingRight: 8,
  },
  officeNoteCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  officeNoteText: {
    fontSize: 12,
    color: COLORS.navy,
    fontWeight: '600',
    lineHeight: 18,
    textAlign: 'center',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerBg,
    borderRadius: 14,
    paddingVertical: 14,
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.danger,
  },
});
