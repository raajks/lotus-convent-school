import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Award, Plus, Trash2, X } from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  HeaderBellButton,
  LoadingView,
  PrimaryButton,
} from '@/components/AppUI';
import { OptionPicker } from '@/components/OptionPicker';
import { ServiceLockedScreen } from '@/components/ServiceLockedScreen';
import {
  BEHAVIOUR_TERMS,
  CLASS_LIST,
  COLORS,
  CONDUCT_GRADES,
  CONDUCT_OPTIONS,
  EXAM_TYPES,
  HOMEWORK_REG_OPTIONS,
  PEER_OPTIONS,
  PUNCTUALITY_OPTIONS,
  SECTIONS,
  UNIFORM_OPTIONS,
  calculateGradeClient,
  getDefaultSubjectsForClass,
  getTodayISO,
} from '@/constants/school';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { useSystemControl } from '@/context/SystemControlContext';
import { showApiError, teacherApi } from '@/services/api';
import type {
  BehaviourReportItem,
  ExamResultItem,
  HomeworkItem,
  StudentProfile,
  SubjectMark,
} from '@/types';

type Mode = 'homework' | 'marks' | 'behaviour';

export default function TeacherAcademicsScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(teacher)' });
  const { getModuleBlock, refreshControl } = useSystemControl();

  const [mode, setMode] = useState<Mode>('homework');
  const [className, setClassName] = useState<string>('Class 8');
  const [section, setSection] = useState<string>('A');
  const [examType, setExamType] = useState<string>('Half-Yearly');
  const [term, setTerm] = useState<string>('Term 2 (Oct–Mar)');

  const [homeworkList, setHomeworkList] = useState<HomeworkItem[]>([]);
  const [markRows, setMarkRows] = useState<
    { student: StudentProfile; result: ExamResultItem | null }[]
  >([]);
  const [behaviourRows, setBehaviourRows] = useState<
    { student: StudentProfile; report: BehaviourReportItem | null }[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Post Homework modal
  const [showHwModal, setShowHwModal] = useState(false);
  const [hwSubject, setHwSubject] = useState('Mathematics');
  const [hwTitle, setHwTitle] = useState('');
  const [hwDesc, setHwDesc] = useState('');
  const [hwDueDate, setHwDueDate] = useState(getTodayISO());
  const [savingHw, setSavingHw] = useState(false);

  // Edit Marks modal
  const [activeMarksStudent, setActiveMarksStudent] = useState<StudentProfile | null>(null);
  const [subjects, setSubjects] = useState<SubjectMark[]>([]);
  const [marksRemarks, setMarksRemarks] = useState('');
  const [savingMarks, setSavingMarks] = useState(false);

  // Edit Behaviour modal
  const [activeBehStudent, setActiveBehStudent] = useState<StudentProfile | null>(null);
  const [punctuality, setPunctuality] = useState<string>('Excellent');
  const [conduct, setConduct] = useState<string>('Excellent');
  const [uniform, setUniform] = useState<string>('Neat & Proper');
  const [hwReg, setHwReg] = useState<string>('Always Regular');
  const [peer, setPeer] = useState<string>('Helpful & Polite');
  const [conductGrade, setConductGrade] = useState<string>('A+ (Exemplary)');
  const [coCurricular, setCoCurricular] = useState('');
  const [strengths, setStrengths] = useState('');
  const [improvements, setImprovements] = useState('');
  const [behRemarks, setBehRemarks] = useState('');
  const [savingBeh, setSavingBeh] = useState(false);

  const loadCurrentTab = useCallback(async () => {
    try {
      setError('');
      if (mode === 'homework') {
        const res = await teacherApi.getHomework({ className, section });
        setHomeworkList(res.homework);
      } else if (mode === 'marks') {
        const res = await teacherApi.getResults(className, section, examType);
        setMarkRows(res.rows);
      } else {
        const res = await teacherApi.getBehaviour(className, section, term);
        setBehaviourRows(res.rows);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load academic records');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [className, examType, mode, section, term]);

  useEffect(() => {
    setLoading(true);
    void loadCurrentTab();
  }, [loadCurrentTab]);

  const activeModuleBlock =
    mode === 'homework'
      ? getModuleBlock('homework')
      : mode === 'marks'
      ? getModuleBlock('results')
      : getModuleBlock('behaviour');

  if (activeModuleBlock) {
    return <ServiceLockedScreen block={activeModuleBlock} onRetry={refreshControl} />;
  }

  const handlePostHomework = async () => {
    if (!hwSubject.trim() || !hwTitle.trim() || !hwDesc.trim() || !hwDueDate.trim()) {
      Alert.alert('Validation', 'Please fill subject, title, description, and due date.');
      return;
    }

    setSavingHw(true);
    try {
      await teacherApi.postHomework({
        className,
        section,
        subject: hwSubject.trim(),
        title: hwTitle.trim(),
        description: hwDesc.trim(),
        dueDate: hwDueDate.trim(),
      });
      setShowHwModal(false);
      setHwTitle('');
      setHwDesc('');
      void loadCurrentTab();
    } catch (err) {
      showApiError(err, 'Post Homework Failed');
    } finally {
      setSavingHw(false);
    }
  };

  const confirmDeleteHw = (item: HomeworkItem) => {
    Alert.alert('Remove Homework', `Delete "${item.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await teacherApi.deleteHomework(item._id);
            void loadCurrentTab();
          } catch (err) {
            showApiError(err, 'Delete Failed');
          }
        },
      },
    ]);
  };

  const openMarksEditor = (row: { student: StudentProfile; result: ExamResultItem | null }) => {
    setActiveMarksStudent(row.student);
    if (row.result && row.result.subjects.length > 0) {
      setSubjects(row.result.subjects.map((s) => ({ ...s })));
      setMarksRemarks(row.result.remarks || '');
    } else {
      setSubjects(
        getDefaultSubjectsForClass(className).map((name) => ({
          subject: name,
          maxMarks: 100,
          obtainedMarks: 80,
        }))
      );
      setMarksRemarks('Good progress. Keep practicing.');
    }
  };

  const handleSaveMarks = async () => {
    if (!activeMarksStudent) return;
    setSavingMarks(true);
    try {
      await teacherApi.saveResult({
        studentId: activeMarksStudent._id,
        className,
        section,
        examType,
        subjects,
        remarks: marksRemarks.trim(),
      });
      setActiveMarksStudent(null);
      void loadCurrentTab();
    } catch (err) {
      showApiError(err, 'Save Marks Failed');
    } finally {
      setSavingMarks(false);
    }
  };

  const openBehaviourEditor = (row: {
    student: StudentProfile;
    report: BehaviourReportItem | null;
  }) => {
    setActiveBehStudent(row.student);
    const r = row.report;
    setPunctuality(r?.punctuality || 'Excellent');
    setConduct(r?.classroomConduct || 'Excellent');
    setUniform(r?.uniformAndNeatness || 'Neat & Proper');
    setHwReg(r?.homeworkRegularity || 'Always Regular');
    setPeer(r?.peerInteraction || 'Helpful & Polite');
    setConductGrade(r?.overallConductGrade || 'A+ (Exemplary)');
    setCoCurricular(
      r?.coCurricular || 'Active participant in morning assembly and school activities.'
    );
    setStrengths(r?.strengths || 'Disciplined, attentive in class, and polite with peers.');
    setImprovements(
      r?.improvementAreas || 'Continue participating actively in classroom discussions.'
    );
    setBehRemarks(r?.teacherRemarks || 'Pleasure to teach; sets a positive example in class.');
  };

  const handleSaveBehaviour = async () => {
    if (!activeBehStudent) return;
    setSavingBeh(true);
    try {
      await teacherApi.saveBehaviour({
        studentId: activeBehStudent._id,
        className,
        section,
        term,
        punctuality,
        classroomConduct: conduct,
        uniformAndNeatness: uniform,
        homeworkRegularity: hwReg,
        peerInteraction: peer,
        coCurricular,
        overallConductGrade: conductGrade,
        strengths,
        improvementAreas: improvements,
        teacherRemarks: behRemarks,
      });
      setActiveBehStudent(null);
      void loadCurrentTab();
    } catch (err) {
      showApiError(err, 'Save Behaviour Report Failed');
    } finally {
      setSavingBeh(false);
    }
  };

  const totalObtainedPreview = subjects.reduce((s, x) => s + (Number(x.obtainedMarks) || 0), 0);
  const totalMaxPreview = Math.max(
    1,
    subjects.reduce((s, x) => s + Math.max(1, Number(x.maxMarks) || 100), 0)
  );
  const pctPreview = Number(((totalObtainedPreview / totalMaxPreview) * 100).toFixed(1));

  return (
    <View style={styles.root}>
      <AppHeader
        title="Homework, Marks & Conduct"
        subtitle={`${className} - Sec ${section}`}
        rightElement={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {mode === 'homework' ? (
              <Pressable onPress={() => setShowHwModal(true)} style={styles.addBtn}>
                <Plus size={15} color={COLORS.navyDark} />
                <Text style={styles.addBtnText}>Post HW</Text>
              </Pressable>
            ) : null}
            <HeaderBellButton />
          </View>
        }
      />

      <View style={styles.topControls}>
        <View style={styles.segmentWrap}>
          {(
            [
              { key: 'homework', label: 'Homework' },
              { key: 'marks', label: 'Exam Marks' },
              { key: 'behaviour', label: 'Behaviour' },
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

        <View style={styles.filterRow}>
          <OptionPicker value={className} options={CLASS_LIST} onSelect={setClassName} />
          <View style={{ width: 82 }}>
            <OptionPicker value={section} options={SECTIONS} onSelect={setSection} />
          </View>
          {mode === 'marks' ? (
            <OptionPicker value={examType} options={EXAM_TYPES} onSelect={setExamType} />
          ) : null}
          {mode === 'behaviour' ? (
            <OptionPicker value={term} options={BEHAVIOUR_TERMS} onSelect={setTerm} />
          ) : null}
        </View>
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
                void loadCurrentTab();
              }}
              colors={[COLORS.navy]}
            />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void loadCurrentTab()} /> : null}

          {mode === 'homework' ? (
            homeworkList.length === 0 ? (
              <EmptyState
                title={`No homework posted for ${className}-${section}`}
                subtitle="Tap 'Post HW' above to assign daily homework."
              />
            ) : (
              homeworkList.map((hw) => (
                <Card key={hw._id} style={{ gap: 8 }}>
                  <View style={styles.rowBetween}>
                    <Badge label={hw.subject} tone="navy" />
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Text style={styles.dueText}>Due: {hw.dueDate}</Text>
                      <Pressable onPress={() => confirmDeleteHw(hw)} hitSlop={10}>
                        <Trash2 size={16} color={COLORS.danger} />
                      </Pressable>
                    </View>
                  </View>
                  <Text style={styles.itemTitle}>{hw.title}</Text>
                  <Text style={styles.itemDesc}>{hw.description}</Text>
                  {hw.teacherName ? (
                    <Text style={styles.metaSmall}>By {hw.teacherName}</Text>
                  ) : null}
                </Card>
              ))
            )
          ) : mode === 'marks' ? (
            markRows.length === 0 ? (
              <EmptyState title="No active students" subtitle="Choose another class or section." />
            ) : (
              markRows.map((row) => (
                <Card key={row.student._id} style={styles.rowCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>
                      #{row.student.rollNo} {row.student.name}
                    </Text>
                    <Text style={styles.metaSmall}>{row.student.admissionNo}</Text>
                    {row.result ? (
                      <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                        <Badge
                          label={`${row.result.totalObtained}/${row.result.totalMax} (${row.result.percentage}%)`}
                          tone="success"
                        />
                        <Badge label={`Grade ${row.result.grade}`} tone="gold" />
                      </View>
                    ) : (
                      <Text style={[styles.metaSmall, { marginTop: 4, color: COLORS.warning }]}>
                        Marks not entered for {examType}
                      </Text>
                    )}
                  </View>
                  <Pressable onPress={() => openMarksEditor(row)} style={styles.editChip}>
                    <Text style={styles.editChipText}>{row.result ? 'Edit Marks' : 'Enter'}</Text>
                  </Pressable>
                </Card>
              ))
            )
          ) : behaviourRows.length === 0 ? (
            <EmptyState title="No active students" subtitle="Choose another class or section." />
          ) : (
            behaviourRows.map((row) => (
              <Card key={row.student._id} style={styles.rowCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>
                    #{row.student.rollNo} {row.student.name}
                  </Text>
                  <Text style={styles.metaSmall}>{row.student.admissionNo}</Text>
                  {row.report ? (
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                      <Badge label={row.report.overallConductGrade} tone="success" />
                      <Badge label={`Punctuality: ${row.report.punctuality}`} tone="navy" />
                    </View>
                  ) : (
                    <Text style={[styles.metaSmall, { marginTop: 4, color: COLORS.warning }]}>
                      Conduct review pending for {term}
                    </Text>
                  )}
                </View>
                <Pressable onPress={() => openBehaviourEditor(row)} style={styles.editChip}>
                  <Award size={13} color={COLORS.white} />
                  <Text style={styles.editChipText}>{row.report ? 'Edit' : 'Evaluate'}</Text>
                </Pressable>
              </Card>
            ))
          )}
        </ScrollView>
      )}

      {/* Post Homework Modal */}
      <Modal
        visible={showHwModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowHwModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Post Homework ({className}-{section})
              </Text>
              <Pressable onPress={() => setShowHwModal(false)} hitSlop={10}>
                <X size={20} color={COLORS.muted} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.label}>Subject *</Text>
              <TextInput
                style={styles.input}
                value={hwSubject}
                onChangeText={setHwSubject}
                placeholder="e.g. Mathematics"
              />

              <Text style={[styles.label, { marginTop: 10 }]}>Homework Title *</Text>
              <TextInput
                style={styles.input}
                value={hwTitle}
                onChangeText={setHwTitle}
                placeholder="e.g. Chapter 6 Worksheet"
              />

              <Text style={[styles.label, { marginTop: 10 }]}>Instructions / Description *</Text>
              <TextInput
                style={[styles.input, { minHeight: 88, textAlignVertical: 'top', paddingTop: 10 }]}
                value={hwDesc}
                onChangeText={setHwDesc}
                placeholder="Questions or page numbers..."
                multiline
              />

              <Text style={[styles.label, { marginTop: 10 }]}>Due Date (YYYY-MM-DD) *</Text>
              <TextInput
                style={styles.input}
                value={hwDueDate}
                onChangeText={setHwDueDate}
                placeholder="2026-12-18"
              />

              <PrimaryButton
                title="Publish Homework"
                onPress={() => void handlePostHomework()}
                loading={savingHw}
                style={{ marginTop: 14 }}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Marks Modal */}
      <Modal
        visible={Boolean(activeMarksStudent)}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveMarksStudent(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{activeMarksStudent?.name}</Text>
                <Text style={styles.metaSmall}>
                  {className}-{section} • {examType}
                </Text>
              </View>
              <Pressable onPress={() => setActiveMarksStudent(null)} hitSlop={10}>
                <X size={20} color={COLORS.muted} />
              </Pressable>
            </View>

            <View style={styles.previewBanner}>
              <Text style={styles.previewText}>
                Total: {totalObtainedPreview}/{totalMaxPreview} ({pctPreview}%) • Grade{' '}
                {calculateGradeClient(pctPreview)}
              </Text>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled">
              {subjects.map((sub, idx) => (
                <View key={`${sub.subject}-${idx}`} style={styles.subjectRow}>
                  <Text style={styles.subjectName}>{sub.subject}</Text>
                  <TextInput
                    style={styles.markBox}
                    value={String(sub.obtainedMarks)}
                    keyboardType="numeric"
                    onChangeText={(txt) => {
                      const val = Number(txt.replace(/[^0-9]/g, '')) || 0;
                      setSubjects((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, obtainedMarks: val } : item
                        )
                      );
                    }}
                  />
                  <Text style={styles.maxSep}>/</Text>
                  <TextInput
                    style={styles.markBox}
                    value={String(sub.maxMarks)}
                    keyboardType="numeric"
                    onChangeText={(txt) => {
                      const val = Math.max(1, Number(txt.replace(/[^0-9]/g, '')) || 100);
                      setSubjects((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, maxMarks: val } : item))
                      );
                    }}
                  />
                </View>
              ))}

              <Text style={[styles.label, { marginTop: 12 }]}>Teacher Remarks</Text>
              <TextInput
                style={styles.input}
                value={marksRemarks}
                onChangeText={setMarksRemarks}
                placeholder="Performance feedback..."
              />

              <PrimaryButton
                title="Save Marks & Calculate Grade"
                onPress={() => void handleSaveMarks()}
                loading={savingMarks}
                style={{ marginTop: 14 }}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Behaviour Modal */}
      <Modal
        visible={Boolean(activeBehStudent)}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveBehStudent(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Conduct: {activeBehStudent?.name}</Text>
                <Text style={styles.metaSmall}>{term}</Text>
              </View>
              <Pressable onPress={() => setActiveBehStudent(null)} hitSlop={10}>
                <X size={20} color={COLORS.muted} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={{ gap: 10 }}>
                <OptionPicker
                  label="Overall Conduct Grade"
                  value={conductGrade}
                  options={CONDUCT_GRADES}
                  onSelect={setConductGrade}
                />
                <OptionPicker
                  label="Punctuality"
                  value={punctuality}
                  options={PUNCTUALITY_OPTIONS}
                  onSelect={setPunctuality}
                />
                <OptionPicker
                  label="Classroom Conduct"
                  value={conduct}
                  options={CONDUCT_OPTIONS}
                  onSelect={setConduct}
                />
                <OptionPicker
                  label="Uniform & Neatness"
                  value={uniform}
                  options={UNIFORM_OPTIONS}
                  onSelect={setUniform}
                />
                <OptionPicker
                  label="Homework Regularity"
                  value={hwReg}
                  options={HOMEWORK_REG_OPTIONS}
                  onSelect={setHwReg}
                />
                <OptionPicker
                  label="Peer Interaction"
                  value={peer}
                  options={PEER_OPTIONS}
                  onSelect={setPeer}
                />
              </View>

              <Text style={[styles.label, { marginTop: 10 }]}>Strengths</Text>
              <TextInput
                style={styles.input}
                value={strengths}
                onChangeText={setStrengths}
              />

              <Text style={[styles.label, { marginTop: 10 }]}>Areas to Improve</Text>
              <TextInput
                style={styles.input}
                value={improvements}
                onChangeText={setImprovements}
              />

              <Text style={[styles.label, { marginTop: 10 }]}>Co-curricular Participation</Text>
              <TextInput
                style={styles.input}
                value={coCurricular}
                onChangeText={setCoCurricular}
              />

              <Text style={[styles.label, { marginTop: 10 }]}>Teacher Remarks</Text>
              <TextInput
                style={styles.input}
                value={behRemarks}
                onChangeText={setBehRemarks}
              />

              <PrimaryButton
                title="Save Behaviour Report"
                onPress={() => void handleSaveBehaviour()}
                loading={savingBeh}
                style={{ marginTop: 14, marginBottom: 12 }}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  addBtn: {
    backgroundColor: COLORS.goldBright,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  topControls: {
    backgroundColor: COLORS.white,
    padding: 12,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  segmentWrap: {
    flexDirection: 'row',
    gap: 6,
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
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  segTextActive: {
    color: COLORS.white,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  scrollContent: {
    padding: 14,
    gap: 10,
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
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
  },
  editChip: {
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  editChipText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 42,
    fontSize: 13,
    color: COLORS.text,
  },
  previewBanner: {
    backgroundColor: COLORS.blueSoft,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
    alignItems: 'center',
  },
  previewText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.navy,
  },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  subjectName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  markBox: {
    width: 60,
    height: 38,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navyDark,
  },
  maxSep: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.muted,
  },
});
