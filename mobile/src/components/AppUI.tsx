import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertCircle, ArrowLeft, Bell, Inbox, RefreshCw } from 'lucide-react-native';
import { COLORS } from '@/constants/school';
import { useMobileNotifications } from '@/context/MobileNotificationContext';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightElement?: React.ReactNode;
}

export function AppHeader({ title, subtitle, onBack, rightElement }: AppHeaderProps) {
  return (
    <SafeAreaView edges={['top']} style={styles.headerSafe}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
              hitSlop={10}
            >
              <ArrowLeft size={20} color={COLORS.white} />
            </Pressable>
          ) : null}
          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        {rightElement ? <View>{rightElement}</View> : null}
      </View>
      <View style={styles.headerGoldRule} />
    </SafeAreaView>
  );
}

export function HeaderBellButton({
  onPress,
  hasUnread,
}: {
  onPress?: () => void;
  hasUnread?: boolean;
}) {
  const { unreadCount, openBell } = useMobileNotifications();
  const count = unreadCount;
  const showDot = hasUnread ?? count > 0;

  return (
    <Pressable
      onPress={onPress || openBell}
      hitSlop={10}
      style={({ pressed }) => [
        {
          width: 38,
          height: 38,
          borderRadius: 19,
          backgroundColor: 'rgba(255,255,255,0.14)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.2)',
          alignItems: 'center',
          justifyContent: 'center',
        },
        pressed && { opacity: 0.72 },
      ]}
    >
      <Bell size={19} color={COLORS.white} />
      {showDot || count > 0 ? (
        <View
          style={{
            position: 'absolute',
            top: 4,
            right: 4,
            minWidth: count > 0 ? 16 : 9,
            height: count > 0 ? 16 : 9,
            borderRadius: 9,
            paddingHorizontal: count > 0 ? 3 : 0,
            backgroundColor: '#E11D48',
            borderWidth: 1.5,
            borderColor: COLORS.navyDark,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {count > 0 ? (
            <Text style={{ fontSize: 9, fontWeight: '800', color: COLORS.white }}>
              {count > 9 ? '9+' : count}
            </Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export type BadgeTone = 'navy' | 'gold' | 'success' | 'warning' | 'danger' | 'neutral';

const BADGE_STYLES: Record<BadgeTone, { bg: string; fg: string }> = {
  navy: { bg: COLORS.blueSoft, fg: COLORS.navy },
  gold: { bg: COLORS.goldSoft, fg: COLORS.warning },
  success: { bg: COLORS.successBg, fg: COLORS.success },
  warning: { bg: COLORS.warningBg, fg: COLORS.warning },
  danger: { bg: COLORS.dangerBg, fg: COLORS.danger },
  neutral: { bg: '#F1F5F9', fg: COLORS.textSecondary },
};

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: BadgeTone }) {
  const colors = BADGE_STYLES[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.badgeText, { color: colors.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function StatTile({
  label,
  value,
  hint,
  icon,
  accentColor = COLORS.navy,
  style,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  accentColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.statTile, { borderLeftColor: accentColor }, style]}>
      <View style={styles.statTopRow}>
        <Text style={styles.statLabel} numberOfLines={1}>
          {label}
        </Text>
        {icon ? <View style={styles.statIconWrap}>{icon}</View> : null}
      </View>
      <Text style={styles.statValue} numberOfLines={1}>
        {value}
      </Text>
      {hint ? (
        <Text style={styles.statHint} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'navy',
  icon,
  style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'navy' | 'gold' | 'outline' | 'danger';
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const isDisabled = disabled || loading;
  const bg =
    variant === 'gold'
      ? COLORS.gold
      : variant === 'danger'
      ? COLORS.danger
      : variant === 'outline'
      ? COLORS.white
      : COLORS.navy;
  const fg = variant === 'outline' ? COLORS.navy : COLORS.white;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg },
        variant === 'outline' && styles.outlineButton,
        isDisabled && { opacity: 0.6 },
        pressed && !isDisabled && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? <View style={styles.buttonIcon}>{icon}</View> : null}
          <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function LoadingView({ message = 'Loading Lotus Convent School ERP...' }: { message?: string }) {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <View style={styles.skeletonContainer}>
      <Animated.View style={[styles.skeletonBanner, { opacity: pulse }]}>
        <View style={styles.skeletonCircle} />
        <View style={{ flex: 1, gap: 8 }}>
          <View style={[styles.skeletonLine, { width: '68%', height: 14 }]} />
          <View style={[styles.skeletonLine, { width: '48%', height: 11 }]} />
        </View>
      </Animated.View>

      <View style={styles.skeletonGrid}>
        {[0, 1, 2, 3].map((idx) => (
          <Animated.View key={idx} style={[styles.skeletonTile, { opacity: pulse }]}>
            <View style={[styles.skeletonLine, { width: '58%', height: 11 }]} />
            <View style={[styles.skeletonLine, { width: '44%', height: 22, marginTop: 10 }]} />
            <View style={[styles.skeletonLine, { width: '74%', height: 9, marginTop: 8 }]} />
          </Animated.View>
        ))}
      </View>

      {[0, 1, 2].map((idx) => (
        <Animated.View key={idx} style={[styles.skeletonListCard, { opacity: pulse }]}>
          <View style={[styles.skeletonCircle, { width: 40, height: 40, borderRadius: 12 }]} />
          <View style={{ flex: 1, gap: 7 }}>
            <View style={[styles.skeletonLine, { width: '72%', height: 13 }]} />
            <View style={[styles.skeletonLine, { width: '52%', height: 10 }]} />
          </View>
        </Animated.View>
      ))}

      <Text style={styles.skeletonCaption}>{message}</Text>
    </View>
  );
}

export function EmptyState({
  title,
  subtitle,
  icon,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
}) {
  return (
    <View style={styles.emptyBox}>
      <View style={styles.emptyIconCircle}>{icon || <Inbox size={24} color={COLORS.navy} />}</View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={styles.errorBanner}>
      <View style={styles.errorRow}>
        <AlertCircle size={18} color={COLORS.danger} />
        <Text style={styles.errorText}>{message}</Text>
      </View>
      {onRetry ? (
        <Pressable onPress={onRetry} style={styles.retryChip}>
          <RefreshCw size={14} color={COLORS.navy} />
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  headerSafe: {
    backgroundColor: COLORS.navyDark,
  },
  headerRow: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: 2,
  },
  headerGoldRule: {
    height: 3,
    backgroundColor: COLORS.goldBright,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statTile: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderLeftWidth: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  statTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
    flex: 1,
  },
  statIconWrap: {
    marginLeft: 6,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  statHint: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },
  button: {
    minHeight: 46,
    borderRadius: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineButton: {
    borderWidth: 1.5,
    borderColor: COLORS.navy,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '700',
  },
  skeletonContainer: {
    flex: 1,
    padding: 16,
    gap: 12,
    backgroundColor: COLORS.background,
  },
  skeletonBanner: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skeletonCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E2E8F0',
  },
  skeletonLine: {
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  skeletonTile: {
    width: '48.3%',
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  skeletonListCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  skeletonCaption: {
    textAlign: 'center',
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
    marginTop: 4,
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 4,
    textAlign: 'center',
    lineHeight: 19,
  },
  errorBanner: {
    backgroundColor: COLORS.dangerBg,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FECDD3',
    gap: 8,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  retryChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.white,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  retryText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navy,
  },
});
