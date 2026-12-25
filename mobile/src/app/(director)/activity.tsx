import React, { useCallback, useEffect, useState } from 'react';
import {
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PhoneCall } from 'lucide-react-native';
import { AppHeader, Badge, Card, EmptyState, ErrorBanner, HeaderBellButton, LoadingView } from '@/components/AppUI';
import { COLORS, SCHOOL_INFO, formatINR, getTodayISO } from '@/constants/school';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { directorApi, notificationApi } from '@/services/api';
import type { DirectorOverviewResponse, FeePaymentItem, HomeworkItem, NoticeItem } from '@/types';

type TabMode = 'attendance' | 'homework' | 'academics' | 'fees' | 'notices';

export default function DirectorActivityMonitorScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(director)' });

  const [mode, setMode] = useState<TabMode>('attendance');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [attClasses, setAttClasses] = useState<DirectorOverviewResponse['attendanceStatusByClass']>([]);
  const [absents, setAbsents] = useState<DirectorOverviewResponse['absentAlerts']>([]);
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [results, setResults] = useState<DirectorOverviewResponse['recentResults']>([]);
  const [behaviour, setBehaviour] = useState<DirectorOverviewResponse['recentBehaviour']>([]);
  const [feeTotals, setFeeTotals] = useState({ totalCollected: 0, totalPendingDues: 0 });
  const [payments, setPayments] = useState<FeePaymentItem[]>([]);
  const [notices, setNotices] = useState<NoticeItem[]>([]);

  const loadData = useCallback(async () => {
    try {
      setError('');
      if (mode === 'attendance') {
        const res = await directorApi.getAttendance(getTodayISO());
        setAttClasses(res.attendanceStatusByClass);
        setAbsents(res.absentAlerts);
      } else if (mode === 'homework') {
        const res = await directorApi.getHomework();
        setHomework(res.homework);
      } else if (mode === 'academics') {
        const res = await directorApi.getAcademics();
        setResults(res.results);
        setBehaviour(res.behaviour);
      } else if (mode === 'fees') {
        const res = await directorApi.getFees();
        setFeeTotals({ totalCollected: res.totalCollected, totalPendingDues: res.totalPendingDues });
        setPayments(res.recentPayments);
      } else {
        const res = await notificationApi.getFeed();
        setNotices(res.notices || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load activity feed');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [mode]);

  useEffect(() => {
    setLoading(true);
    void loadData();
  }, [loadData]);

  return (
    <View style={styles.root}>
      <AppHeader
        title="School Activity Monitor"
        subtitle={`${SCHOOL_INFO.name} • Read-Only Audit`}
        rightElement={<HeaderBellButton />}
      />

      <View style={styles.tabBar}>
        {(
          [
            { key: 'attendance', label: 'Attend.' },
            { key: 'homework', label: 'HW' },
            { key: 'academics', label: 'Results' },
            { key: 'fees', label: 'Fees' },
            { key: 'notices', label: 'Notices' },
          ] as const
        ).map((t) => (
          <Pressable
            key={t.key}
            onPress={() => setMode(t.key)}
            style={[styles.tabPill, mode === t.key && styles.tabPillActive]}
          >
            <Text style={[styles.tabTxt, mode === t.key && styles.tabTxtActive]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <LoadingView message="Fetching live records..." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadData();
              }}
              colors={[COLORS.navy]}
            />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void loadData()} /> : null}

          {mode === 'attendance' ? (
            <>
              <Card style={{ gap: 8 }}>
                <Text style={styles.sectionTitle}>Class Attendance ({getTodayISO()})</Text>
                {attClasses.length === 0 ? (
                  <EmptyState title="No classes active" subtitle="Class enrollment appears here." />
                ) : (
                  attClasses.map((cls) => (
                    <View key={`${cls.className}-${cls.section}`} style={styles.itemRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>
                          {cls.className} - Sec {cls.section}
                        </Text>
                        <Text style={styles.itemMeta}>
                          {cls.marked
                            ? `Present: ${cls.present} • Absent: ${cls.absent} (Marked by ${cls.markedByName})`
                            : `${cls.enrolled} students • Not marked yet`}
                        </Text>
                      </View>
                      <Badge
                        label={cls.marked ? 'Marked' : 'Pending'}
                        tone={cls.marked ? 'success' : 'warning'}
                      />
                    </View>
                  ))
                )}
              </Card>

              <Card style={{ gap: 8 }}>
                <Text style={styles.sectionTitle}>Absent Student Alerts ({absents.length})</Text>
                {absents.length === 0 ? (
                  <EmptyState title="Zero absentees marked today" subtitle="All marked students are Present." />
                ) : (
                  absents.map((a) => (
                    <View key={a.studentId} style={styles.itemRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>
                          {a.name} ({a.className}-{a.section})
                        </Text>
                        <Text style={styles.itemMeta}>
                          {a.admissionNo} • Father: {a.fatherName}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => void Linking.openURL(`tel:${a.contactNo.replace(/\s+/g, '')}`)}
                        style={styles.callChip}
                      >
                        <PhoneCall size={13} color={COLORS.navy} />
                        <Text style={styles.callTxt}>Call</Text>
                      </Pressable>
                    </View>
                  ))
                )}
              </Card>
            </>
          ) : null}

          {mode === 'homework' ? (
            homework.length === 0 ? (
              <EmptyState title="No homework posted" subtitle="Teacher homework posts sync here." />
            ) : (
              homework.map((hw) => (
                <Card key={hw._id} style={{ gap: 6 }}>
                  <View style={styles.rowBetween}>
                    <Badge label={`${hw.className}-${hw.section} • ${hw.subject}`} tone="navy" />
                    <Text style={styles.itemMeta}>Due: {hw.dueDate}</Text>
                  </View>
                  <Text style={styles.itemTitle}>{hw.title}</Text>
                  <Text style={styles.itemBody}>{hw.description}</Text>
                  <Text style={styles.itemMeta}>Posted by: {hw.teacherName || 'Faculty'}</Text>
                </Card>
              ))
            )
          ) : null}

          {mode === 'academics' ? (
            <>
              <Card style={{ gap: 8 }}>
                <Text style={styles.sectionTitle}>Recent Exam Marks ({results.length})</Text>
                {results.length === 0 ? (
                  <EmptyState title="No exam results yet" subtitle="Teacher mark entries appear here." />
                ) : (
                  results.map((r) => {
                    const st = typeof r.studentId === 'object' ? r.studentId : null;
                    return (
                      <View key={r._id} style={styles.itemRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemTitle}>
                            {st?.name || 'Student'} ({r.className}-{r.section})
                          </Text>
                          <Text style={styles.itemMeta}>
                            {r.examType} • {r.totalObtained}/{r.totalMax} ({r.percentage}%)
                          </Text>
                        </View>
                        <Badge label={r.grade} tone="success" />
                      </View>
                    );
                  })
                )}
              </Card>

              <Card style={{ gap: 8 }}>
                <Text style={styles.sectionTitle}>Behaviour Reports ({behaviour.length})</Text>
                {behaviour.length === 0 ? (
                  <EmptyState title="No behaviour reports yet" subtitle="Teacher conduct evaluations appear here." />
                ) : (
                  behaviour.map((b) => {
                    const st = typeof b.studentId === 'object' ? b.studentId : null;
                    return (
                      <View key={b._id} style={styles.itemRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemTitle}>
                            {st?.name || 'Student'} ({b.className}-{b.section})
                          </Text>
                          <Text style={styles.itemMeta}>
                            Punctuality: {b.punctuality} • Conduct: {b.classroomConduct}
                          </Text>
                        </View>
                        <Badge label={b.overallConductGrade} tone="gold" />
                      </View>
                    );
                  })
                )}
              </Card>
            </>
          ) : null}

          {mode === 'fees' ? (
            <>
              <Card style={{ flexDirection: 'row', gap: 12 }}>
                <View style={styles.feeMetric}>
                  <Text style={styles.itemMeta}>Total Fee Collected</Text>
                  <Text style={[styles.feeBig, { color: COLORS.success }]}>
                    {formatINR(feeTotals.totalCollected)}
                  </Text>
                </View>
                <View style={styles.feeMetric}>
                  <Text style={styles.itemMeta}>Pending Dues</Text>
                  <Text style={[styles.feeBig, { color: COLORS.danger }]}>
                    {formatINR(feeTotals.totalPendingDues)}
                  </Text>
                </View>
              </Card>

              <Card style={{ gap: 8 }}>
                <Text style={styles.sectionTitle}>Recent Fee Receipts ({payments.length})</Text>
                {payments.length === 0 ? (
                  <EmptyState title="No fee receipts found" subtitle="Payments collected appear here." />
                ) : (
                  payments.map((p) => (
                    <View key={p._id} style={styles.itemRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.itemTitle}>
                          {p.studentName} ({p.className}-{p.section})
                        </Text>
                        <Text style={styles.itemMeta}>
                          {p.receiptNo} • {p.monthsCovered} • {p.paymentMode} ({p.paidDate})
                        </Text>
                      </View>
                      <Text style={styles.feeAmt}>{formatINR(p.totalAmount)}</Text>
                    </View>
                  ))
                )}
              </Card>
            </>
          ) : null}

          {mode === 'notices' ? (
            notices.length === 0 ? (
              <EmptyState title="No notices posted" subtitle="Principal and Teacher notices appear here." />
            ) : (
              notices.map((n) => (
                <Card key={n._id} style={{ gap: 6 }}>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                      <Badge
                        label={n.senderRole === 'teacher' ? 'From Teacher' : 'From Principal'}
                        tone={n.senderRole === 'teacher' ? 'gold' : 'navy'}
                      />
                      <Badge
                        label={n.targetAudience === 'Teachers' ? 'Teachers Only' : n.targetAudience}
                        tone="neutral"
                      />
                    </View>
                  </View>
                  <Text style={styles.itemTitle}>{n.title}</Text>
                  <Text style={styles.itemBody}>{n.content}</Text>
                  <Text style={styles.itemMeta}>By {n.createdBy || 'Principal Office'}</Text>
                </Card>
              ))
            )
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    padding: 10,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    alignItems: 'center',
  },
  tabPillActive: { backgroundColor: COLORS.navy },
  tabTxt: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  tabTxtActive: { color: COLORS.white },
  scrollContent: { padding: 16, gap: 12, paddingBottom: 28 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navyDark },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  itemTitle: { fontSize: 13, fontWeight: '800', color: COLORS.navyDark },
  itemMeta: { fontSize: 11, color: COLORS.muted, marginTop: 2 },
  itemBody: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 18 },
  callChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.blueSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  callTxt: { fontSize: 11, fontWeight: '800', color: COLORS.navy },
  feeMetric: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  feeBig: { fontSize: 18, fontWeight: '800', marginTop: 3 },
  feeAmt: { fontSize: 14, fontWeight: '800', color: COLORS.success },
});
