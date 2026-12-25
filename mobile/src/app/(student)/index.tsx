import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  Award,
  BookOpen,
  CalendarCheck,
  ChevronRight,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  PhoneCall,
  Receipt,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react-native';
import { ErrorBanner, LoadingView } from '@/components/AppUI';
import { AvatarCircle } from '@/components/AvatarCircle';
import { FeeReceiptModal } from '@/components/FeeReceiptModal';
import {
  AttendanceRing,
  SchoolBottomIllustration,
  SoftBlueBackground,
  StudentMenuModal,
  StudentTopBar,
} from '@/components/StudentThemeUI';
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { studentApi } from '@/services/api';
import type { FeePaymentItem, StudentDashboardResponse } from '@/types';

interface GridTile {
  key: string;
  label: string;
  icon: React.ReactNode;
  tint: string;
  onPress: () => void;
}

export default function StudentHomeScreen() {
  const { user, signOut } = useAuth();
  const [data, setData] = useState<StudentDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [commOpen, setCommOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<FeePaymentItem | null>(null);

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

  if (loading && !data) {
    return (
      <SoftBlueBackground>
        <StudentTopBar
          title={SCHOOL_INFO.name}
          twoLineTitle={['Lotus Convent', 'School']}
          leftMode="menu"
        />
        <LoadingView message="Loading Student Portal..." />
      </SoftBlueBackground>
    );
  }

  const st = data?.student;
  const attPct = data?.attendanceSummary?.percentage ?? 100;
  const latestPay = data?.recentPayments?.[0] || null;
  const initials = (st?.name || 'LC')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const gridTiles: GridTile[] = [
    {
      key: 'finance',
      label: 'Finance',
      tint: '#EFF6FF',
      icon: <Wallet size={28} color="#2563EB" strokeWidth={2} />,
      onPress: () => router.navigate('/(student)/fees'),
    },
    {
      key: 'receipt',
      label: 'Fee Receipt',
      tint: '#EFF6FF',
      icon: <Receipt size={28} color="#1D4ED8" strokeWidth={2} />,
      onPress: () =>
        latestPay ? setActiveReceipt(latestPay) : router.navigate('/(student)/fees'),
    },
    {
      key: 'homework',
      label: 'Homework',
      tint: '#EFF6FF',
      icon: <BookOpen size={28} color="#2563EB" strokeWidth={2} />,
      onPress: () =>
        router.navigate({ pathname: '/(student)/academics', params: { tab: 'homework' } }),
    },
    {
      key: 'circular',
      label: 'Circular',
      tint: '#EFF6FF',
      icon: <Megaphone size={28} color="#2563EB" strokeWidth={2} />,
      onPress: () => router.navigate('/(student)/notifications'),
    },
    {
      key: 'attendance',
      label: 'Attendance',
      tint: '#EFF6FF',
      icon: <CalendarCheck size={28} color="#1D4ED8" strokeWidth={2} />,
      onPress: () => router.navigate('/(student)/attendance'),
    },
    {
      key: 'result',
      label: 'Result',
      tint: '#EFF6FF',
      icon: <Award size={28} color="#2563EB" strokeWidth={2} />,
      onPress: () =>
        router.navigate({ pathname: '/(student)/academics', params: { tab: 'results' } }),
    },
    {
      key: 'behaviour',
      label: 'Behaviour',
      tint: '#EFF6FF',
      icon: <ShieldCheck size={28} color="#1D4ED8" strokeWidth={2} />,
      onPress: () =>
        router.navigate({ pathname: '/(student)/academics', params: { tab: 'behaviour' } }),
    },
    {
      key: 'communication',
      label: 'Communication',
      tint: '#EFF6FF',
      icon: <MessageSquare size={28} color="#2563EB" strokeWidth={2} />,
      onPress: () => setCommOpen(true),
    },
    {
      key: 'gallery',
      label: 'Image Gallery',
      tint: '#EFF6FF',
      icon: <ImageIcon size={28} color="#1D4ED8" strokeWidth={2} />,
      onPress: () => router.navigate('/(student)/gallery'),
    },
  ];

  const openSocialInfo = (platform: string) => {
    Alert.alert(
      `${SCHOOL_INFO.name} • ${platform}`,
      `Visit our official website or contact our Bambawar campus office for updates and parent announcements.`,
      [
        { text: 'Close', style: 'cancel' },
        {
          text: 'Visit Website',
          onPress: () => void Linking.openURL('https://lotusconventschool.vercel.app'),
        },
      ]
    );
  };

  return (
    <SoftBlueBackground>
      <StudentTopBar
        title={SCHOOL_INFO.name}
        twoLineTitle={['Lotus Convent', 'School']}
        leftMode="menu"
        onMenuPress={() => setMenuOpen(true)}
        hasUnread={(data?.notices?.length || 0) > 0}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadDashboard();
            }}
            colors={[COLORS.royalBlue]}
          />
        }
      >
        {error ? (
          <View style={{ marginBottom: 10 }}>
            <ErrorBanner message={error} onRetry={() => void loadDashboard()} />
          </View>
        ) : null}

        {/* Page 1: Student Details + Circular Attendance Progress Ring */}
        <View style={styles.studentTopRow}>
          <Pressable
            onPress={() => router.navigate('/(student)/profile')}
            style={styles.avatarOuter}
          >
            <View style={styles.avatarInner}>
              <AvatarCircle
                name={st?.name || 'LC'}
                photo={st?.profilePhoto || user?.profilePhoto}
                size={72}
                backgroundColor={COLORS.white}
                textColor={COLORS.royalBlue}
                borderColor={COLORS.white}
              />
            </View>
            <View style={styles.avatarBadge}>
              <GraduationCap size={12} color={COLORS.white} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.navigate('/(student)/profile')}
            style={styles.studentDetailsCol}
          >
            <Text style={styles.detailsLabel}>Student Details</Text>
            <Text style={styles.studentName} numberOfLines={1}>
              {st?.name || 'Student'}
            </Text>
            <Text style={styles.sessionText}>
              2026–2027{st ? ` • ${st.className}-${st.section}` : ''}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.navigate('/(student)/attendance')}
            style={styles.ringCol}
          >
            <AttendanceRing percentage={attPct} size={78} strokeWidth={6} fontSize={14} />
            <Text style={styles.ringLabel}>Attendance</Text>
          </Pressable>
        </View>

        <View style={styles.divider} />

        {/* Page 1: Clean 3x3 Quick Grid */}
        <View style={styles.gridWrap}>
          {gridTiles.map((tile) => (
            <Pressable
              key={tile.key}
              onPress={tile.onPress}
              style={({ pressed }) => [styles.gridItem, pressed && { opacity: 0.72 }]}
            >
              <View style={[styles.iconCircle, { backgroundColor: tile.tint }]}>
                {tile.icon}
              </View>
              <Text style={styles.gridLabel} numberOfLines={1}>
                {tile.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Page 1: Follow Us Social Bar */}
        <View style={styles.followPill}>
          <Pressable
            onPress={() => openSocialInfo('Website & Community')}
            style={[styles.socialCircle, { backgroundColor: '#1877F2' }]}
          >
            <Text style={styles.socialLetter}>f</Text>
          </Pressable>
          <Pressable
            onPress={() => openSocialInfo('Campus Videos')}
            style={[styles.socialCircle, { backgroundColor: '#EF4444' }]}
          >
            <Text style={styles.socialLetter}>▶</Text>
          </Pressable>
          <Pressable
            onPress={() => openSocialInfo('School Gallery')}
            style={[styles.socialCircle, { backgroundColor: '#EC4899' }]}
          >
            <Globe size={14} color={COLORS.white} />
          </Pressable>
          <Pressable
            onPress={() => setCommOpen(true)}
            style={styles.followTextBtn}
          >
            <Text style={styles.followText}>Follow Us</Text>
            <ChevronRight size={15} color={COLORS.navyDark} />
          </Pressable>
        </View>

        <SchoolBottomIllustration />
      </ScrollView>

      {/* Page 5: Slide-Down Student Menu */}
      <StudentMenuModal
        visible={menuOpen}
        student={st || null}
        onClose={() => setMenuOpen(false)}
        onSignOut={() => void signOut()}
      />

      {/* Official Fee Receipt Modal */}
      <FeeReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />

      {/* School Communication / Contact Modal */}
      <Modal
        visible={commOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCommOpen(false)}
      >
        <View style={styles.commBackdrop}>
          <View style={styles.commCard}>
            <View style={styles.commHeader}>
              <Text style={styles.commTitle}>School Communication Desk</Text>
              <Pressable onPress={() => setCommOpen(false)} hitSlop={10}>
                <X size={20} color={COLORS.muted} />
              </Pressable>
            </View>
            <Text style={styles.commSub}>
              Reach {SCHOOL_INFO.name} administration or view latest parent circulars.
            </Text>

            <View style={styles.commActions}>
              <Pressable
                onPress={() =>
                  void Linking.openURL(`tel:${SCHOOL_INFO.helpline.replace(/\s+/g, '')}`)
                }
                style={styles.commBtn}
              >
                <PhoneCall size={18} color={COLORS.royalBlue} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.commBtnTitle}>Call School Helpline</Text>
                  <Text style={styles.commBtnSub}>{SCHOOL_INFO.helpline}</Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => void Linking.openURL(`mailto:${SCHOOL_INFO.officeEmail}`)}
                style={styles.commBtn}
              >
                <Mail size={18} color={COLORS.royalBlue} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.commBtnTitle}>Email School Office</Text>
                  <Text style={styles.commBtnSub}>{SCHOOL_INFO.officeEmail}</Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() =>
                  void Linking.openURL(
                    `https://www.google.com/maps/search/?api=1&query=${SCHOOL_INFO.coordinates.lat},${SCHOOL_INFO.coordinates.lng}`
                  )
                }
                style={styles.commBtn}
              >
                <MapPin size={18} color={COLORS.royalBlue} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.commBtnTitle}>Campus Address & Map</Text>
                  <Text style={styles.commBtnSub}>{SCHOOL_INFO.shortAddress}</Text>
                </View>
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                setCommOpen(false);
                router.navigate('/(student)/notifications');
              }}
              style={styles.commNoticesBtn}
            >
              <Text style={styles.commNoticesBtnText}>Open All School Circulars →</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SoftBlueBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 4,
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  studentTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  avatarOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: COLORS.white,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  avatarInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.royalBlue,
  },
  avatarBadge: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.royalBlue,
    borderWidth: 2,
    borderColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentDetailsCol: {
    flex: 1,
    gap: 2,
  },
  detailsLabel: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '500',
  },
  studentName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  sessionText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  ringCol: {
    alignItems: 'center',
    gap: 4,
  },
  ringLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E9FA',
    marginVertical: 10,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 18,
    paddingHorizontal: 4,
    marginTop: 6,
  },
  gridItem: {
    width: '31%',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.white,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  gridLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.navyDark,
    textAlign: 'center',
  },
  followPill: {
    alignSelf: 'center',
    marginTop: 22,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#E5EDFC',
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  socialCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  socialLetter: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  followTextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingLeft: 4,
  },
  followText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navyDark,
  },
  commBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 33, 82, 0.45)',
    justifyContent: 'flex-end',
  },
  commCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
  },
  commHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  commTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  commSub: {
    fontSize: 12,
    color: COLORS.muted,
  },
  commActions: {
    gap: 10,
  },
  commBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: '#F4F7FE',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E9FA',
  },
  commBtnTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.navyDark,
  },
  commBtnSub: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  commNoticesBtn: {
    backgroundColor: COLORS.royalBlue,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  commNoticesBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 14,
  },
});
