import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Award, Share2 } from 'lucide-react-native';
import {
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
} from '@/components/AppUI';
import { SoftBlueBackground, StudentTopBar } from '@/components/StudentThemeUI';
import { ServiceLockedScreen } from '@/components/ServiceLockedScreen';
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import { useSystemControl } from '@/context/SystemControlContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { studentApi } from '@/services/api';
import type {
  BehaviourReportItem,
  ExamResultItem,
  HomeworkItem,
  StudentProfile,
} from '@/types';

type TabMode = 'homework' | 'results' | 'behaviour';

export default function StudentAcademicsScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(student)' });
  const { getModuleBlock, refreshControl } = useSystemControl();

  const params = useLocalSearchParams<{ tab?: string }>();
  const [mode, setMode] = useState<TabMode>('homework');
  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [homework, setHomework] = useState<HomeworkItem[]>([]);
  const [results, setResults] = useState<ExamResultItem[]>([]);
  const [behaviourReports, setBehaviourReports] = useState<BehaviourReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (params.tab === 'results' || params.tab === 'behaviour' || params.tab === 'homework') {
      setMode(params.tab);
    }
  }, [params.tab]);

  const loadAll = useCallback(async () => {
    try {
      setError('');
      const [hwSettled, resSettled, behSettled] = await Promise.allSettled([
        studentApi.getHomework(),
        studentApi.getResults(),
        studentApi.getBehaviour(),
      ]);
      if (hwSettled.status === 'fulfilled') setHomework(hwSettled.value.homework);
      if (resSettled.status === 'fulfilled') {
        setStudent(resSettled.value.student);
        setResults(resSettled.value.results);
      }
      if (behSettled.status === 'fulfilled') {
        if (behSettled.value.student) {
          setStudent((prev) => prev || behSettled.value.student);
        }
        setBehaviourReports(behSettled.value.reports);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load academic records');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const activeModuleBlock =
    mode === 'homework'
      ? getModuleBlock('homework')
      : mode === 'results'
      ? getModuleBlock('results')
      : getModuleBlock('behaviour');

  if (activeModuleBlock) {
    return <ServiceLockedScreen block={activeModuleBlock} onRetry={refreshControl} />;
  }

  const shareResult = async (res: ExamResultItem) => {
    const lines = res.subjects
      .map((s) => `• ${s.subject}: ${s.obtainedMarks}/${s.maxMarks}`)
      .join('\n');
    await Share.share({
      title: `${res.examType} Report Card`,
      message: [
        `${SCHOOL_INFO.name} — Progress Report Card`,
        `Student: ${student?.name || ''} (${student?.admissionNo || ''})`,
        `Class: ${res.className}-${res.section} • Exam: ${res.examType}`,
        `--------------------------------`,
        lines,
        `--------------------------------`,
        `Total: ${res.totalObtained}/${res.totalMax} | Percentage: ${res.percentage}% | Grade: ${res.grade}`,
        res.remarks ? `Remarks: ${res.remarks}` : null,
      ]
        .filter(Boolean)
        .join('\n'),
    });
  };

  const shareBehaviour = async (rep: BehaviourReportItem) => {
    await Share.share({
      title: `Behaviour Report (${rep.term})`,
      message: [
        `${SCHOOL_INFO.name} — Behaviour & Conduct Report`,
        `Student: ${student?.name || ''} (${rep.className}-${rep.section})`,
        `Term: ${rep.term} • Overall Grade: ${rep.overallConductGrade}`,
        `--------------------------------`,
        `Punctuality: ${rep.punctuality}`,
        `Classroom Conduct: ${rep.classroomConduct}`,
        `Uniform & Neatness: ${rep.uniformAndNeatness}`,
        `Homework Regularity: ${rep.homeworkRegularity}`,
        `Peer Interaction: ${rep.peerInteraction}`,
        rep.strengths ? `Strengths: ${rep.strengths}` : null,
        rep.teacherRemarks ? `Teacher Remarks: ${rep.teacherRemarks}` : null,
      ]
        .filter(Boolean)
        .join('\n'),
    });
  };

  return (
    <SoftBlueBackground>
      <StudentTopBar
        title={mode === 'homework' ? 'Homework' : mode === 'results' ? 'Result & Report Card' : 'Behaviour Report'}
        leftMode="back"
        rightMode="bell"
      />

      <View style={styles.segmentWrap}>
        {(
          [
            { key: 'homework', label: `Homework (${homework.length})` },
            { key: 'results', label: `Report Card (${results.length})` },
            { key: 'behaviour', label: `Behaviour (${behaviourReports.length})` },
          ] as const
        ).map((item) => (
          <Pressable
            key={item.key}
            onPress={() => setMode(item.key)}
            style={[styles.segBtn, mode === item.key && styles.segBtnActive]}
          >
            <Text style={[styles.segText, mode === item.key && styles.segTextActive]}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <LoadingView />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadAll();
              }}
              colors={[COLORS.navy]}
            />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void loadAll()} /> : null}

          {mode === 'homework' ? (
            homework.length === 0 ? (
              <EmptyState
                title="No homework assigned"
                subtitle="Daily subject homework will show up here."
              />
            ) : (
              homework.map((hw) => (
                <Card key={hw._id} style={{ gap: 8 }}>
                  <View style={styles.rowBetween}>
                    <Badge label={hw.subject} tone="navy" />
                    <Text style={styles.dueText}>Due: {hw.dueDate}</Text>
                  </View>
                  <Text style={styles.itemTitle}>{hw.title}</Text>
                  <Text style={styles.itemDesc}>{hw.description}</Text>
                  {hw.teacherName ? (
                    <Text style={styles.metaSmall}>Assigned by {hw.teacherName}</Text>
                  ) : null}
                </Card>
              ))
            )
          ) : mode === 'results' ? (
            results.length === 0 ? (
              <EmptyState
                title="No exam results published yet"
                subtitle="Unit Test, Half-Yearly & Annual Report Cards appear here."
              />
            ) : (
              results.map((res) => (
                <Card key={res._id} style={{ gap: 10 }}>
                  <View style={styles.rowBetween}>
                    <View>
                      <Text style={styles.itemTitle}>{res.examType}</Text>
                      <Text style={styles.metaSmall}>
                        Session {res.academicYear || SCHOOL_INFO.academicYear}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                      <Badge label={`${res.percentage}% • ${res.grade}`} tone="success" />
                      <Pressable onPress={() => void shareResult(res)} hitSlop={10}>
                        <Share2 size={18} color={COLORS.navy} />
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.table}>
                    <View style={styles.thRow}>
                      <Text style={styles.th}>Subject</Text>
                      <Text style={styles.th}>Marks</Text>
                    </View>
                    {res.subjects.map((s, idx) => (
                      <View key={`${s.subject}-${idx}`} style={styles.tdRow}>
                        <Text style={styles.td}>{s.subject}</Text>
                        <Text style={styles.tdVal}>
                          {s.obtainedMarks} / {s.maxMarks}
                        </Text>
                      </View>
                    ))}
                    <View style={styles.totalRow}>
                      <Text style={styles.totalLbl}>Total Marks</Text>
                      <Text style={styles.totalVal}>
                        {res.totalObtained} / {res.totalMax}
                      </Text>
                    </View>
                  </View>

                  {res.remarks ? (
                    <Text style={styles.remarkText}>Teacher Remark: {res.remarks}</Text>
                  ) : null}
                </Card>
              ))
            )
          ) : behaviourReports.length === 0 ? (
            <EmptyState
              title="No behaviour reports available"
              subtitle="Term-wise conduct and discipline evaluations appear here."
            />
          ) : (
            behaviourReports.map((rep) => (
              <Card key={rep._id} style={{ gap: 10 }}>
                <View style={styles.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Award size={18} color={COLORS.gold} />
                    <Text style={styles.itemTitle}>{rep.term}</Text>
                  </View>
                  <Pressable onPress={() => void shareBehaviour(rep)} hitSlop={10}>
                    <Share2 size={18} color={COLORS.navy} />
                  </Pressable>
                </View>

                <Badge label={`Conduct Grade: ${rep.overallConductGrade}`} tone="success" />

                <View style={styles.table}>
                  <TraitRow label="Punctuality" value={rep.punctuality} />
                  <TraitRow label="Classroom Conduct" value={rep.classroomConduct} />
                  <TraitRow label="Uniform & Neatness" value={rep.uniformAndNeatness} />
                  <TraitRow label="Homework Regularity" value={rep.homeworkRegularity} />
                  <TraitRow label="Peer Interaction" value={rep.peerInteraction} />
                </View>

                {rep.coCurricular ? (
                  <Text style={styles.itemDesc}>
                    <Text style={{ fontWeight: '700' }}>Co-Curricular: </Text>
                    {rep.coCurricular}
                  </Text>
                ) : null}
                {rep.strengths ? (
                  <Text style={styles.itemDesc}>
                    <Text style={{ fontWeight: '700' }}>Strengths: </Text>
                    {rep.strengths}
                  </Text>
                ) : null}
                {rep.improvementAreas ? (
                  <Text style={styles.itemDesc}>
                    <Text style={{ fontWeight: '700' }}>Focus Area: </Text>
                    {rep.improvementAreas}
                  </Text>
                ) : null}
                {rep.teacherRemarks ? (
                  <Text style={styles.remarkText}>Class Teacher: {rep.teacherRemarks}</Text>
                ) : null}
              </Card>
            ))
          )}
        </ScrollView>
      )}
    </SoftBlueBackground>
  );
}

function TraitRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tdRow}>
      <Text style={styles.td}>{label}</Text>
      <Text style={styles.tdVal}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    padding: 10,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  segBtnActive: {
    backgroundColor: COLORS.navy,
  },
  segText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  segTextActive: {
    color: COLORS.white,
  },
  scrollContent: {
    padding: 14,
    gap: 12,
    paddingBottom: 28,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  dueText: {
    fontSize: 11,
    color: COLORS.warning,
    fontWeight: '700',
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  itemDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  metaSmall: {
    fontSize: 11,
    color: COLORS.muted,
  },
  table: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  thRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  th: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navyDark,
  },
  tdRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 8,
  },
  td: {
    fontSize: 12,
    color: COLORS.text,
  },
  tdVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navyDark,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.blueSoft,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  totalLbl: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  totalVal: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.success,
  },
  remarkText: {
    fontSize: 12,
    color: COLORS.navy,
    backgroundColor: COLORS.blueSoft,
    padding: 9,
    borderRadius: 8,
    fontWeight: '600',
  },
});
