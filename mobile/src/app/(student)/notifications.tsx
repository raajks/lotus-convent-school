import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Award,
  Bell,
  Calendar,
  CalendarClock,
  ChevronRight,
  FileText,
  Image as ImageIcon,
  Megaphone,
  X,
} from 'lucide-react-native';
import { Badge, EmptyState, ErrorBanner, LoadingView } from '@/components/AppUI';
import { SoftBlueBackground, StudentTopBar } from '@/components/StudentThemeUI';
import { COLORS } from '@/constants/school';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { studentApi } from '@/services/api';
import type { NoticeItem, StudentDashboardResponse } from '@/types';

interface FeedNotification {
  id: string;
  title: string;
  body: string;
  dateLabel: string;
  category: string;
  senderRole?: 'admin' | 'teacher';
  senderLabel: string;
  iconType: 'circular' | 'event' | 'exam' | 'bell' | 'gallery';
}

export default function StudentNotificationsScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(student)' });

  const [senderFilter, setSenderFilter] = useState<'all' | 'admin' | 'teacher'>('all');
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [dash, setDash] = useState<StudentDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<FeedNotification | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setError('');
      const [hwRes, dashRes] = await Promise.all([
        studentApi.getHomework(),
        studentApi.getDashboard(),
      ]);
      setNotices(hwRes.notices);
      setDash(dashRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const feed = useMemo<FeedNotification[]>(() => {
    const items: FeedNotification[] = [];

    for (const n of notices) {
      const iconType: FeedNotification['iconType'] =
        n.category === 'Exam'
          ? 'exam'
          : n.category === 'Event'
          ? 'gallery'
          : n.category === 'Holiday'
          ? 'event'
          : 'circular';

      items.push({
        id: `n-${n._id}`,
        title: n.title,
        body: n.content,
        dateLabel: n.eventDate || (n.createdAt ? n.createdAt.slice(0, 10) : 'Circular'),
        category: n.category,
        senderRole: n.senderRole || 'admin',
        senderLabel: n.senderRole === 'teacher' ? 'Teacher' : 'Principal',
        iconType,
      });
    }

    if (dash?.latestResult) {
      items.push({
        id: `res-${dash.latestResult._id}`,
        title: 'Result Declared',
        body: `${dash.latestResult.examType} Result (${dash.latestResult.percentage}% • Grade ${dash.latestResult.grade}) is now available in your Report Card.`,
        dateLabel: dash.latestResult.academicYear || '2026-27',
        category: 'Academic',
        senderRole: 'teacher',
        senderLabel: 'Academic',
        iconType: 'exam',
      });
    }

    if (dash?.recentAttendance?.some((a) => a.status === 'Absent')) {
      const abs = dash.recentAttendance.find((a) => a.status === 'Absent');
      if (abs) {
        items.push({
          id: `att-${abs.date}`,
          title: 'Attendance Alert',
          body: `Your ward ${dash.student.name} was marked Absent on ${abs.date}. Please keep class teacher informed.`,
          dateLabel: abs.date,
          category: 'Attendance',
          senderRole: 'teacher',
          senderLabel: 'Attendance',
          iconType: 'bell',
        });
      }
    }

    return items;
  }, [dash, notices]);

  const filteredFeed = useMemo(
    () =>
      senderFilter === 'all'
        ? feed
        : feed.filter((item) => (item.senderRole || 'admin') === senderFilter),
    [feed, senderFilter]
  );

  const renderIcon = (type: FeedNotification['iconType']) => {
    if (type === 'exam') return <Award size={21} color={COLORS.royalBlue} />;
    if (type === 'gallery') return <ImageIcon size={21} color={COLORS.royalBlue} />;
    if (type === 'event') return <CalendarClock size={21} color={COLORS.royalBlue} />;
    if (type === 'bell') return <Bell size={21} color={COLORS.royalBlue} />;
    return <Megaphone size={21} color={COLORS.royalBlue} />;
  };

  return (
    <SoftBlueBackground>
      <StudentTopBar
        title="Notifications"
        leftMode="back"
        rightMode="none"
      />

      {loading && feed.length === 0 ? (
        <LoadingView message="Loading notices & circulars..." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadAll();
              }}
              colors={[COLORS.royalBlue]}
            />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void loadAll()} /> : null}

          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 4 }}>
            {(
              [
                { key: 'all', label: 'All Notices' },
                { key: 'admin', label: 'Principal' },
                { key: 'teacher', label: 'Teachers' },
              ] as const
            ).map((f) => (
              <Pressable
                key={f.key}
                onPress={() => setSenderFilter(f.key)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 10,
                  alignItems: 'center',
                  backgroundColor: senderFilter === f.key ? COLORS.royalBlue : COLORS.white,
                  borderWidth: 1,
                  borderColor: senderFilter === f.key ? COLORS.royalBlue : COLORS.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: senderFilter === f.key ? COLORS.white : COLORS.navyDark,
                  }}
                >
                  {f.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {filteredFeed.length === 0 ? (
            <EmptyState
              title="No notifications right now"
              subtitle="School circulars, exam notices, and alerts appear here."
            />
          ) : (
            filteredFeed.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => setSelected(item)}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
              >
                <View style={styles.leftAccentBar} />
                <View style={styles.iconCircle}>{renderIcon(item.iconType)}</View>

                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.cardTopRow}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <View style={styles.datePill}>
                      <Calendar size={11} color={COLORS.royalBlue} />
                      <Text style={styles.dateText}>{item.dateLabel}</Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: COLORS.royalBlue }}>
                    From {item.senderLabel} • {item.category}
                  </Text>
                  <Text style={styles.cardBody} numberOfLines={2}>
                    {item.body}
                  </Text>
                </View>

                <ChevronRight size={17} color="#94A3B8" />
              </Pressable>
            ))
          )}
        </ScrollView>
      )}

      <Modal
        visible={Boolean(selected)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Badge label={selected?.category || 'Circular'} tone="navy" />
              <Pressable onPress={() => setSelected(null)} hitSlop={10}>
                <X size={20} color={COLORS.muted} />
              </Pressable>
            </View>
            <Text style={styles.modalTitle}>{selected?.title}</Text>
            <View style={styles.modalDateRow}>
              <FileText size={13} color={COLORS.royalBlue} />
              <Text style={styles.modalDate}>{selected?.dateLabel}</Text>
            </View>
            <Text style={styles.modalBody}>{selected?.body}</Text>
          </View>
        </View>
      </Modal>
    </SoftBlueBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    gap: 10,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#E5EDFC',
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  leftAccentBar: {
    position: 'absolute',
    left: 0,
    top: 12,
    bottom: 12,
    width: 3.5,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    backgroundColor: '#7EA6F8',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#EEF4FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.navyDark,
    flex: 1,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF4FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  dateText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.navyDark,
  },
  cardBody: {
    fontSize: 12,
    color: COLORS.muted,
    lineHeight: 17,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 33, 82, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 20,
    gap: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  modalDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalDate: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.royalBlue,
  },
  modalBody: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 21,
    marginTop: 4,
  },
});
