import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  ArrowRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  FileText,
  Lightbulb,
  Megaphone,
  Sparkles,
} from 'lucide-react-native';
import { EmptyState, ErrorBanner, LoadingView } from '@/components/AppUI';
import {
  SoftBlueBackground,
  StudentMenuModal,
  StudentTopBar,
} from '@/components/StudentThemeUI';
import { COLORS } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { studentApi } from '@/services/api';
import type { HomeworkItem, NoticeItem, StudentProfile } from '@/types';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

interface CalendarEventItem {
  id: string;
  title: string;
  subtitle: string;
  dateStr: string;
  kind: 'event' | 'holiday' | 'exam';
}

function normalizeDateStr(input?: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function StudentCalendarScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(student)' });
  const { signOut } = useAuth();

  const [monthDate, setMonthDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedISO, setSelectedISO] = useState(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [showAllEvents, setShowAllEvents] = useState(true);

  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setError('');
      const [dash, hw] = await Promise.all([studentApi.getDashboard(), studentApi.getHomework()]);
      setStudent(dash.student);
      setNotices(hw.notices);
      setHomework(hw.homework);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load school calendar');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const allEvents = useMemo<CalendarEventItem[]>(() => {
    const list: CalendarEventItem[] = [];
    for (const n of notices) {
      const dateStr =
        normalizeDateStr(n.eventDate) ||
        normalizeDateStr(n.createdAt) ||
        selectedISO;
      const kind: CalendarEventItem['kind'] =
        n.category === 'Exam' ? 'exam' : n.category === 'Holiday' ? 'holiday' : 'event';
      list.push({
        id: `n-${n._id}`,
        title: n.title,
        subtitle: n.content,
        dateStr,
        kind,
      });
    }
    for (const hw of homework) {
      const dateStr = normalizeDateStr(hw.dueDate);
      if (dateStr) {
        list.push({
          id: `hw-${hw._id}`,
          title: `Homework Due: ${hw.subject}`,
          subtitle: hw.title,
          dateStr,
          kind: 'exam',
        });
      }
    }
    return list.sort((a, b) => a.dateStr.localeCompare(b.dateStr));
  }, [homework, notices, selectedISO]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEventItem[]> = {};
    for (const ev of allEvents) {
      if (!map[ev.dateStr]) map[ev.dateStr] = [];
      map[ev.dateStr].push(ev);
    }
    return map;
  }, [allEvents]);

  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells: { day: number; iso: string; currentMonth: boolean }[] = [];
    for (let i = firstWeekday - 1; i >= 0; i -= 1) {
      const d = prevMonthDays - i;
      const prevDate = new Date(year, month - 1, d);
      const iso = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso, currentMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, iso, currentMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const nextDay = cells.length - (firstWeekday + daysInMonth) + 1;
      const nextDate = new Date(year, month + 1, nextDay);
      const iso = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDay).padStart(2, '0')}`;
      cells.push({ day: nextDay, iso, currentMonth: false });
    }
    return cells;
  }, [month, year]);

  const displayedEvents = useMemo(() => {
    if (showAllEvents) return allEvents;
    return eventsByDate[selectedISO] || [];
  }, [allEvents, eventsByDate, selectedISO, showAllEvents]);

  return (
    <SoftBlueBackground>
      <StudentTopBar
        title="Calendar"
        leftMode="menu"
        onMenuPress={() => setMenuOpen(true)}
        hasUnread={notices.length > 0}
      />

      {loading && notices.length === 0 ? (
        <LoadingView message="Loading school calendar..." />
      ) : (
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

          {/* Page 2: Month Switcher Pill */}
          <View style={styles.monthSwitcher}>
            <Pressable
              onPress={() => setMonthDate(new Date(year, month - 1, 1))}
              hitSlop={10}
            >
              <ChevronLeft size={19} color={COLORS.royalBlue} />
            </Pressable>
            <View style={styles.monthLabelWrap}>
              <CalendarIcon size={16} color={COLORS.navyDark} />
              <Text style={styles.monthLabel}>
                {MONTH_NAMES[month]} {year}
              </Text>
            </View>
            <Pressable
              onPress={() => setMonthDate(new Date(year, month + 1, 1))}
              hitSlop={10}
            >
              <ChevronRight size={19} color={COLORS.royalBlue} />
            </Pressable>
          </View>

          {/* Page 2: Weekdays & Days Grid */}
          <View style={styles.weekRow}>
            {WEEKDAYS.map((w) => (
              <Text key={w} style={styles.weekText}>
                {w}
              </Text>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {calendarCells.map((cell) => {
              const isSelected = cell.iso === selectedISO;
              const dayEvents = eventsByDate[cell.iso] || [];
              const dotColor = dayEvents[0]
                ? dayEvents[0].kind === 'holiday'
                  ? COLORS.goldBright
                  : dayEvents[0].kind === 'exam'
                  ? '#8B5CF6'
                  : COLORS.royalBlue
                : null;

              return (
                <Pressable
                  key={cell.iso}
                  onPress={() => {
                    setSelectedISO(cell.iso);
                    if (dayEvents.length > 0) setShowAllEvents(false);
                  }}
                  style={styles.dayCell}
                >
                  <View style={[styles.dayCircle, isSelected && styles.dayCircleSelected]}>
                    <Text
                      style={[
                        styles.dayNum,
                        !cell.currentMonth && styles.dayMuted,
                        isSelected && styles.dayNumSelected,
                      ]}
                    >
                      {cell.day}
                    </Text>
                  </View>
                  {dotColor ? (
                    <View style={[styles.eventDot, { backgroundColor: dotColor }]} />
                  ) : (
                    <View style={styles.dotPlaceholder} />
                  )}
                </Pressable>
              );
            })}
          </View>

          {/* Page 2: Legend & All Events CTA */}
          <View style={styles.legendRow}>
            <View style={styles.legendItems}>
              <LegendItem color={COLORS.royalBlue} label="Events" />
              <LegendItem color={COLORS.goldBright} label="Holiday" />
              <LegendItem color="#8B5CF6" label="Exam" />
            </View>
            <Pressable onPress={() => setShowAllEvents((v) => !v)} style={styles.allEventsChip}>
              <Text style={styles.allEventsText}>
                {showAllEvents ? 'All Events' : 'Show All'}
              </Text>
              <ArrowRight size={13} color={COLORS.royalBlue} />
            </Pressable>
          </View>

          {/* Page 2: Bottom Upcoming Events Panel */}
          <View style={styles.eventsPanel}>
            <View style={styles.handleBar} />
            <View style={styles.panelHeader}>
              <View style={styles.panelTitleRow}>
                <CalendarIcon size={17} color={COLORS.royalBlue} />
                <Text style={styles.panelTitle}>
                  {showAllEvents ? 'Upcoming Events' : `Events on ${selectedISO}`}
                </Text>
              </View>
              <Pressable onPress={() => setShowAllEvents(true)}>
                <Text style={styles.viewAllLink}>View All →</Text>
              </Pressable>
            </View>

            {displayedEvents.length === 0 ? (
              <EmptyState
                title="No scheduled events"
                subtitle="Tap View All to browse all notices & upcoming due dates."
              />
            ) : (
              <View style={{ gap: 10 }}>
                {displayedEvents.map((ev) => {
                  const parts = ev.dateStr.split('-').map(Number);
                  const dt =
                    parts.length === 3
                      ? new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1)
                      : new Date(ev.dateStr);
                  const monLabel = MONTH_NAMES[dt.getMonth()]?.slice(0, 3) || '';
                  const dayNum = String(dt.getDate() || '');
                  const weekLabel = WEEKDAYS[dt.getDay()] || '';
                  const accent =
                    ev.kind === 'exam'
                      ? '#8B5CF6'
                      : ev.kind === 'holiday'
                      ? COLORS.success
                      : COLORS.royalBlue;
                  const softBg =
                    ev.kind === 'exam'
                      ? '#F3E8FF'
                      : ev.kind === 'holiday'
                      ? '#DCFCE7'
                      : COLORS.blueSoft;

                  return (
                    <View
                      key={ev.id}
                      style={[styles.eventCard, { borderLeftColor: accent }]}
                    >
                      <View style={[styles.eventIconBox, { backgroundColor: softBg }]}>
                        {ev.kind === 'exam' ? (
                          <FileText size={19} color={accent} />
                        ) : ev.kind === 'holiday' ? (
                          <Sparkles size={19} color={accent} />
                        ) : (
                          <Megaphone size={19} color={accent} />
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.eventTitle} numberOfLines={1}>
                          {ev.title}
                        </Text>
                        <Text style={styles.eventSub} numberOfLines={1}>
                          {ev.subtitle}
                        </Text>
                      </View>
                      <View style={styles.eventDateCol}>
                        <Text style={styles.evMonth}>{monLabel}</Text>
                        <Text style={styles.evDay}>{dayNum}</Text>
                        <Text style={styles.evWeek}>{weekLabel}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            <View style={styles.cheerPill}>
              <Lightbulb size={15} color={COLORS.royalBlue} />
              <Text style={styles.cheerText}>Keep going! You're doing great! ♡</Text>
            </View>
          </View>
        </ScrollView>
      )}

      <StudentMenuModal
        visible={menuOpen}
        student={student}
        onClose={() => setMenuOpen(false)}
        onSignOut={() => void signOut()}
      />
    </SoftBlueBackground>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: 4,
    paddingBottom: 20,
    gap: 12,
  },
  monthSwitcher: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    backgroundColor: COLORS.white,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E5EDFC',
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  monthLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  weekRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    marginTop: 4,
  },
  weekText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 14,
  },
  dayCell: {
    width: '14.285%',
    alignItems: 'center',
    paddingVertical: 5,
    gap: 3,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleSelected: {
    backgroundColor: COLORS.royalBlue,
  },
  dayNum: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.navyDark,
  },
  dayMuted: {
    color: '#CBD5E1',
  },
  dayNumSelected: {
    color: COLORS.white,
    fontWeight: '800',
  },
  eventDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  dotPlaceholder: {
    width: 5,
    height: 5,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  legendItems: {
    flexDirection: 'row',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.muted,
  },
  allEventsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E9FA',
  },
  allEventsText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.navyDark,
  },
  eventsPanel: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
    gap: 12,
    marginTop: 4,
  },
  handleBar: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  panelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  panelTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  viewAllLink: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.royalBlue,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E8EFFD',
    borderLeftWidth: 4,
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  eventIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  eventSub: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  eventDateCol: {
    alignItems: 'center',
    minWidth: 38,
  },
  evMonth: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.muted,
  },
  evDay: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
    lineHeight: 20,
  },
  evWeek: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.muted,
  },
  cheerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#EDF3FF',
    borderRadius: 14,
    paddingVertical: 10,
    marginTop: 4,
  },
  cheerText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.royalBlue,
  },
});
