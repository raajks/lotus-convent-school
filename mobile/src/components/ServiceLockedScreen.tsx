import React, { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertTriangle, LogOut, PhoneCall, RefreshCw, ShieldAlert } from 'lucide-react-native';
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import type { ServiceBlockInfo } from '@/types';

interface ServiceLockedScreenProps {
  block: ServiceBlockInfo;
  onRetry?: () => Promise<void> | void;
  onSignOut?: () => Promise<void> | void;
}

export function ServiceLockedScreen({ block, onRetry, onSignOut }: ServiceLockedScreenProps) {
  const [checking, setChecking] = useState(false);

  const handleRetry = async () => {
    if (!onRetry) return;
    setChecking(true);
    try {
      await onRetry();
    } finally {
      setChecking(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          <Image
            source={require('../../assets/lcs-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.schoolName}>{SCHOOL_INFO.name}</Text>

          <View style={styles.iconCircle}>
            {block.scope === 'global' || block.scope === 'mobileApp' ? (
              <ShieldAlert size={32} color={COLORS.rose} />
            ) : (
              <AlertTriangle size={32} color={COLORS.rose} />
            )}
          </View>

          <View style={styles.badge}>
            <Text style={styles.badgeText}>SERVICE NOTICE</Text>
          </View>

          <Text style={styles.title}>{block.title}</Text>
          <Text style={styles.message}>{block.message}</Text>

          {block.supportContact ? (
            <Pressable
              onPress={() => {
                const phoneMatch = block.supportContact?.match(/\+?[\d\s\-]{10,15}/);
                if (phoneMatch) {
                  void Linking.openURL(`tel:${phoneMatch[0].replace(/\s+/g, '')}`);
                }
              }}
              style={styles.supportBox}
            >
              <PhoneCall size={16} color={COLORS.warning} />
              <Text style={styles.supportText}>{block.supportContact}</Text>
            </Pressable>
          ) : null}

          <View style={styles.actions}>
            {onRetry ? (
              <Pressable
                onPress={() => void handleRetry()}
                disabled={checking}
                style={({ pressed }) => [styles.retryBtn, pressed && { opacity: 0.85 }]}
              >
                <RefreshCw size={16} color={COLORS.white} />
                <Text style={styles.retryText}>
                  {checking ? 'Checking Status...' : 'Check Status'}
                </Text>
              </Pressable>
            ) : null}

            {onSignOut ? (
              <Pressable
                onPress={() => void onSignOut()}
                style={({ pressed }) => [styles.signOutBtn, pressed && { opacity: 0.85 }]}
              >
                <LogOut size={16} color={COLORS.danger} />
                <Text style={styles.signOutText}>Sign Out</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.navyDark,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 8,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  schoolName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.muted,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  badge: {
    backgroundColor: '#FFE4E6',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.danger,
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navyDark,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  supportBox: {
    width: '100%',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  supportText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.warning,
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    gap: 10,
    marginTop: 6,
  },
  retryBtn: {
    backgroundColor: COLORS.navy,
    borderRadius: 14,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  retryText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
  },
  signOutBtn: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 14,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  signOutText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '800',
  },
});
