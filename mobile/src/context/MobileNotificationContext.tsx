import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useAuth } from '@/context/AuthContext';
import { notificationApi } from '@/services/api';
import type { EnquiryItem, NoticeItem } from '@/types';

interface MobileNotificationContextValue {
  notices: NoticeItem[];
  newEnquiries: EnquiryItem[];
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
  const [newEnquiries, setNewEnquiries] = useState<EnquiryItem[]>([]);
  const [lastSeenMs, setLastSeenMs] = useState<number>(() => Date.now() - 24 * 60 * 60 * 1000);
  const [bellOpen, setBellOpen] = useState(false);
  const [liveAlert, setLiveAlert] = useState<NoticeItem | null>(null);

  const prevTopNoticeIdRef = useRef<string | null>(null);
  const hydratedRef = useRef(false);
  const alertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!user) {
      setNotices([]);
      setNewEnquiries([]);
      setLiveAlert(null);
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
      setNotices(incoming);
      setNewEnquiries(res.newEnquiries || []);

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
      // Quiet background polling
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    hydratedRef.current = false;
    prevTopNoticeIdRef.current = null;
    void fetchFeed();

    const timer = setInterval(() => {
      void fetchFeed();
    }, 5000);

    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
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

  const unreadCount = useMemo(() => {
    const nCount = notices.filter(
      (n) => (n.createdAt ? new Date(n.createdAt).getTime() : 0) > lastSeenMs
    ).length;
    const eCount = newEnquiries.filter(
      (e) => (e.createdAt ? new Date(e.createdAt).getTime() : 0) > lastSeenMs
    ).length;
    return nCount + eCount;
  }, [lastSeenMs, newEnquiries, notices]);

  return (
    <MobileNotificationContext.Provider
      value={{
        notices,
        newEnquiries,
        unreadCount,
        bellOpen,
        openBell: () => {
          void fetchFeed();
          setBellOpen(true);
        },
        closeBell: () => setBellOpen(false),
        markAllRead,
        liveAlert,
        dismissLiveAlert: () => setLiveAlert(null),
        refreshNow: fetchFeed,
      }}
    >
      {children}
    </MobileNotificationContext.Provider>
  );
}

export function useMobileNotifications(): MobileNotificationContextValue {
  const ctx = useContext(MobileNotificationContext);
  if (!ctx) {
    return {
      notices: [],
      newEnquiries: [],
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
