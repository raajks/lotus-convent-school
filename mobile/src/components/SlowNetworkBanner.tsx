import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gauge, WifiOff, X } from 'lucide-react-native';
import { COLORS } from '@/constants/school';
import { subscribeMobileNetworkStatus, type MobileNetworkSnapshot } from '@/services/api';

export function SlowNetworkBanner() {
  const insets = useSafeAreaInsets();
  const [snap, setSnap] = useState<MobileNetworkSnapshot>({ isSlow: false, reason: null });
  const [dismissed, setDismissed] = useState(false);
  const slideX = useRef(new Animated.Value(320)).current;

  useEffect(() => {
    let prevSlow = false;
    return subscribeMobileNetworkStatus((next) => {
      setSnap(next);
      if (next.isSlow && !prevSlow) {
        setDismissed(false);
      }
      if (!next.isSlow && prevSlow) {
        setDismissed(false);
      }
      prevSlow = next.isSlow;
    });
  }, []);

  const visible = snap.isSlow && !dismissed;

  useEffect(() => {
    Animated.spring(slideX, {
      toValue: visible ? 0 : 340,
      useNativeDriver: true,
      damping: 18,
      stiffness: 180,
    }).start();
  }, [slideX, visible]);

  if (!visible) return null;

  const isError = snap.reason === 'error';

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          top: insets.top + 56,
          transform: [{ translateX: slideX }],
        },
      ]}
    >
      <View style={[styles.card, isError ? styles.cardError : styles.cardSlow]}>
        <View style={styles.iconBox}>
          {isError ? (
            <WifiOff size={18} color="#FECDD3" />
          ) : (
            <Gauge size={18} color="#FDE68A" />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            {isError ? 'Network Unstable' : 'Slow Internet Detected'}
          </Text>
          <Text style={styles.desc}>
            {isError
              ? 'Unable to reach server — please check your internet connection.'
              : 'Slow internet detected — ERP is loading, please wait...'}
          </Text>
        </View>
        <Pressable onPress={() => setDismissed(true)} hitSlop={10} style={styles.closeBtn}>
          <X size={15} color="#CBD5E1" />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    right: 12,
    zIndex: 999,
    maxWidth: 315,
    width: '84%',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 10,
  },
  cardSlow: {
    backgroundColor: COLORS.navyDark,
    borderColor: '#F59E0B',
  },
  cardError: {
    backgroundColor: '#4C0519',
    borderColor: '#F43F5E',
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FDE68A',
  },
  desc: {
    fontSize: 11,
    color: '#E2E8F0',
    lineHeight: 15,
    marginTop: 2,
  },
  closeBtn: {
    padding: 2,
  },
});
