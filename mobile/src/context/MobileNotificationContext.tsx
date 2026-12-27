import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '@/context/AuthContext';
import { notificationApi } from '@/services/api';
import type { NoticeItem } from '@/types';

interface MobileNotificationContextValue {
  notices: NoticeItem[];
  unreadCount: number;
  bellOpen: boolean;
  openBell: () => void;
  closeBell: () => void;
  markAllRead: () => void;
  liveAlert: NoticeItem | null;
  dismissLiveAlert: () => void;
  refreshNow: () => Promise<void>;
}

const MobileNotificationContext = createContext<MobileNotificationContextValue | null>(null);

async function readSeenTimestamp(key: string): Promise<number> {
  try {
    const raw =
      Platform.OS === 'web'
        ? typeof localStorage !== 'undefined'
          ? localStorage.getItem(key)
          : null
        : await SecureStore.getItemAsync(key);
    return raw ? Number(raw) || 0 : 0;
  } catch {
    return 0;
  }
}

async function writeSeenTimestamp(key: string, value: number): Promise<void> {
  try {
    const str = String(value);
    if (Platform.OS === 'web') {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, str);
      return;
    }
    await SecureStore.setItemAsync(key, str);
  } catch {
    // Ignore storage error
  }
}

export function MobileNotificationProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [lastSeenMs, setLastSeenMs] = useState<number>(() => Date.now() - 24 * 60 * 60 * 1000);
  const [bellOpen, setBellOpen] = useState(false);
  const [liveAlert, setLiveAlert] = useState<NoticeItem | null>(null);

  const prevFingerprintRef = useRef<string>('');
  const prevTopNoticeIdRef = useRef<string | null>(null);
  const hydratedRef = useRef(false);
  const alertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!user) {
      setNotices([]);
      setLiveAlert(null);
      prevFingerprintRef.current = '';
      prevTopNoticeIdRef.current = null;
      hydratedRef.current = false;
      return;
    }

    const storeKey = `lcs_mob_notif_seen_${user.id}`;
    void readSeenTimestamp(storeKey).then((saved) => {
      if (saved > 0) {
        setLastSeenMs(saved);
      } else {
        const baseline = Date.now() - 24 * 60 * 60 * 1000;
        setLastSeenMs(baseline);
        void writeSeenTimestamp(storeKey, baseline);
      }
    });
  }, [user]);

  const fetchFeed = useCallback(async () => {
    if (!user) return;
    try {
      const res = await notificationApi.getFeed();
      const incoming = res.notices || [];
      const fingerprint = incoming
        .map((n) => `${n._id}:${n.createdAt || ''}:${n.isPinned ? 1 : 0}`)
        .join('|');

      if (fingerprint !== prevFingerprintRef.current) {
        prevFingerprintRef.current = fingerprint;
        setNotices(incoming);
      }

      const newest = incoming[0];
      if (newest) {
        if (hydratedRef.current && prevTopNoticeIdRef.current && prevTopNoticeIdRef.current !== newest._id) {
          setLiveAlert(newest);
          if (alertTimerRef.current) clearTimeout(alertTimerRef.current);
          alertTimerRef.current = setTimeout(() => {
            setLiveAlert((cur) => (cur?._id === newest._id ? null : cur));
          }, 7000);
        }
        prevTopNoticeIdRef.current = newest._id;
      }
      hydratedRef.current = true;
    } catch {
      // Quiet background sync
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    hydratedRef.current = false;
    prevTopNoticeIdRef.current = null;
    prevFingerprintRef.current = '';

    let active = AppState.currentState === 'active';
    void fetchFeed();

    const timer = setInterval(() => {
      if (active) {
        void fetchFeed();
      }
    }, 6000);

    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      active = state === 'active';
      if (active) {
        void fetchFeed();
      }
    });

    return () => {
      clearInterval(timer);
      sub.remove();
      if (alertTimerRef.current) clearTimeout(alertTimerRef.current);
    };
  }, [fetchFeed, user]);

  const markAllRead = useCallback(() => {
    const now = Date.now();
    setLastSeenMs(now);
    setLiveAlert(null);
    if (user) {
      void writeSeenTimestamp(`lcs_mob_notif_seen_${user.id}`, now);
    }
  }, [user]);

  const unreadCount = useMemo(
    () =>
      notices.filter(
        (n) => (n.createdAt ? new Date(n.createdAt).getTime() : 0) > lastSeenMs
      ).length,
    [lastSeenMs, notices]
  );

  const openBell = useCallback(() => {
    void fetchFeed();
    setBellOpen(true);
  }, [fetchFeed]);

  const closeBell = useCallback(() => setBellOpen(false), []);
  const dismissLiveAlert = useCallback(() => setLiveAlert(null), []);

  const value = useMemo(
    () => ({
      notices,
      unreadCount,
      bellOpen,
      openBell,
      closeBell,
      markAllRead,
      liveAlert,
      dismissLiveAlert,
      refreshNow: fetchFeed,
    }),
    [bellOpen, closeBell, dismissLiveAlert, fetchFeed, liveAlert, markAllRead, notices, openBell, unreadCount]
  );

  return (
    <MobileNotificationContext.Provider value={value}>
      {children}
    </MobileNotificationContext.Provider>
  );
}

export function useMobileNotifications(): MobileNotificationContextValue {
  const ctx = useContext(MobileNotificationContext);
  if (!ctx) {
    return {
      notices: [],
      unreadCount: 0,
      bellOpen: false,
      openBell: () => {},
      closeBell: () => {},
      markAllRead: () => {},
      liveAlert: null,
      dismissLiveAlert: () => {},
      refreshNow: async () => {},
    };
  }
  return ctx;
}
