import React from 'react';
import {
  Alert,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import {
  Award,
  Bell,
  ChevronLeft,
  ChevronUp,
  Image as ImageIcon,
  Info,
  LogOut,
  Menu,
  PhoneCall,
  Receipt,
  Settings,
  User,
} from 'lucide-react-native';
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import { useMobileNotifications } from '@/context/MobileNotificationContext';
import type { StudentProfile } from '@/types';
import { AvatarCircle } from './AvatarCircle';

export function SoftBlueBackground({ children }: { children: React.ReactNode }) {
  return (
    <View style={styles.canvas}>
      <View style={styles.topRightBlob} pointerEvents="none" />
      <View style={styles.bottomLeftBlob} pointerEvents="none" />
      {children}
    </View>
  );
}

export function StudentTopBar({
  title = SCHOOL_INFO.name,
  twoLineTitle,
  leftMode = 'menu',
  onMenuPress,
  onBackPress,
  rightMode = 'bell',
  onRightPress,
  hasUnread,
}: {
  title?: string;
  twoLineTitle?: [string, string];
  leftMode?: 'menu' | 'back';
  onMenuPress?: () => void;
  onBackPress?: () => void;
  rightMode?: 'bell' | 'settings' | 'none';
  onRightPress?: () => void;
  hasUnread?: boolean;
}) {
  const { unreadCount, openBell } = useMobileNotifications();
  const showBadge = hasUnread || unreadCount > 0;

  return (
    <SafeAreaView edges={['top']} style={styles.topSafe}>
      <View style={styles.topBar}>
        {leftMode === 'menu' ? (
          <Pressable
            onPress={onMenuPress}
            style={({ pressed }) => [styles.iconHit, pressed && { opacity: 0.6 }]}
            hitSlop={10}
          >
            <Menu size={24} color={COLORS.navyDark} strokeWidth={2.2} />
          </Pressable>
        ) : (
          <Pressable
            onPress={onBackPress || (() => router.navigate('/(student)'))}
            style={({ pressed }) => [styles.iconHit, pressed && { opacity: 0.6 }]}
            hitSlop={10}
          >
            <ChevronLeft size={26} color={COLORS.navyDark} strokeWidth={2.4} />
          </Pressable>
        )}

        <View style={styles.titleCenterWrap}>
          {twoLineTitle ? (
            <View>
              <Text style={styles.twoLineText} numberOfLines={1}>
                {twoLineTitle[0]}
              </Text>
              <Text style={styles.twoLineText} numberOfLines={1}>
                {twoLineTitle[1]}
              </Text>
            </View>
          ) : (
            <Text style={styles.singleTitleText} numberOfLines={1}>
              {title}
            </Text>
          )}
        </View>

        {rightMode === 'bell' ? (
          <Pressable
            onPress={onRightPress || openBell}
            style={({ pressed }) => [styles.iconHit, pressed && { opacity: 0.6 }]}
            hitSlop={10}
          >
            <Bell size={23} color={COLORS.navyDark} strokeWidth={2.1} />
            {showBadge ? <View style={styles.redDot} /> : null}
          </Pressable>
        ) : rightMode === 'settings' ? (
          <Pressable
            onPress={onRightPress}
            style={({ pressed }) => [styles.iconHit, pressed && { opacity: 0.6 }]}
            hitSlop={10}
          >
            <Settings size={22} color={COLORS.navyDark} strokeWidth={2.1} />
          </Pressable>
        ) : (
          <View style={styles.iconHit} />
        )}
      </View>
    </SafeAreaView>
  );
}

export function AttendanceRing({
  percentage,
  size = 84,
  strokeWidth = 7,
  fontSize = 15,
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  fontSize?: number;
}) {
  const safePct = Math.max(0, Math.min(100, Number(percentage) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (safePct / 100) * circumference;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#DCE7FE"
          strokeWidth={strokeWidth}
          fill={COLORS.white}
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={COLORS.royalBlue}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={[styles.ringText, { fontSize }]}>{safePct.toFixed(1)}%</Text>
    </View>
  );
}

export function SchoolBottomIllustration() {
  return (
    <View style={styles.footerArtWrap} pointerEvents="none">
      <Svg width="100%" height={78} viewBox="0 0 360 78" preserveAspectRatio="none">
        <Path
          d="M0 32 Q 90 12 180 34 T 360 28 L 360 78 L 0 78 Z"
          fill="#DDE8FF"
          opacity={0.7}
        />
        <Path
          d="M0 48 Q 110 34 230 50 T 360 44 L 360 78 L 0 78 Z"
          fill="#CEDEFF"
          opacity={0.55}
        />
        {/* Subtle School Building Silhouette on Right */}
        <Rect x="220" y="34" width="94" height="44" rx="3" fill="#B8CEFC" opacity={0.85} />
        <Rect x="255" y="20" width="24" height="58" rx="2" fill="#9EBDFB" opacity={0.9} />
        <Path d="M250 22 L267 10 L284 22 Z" fill="#82ABFA" opacity={0.9} />
        <Circle cx="267" cy="28" r="5" fill="#EFF6FF" />
        <Rect x="230" y="44" width="10" height="12" rx="1.5" fill="#EFF6FF" />
        <Rect x="294" y="44" width="10" height="12" rx="1.5" fill="#EFF6FF" />
        {/* Books + Cap Accent on Left */}
        <Rect x="28" y="58" width="52" height="10" rx="4" fill="#7EA6F8" opacity={0.85} />
        <Rect x="34" y="48" width="42" height="9" rx="4" fill="#9BBDFC" opacity={0.9} />
        <Path d="M36 42 L55 34 L74 42 L55 50 Z" fill="#2563EB" opacity={0.8} />
      </Svg>
    </View>
  );
}

export function StudentMenuModal({
  visible,
  student,
  onClose,
  onSignOut,
}: {
  visible: boolean;
  student: StudentProfile | null;
  onClose: () => void;
  onSignOut: () => void;
}) {
  const initials = (student?.name || 'LC')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const handlePrivacy = () => {
    onClose();
    Alert.alert(
      'Privacy Policy & App Info',
      `${SCHOOL_INFO.name}\n${SCHOOL_INFO.address}\n\nYour student attendance, fee receipts, exam report cards, and conduct data are encrypted with JWT role-based security and synced exclusively with Lotus Convent School's official database.`
    );
  };

  const handleLogout = () => {
    onClose();
    Alert.alert('Logout', 'Are you sure you want to log out of Student & Parent App?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: onSignOut },
    ]);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.menuBackdrop} onPress={onClose}>
        <Pressable style={styles.menuSheet} onPress={() => {}}>
          <SafeAreaView edges={['top']}>
            <View style={styles.menuHeader}>
              <View style={styles.menuTitleRow}>
                <Text style={styles.menuSchool}>{SCHOOL_INFO.name}</Text>
                <Pressable onPress={onClose} hitSlop={10}>
                  <ChevronUp size={22} color={COLORS.navyDark} />
                </Pressable>
              </View>

              <View style={styles.menuStudentRow}>
                <AvatarCircle
                  name={student?.name || 'LC'}
                  photo={student?.profilePhoto}
                  size={46}
                  backgroundColor={COLORS.white}
                  textColor={COLORS.royalBlue}
                  borderColor={COLORS.white}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuName}>{student?.name || 'Student'}</Text>
                  <Text style={styles.menuSession}>
                    Session: {SCHOOL_INFO.academicYear} • {student ? `${student.className}-${student.section}` : ''}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.menuItems}>
              <MenuRow
                icon={<User size={19} color={COLORS.royalBlue} />}
                label="My Profile"
                onPress={() => {
                  onClose();
                  router.navigate('/(student)/profile');
                }}
              />
              <MenuRow
                icon={<Receipt size={19} color={COLORS.royalBlue} />}
                label="Fee Ledger & Receipts"
                onPress={() => {
                  onClose();
                  router.navigate('/(student)/fees');
                }}
              />
              <MenuRow
                icon={<Award size={19} color={COLORS.royalBlue} />}
                label="Results & Behaviour Report"
                onPress={() => {
                  onClose();
                  router.navigate({ pathname: '/(student)/academics', params: { tab: 'behaviour' } });
                }}
              />
              <MenuRow
                icon={<ImageIcon size={19} color={COLORS.royalBlue} />}
                label="Campus Image Gallery"
                onPress={() => {
                  onClose();
                  router.navigate('/(student)/gallery');
                }}
              />
              <MenuRow
                icon={<PhoneCall size={19} color={COLORS.royalBlue} />}
                label={`Call Helpline (${SCHOOL_INFO.helpline})`}
                onPress={() => {
                  onClose();
                  void Linking.openURL(`tel:${SCHOOL_INFO.helpline.replace(/\s+/g, '')}`);
                }}
              />
              <MenuRow
                icon={<Info size={19} color={COLORS.royalBlue} />}
                label="Privacy Policy"
                onPress={handlePrivacy}
              />
              <MenuRow
                icon={<LogOut size={19} color={COLORS.danger} />}
                label="Logout"
                danger
                onPress={handleLogout}
              />
            </View>
          </SafeAreaView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
  danger = false,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.menuRow, pressed && { backgroundColor: COLORS.blueSoft }]}
    >
      <View style={styles.menuRowIcon}>{icon}</View>
      <Text style={[styles.menuRowLabel, danger && { color: COLORS.danger }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
    backgroundColor: COLORS.skyCanvas,
  },
  topRightBlob: {
    position: 'absolute',
    top: -60,
    right: -70,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: '#E1ECFF',
    opacity: 0.75,
  },
  bottomLeftBlob: {
    position: 'absolute',
    bottom: 70,
    left: -90,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: '#E6EFFF',
    opacity: 0.6,
  },
  topSafe: {
    backgroundColor: 'transparent',
  },
  topBar: {
    paddingHorizontal: 18,
    paddingTop: 6,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  iconHit: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCenterWrap: {
    flex: 1,
    alignItems: 'center',
  },
  twoLineText: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.navyDark,
    textAlign: 'center',
    lineHeight: 22,
  },
  singleTitleText: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navyDark,
    textAlign: 'center',
  },
  redDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.rose,
    borderWidth: 1.5,
    borderColor: COLORS.white,
  },
  ringText: {
    position: 'absolute',
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  footerArtWrap: {
    width: '100%',
    marginTop: 8,
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 33, 82, 0.42)',
    justifyContent: 'flex-start',
  },
  menuSheet: {
    backgroundColor: COLORS.white,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingBottom: 16,
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 8,
  },
  menuHeader: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EFF4FF',
    gap: 12,
  },
  menuTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuSchool: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  menuStudentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 2,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuAvatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.royalBlue,
  },
  menuName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  menuSession: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  menuItems: {
    paddingHorizontal: 14,
    paddingTop: 8,
    gap: 2,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  menuRowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#F3F7FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuRowLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.navyDark,
  },
});
