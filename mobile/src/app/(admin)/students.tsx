import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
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
import { Eye, IndianRupee, Pencil, PhoneCall, Receipt, Search, X } from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  PrimaryButton,
} from '@/components/AppUI';
import { EditStudentModal, EditTeacherModal } from '@/components/AdminEditPersonModals';
import { AvatarCircle } from '@/components/AvatarCircle';
import { FeeReceiptModal } from '@/components/FeeReceiptModal';
import { OptionPicker } from '@/components/OptionPicker';
import { StudentProfileModal, TeacherProfileModal } from '@/components/PersonProfileModal';
import { ServiceLockedScreen } from '@/components/ServiceLockedScreen';
import {
  CLASS_LIST,
  COLORS,
  PAYMENT_MODES,
  formatINR,
  getTodayISO,
} from '@/constants/school';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { useSystemControl } from '@/context/SystemControlContext';
import { adminApi, showApiError } from '@/services/api';
import type {
  AdminLedgerRow,
  FeePaymentItem,
  PaymentMode,
  StudentProfile,
  TeacherProfile,
} from '@/types';

const CLASS_FILTERS = ['All', ...CLASS_LIST] as const;

export default function AdminStudentsFeesScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(admin)' });
  const { getModuleBlock, refreshControl } = useSystemControl();

  const [directoryTab, setDirectoryTab] = useState<'students' | 'teachers'>('students');
  const [ledger, setLedger] = useState<AdminLedgerRow[]>([]);
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState<string>('All');
  const [onlyPending, setOnlyPending] = useState(false);

  const [selectedRow, setSelectedRow] = useState<AdminLedgerRow | null>(null);
  const [profileStudent, setProfileStudent] = useState<StudentProfile | null>(null);
  const [profileTeacher, setProfileTeacher] = useState<TeacherProfile | null>(null);
  const [editingStudent, setEditingStudent] = useState<StudentProfile | null>(null);
  const [editingTeacher, setEditingTeacher] = useState<TeacherProfile | null>(null);
  const [receiptModal, setReceiptModal] = useState<FeePaymentItem | null>(null);

  // Collect Fee Form state
  const [monthsCovered, setMonthsCovered] = useState('Jan–Mar 2027');
  const [tuitionAmt, setTuitionAmt] = useState('');
  const [examOtherAmt, setExamOtherAmt] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [transactionRef, setTransactionRef] = useState('');
  const [remarks, setRemarks] = useState('');
  const [collecting, setCollecting] = useState(false);

  const loadLedger = useCallback(async () => {
    try {
      setError('');
      const [ledSettled, teachSettled] = await Promise.allSettled([
        adminApi.getFeeLedger(),
        adminApi.getTeachers(),
      ]);
      if (ledSettled.status === 'fulfilled') {
        setLedger(ledSettled.value.ledger);
      } else {
        // If Fee Management is suspended, still allow viewing Student Directory if enabled
        try {
          const stRes = await adminApi.getStudents();
          setLedger(
            stRes.students.map((st) => ({
              student: st,
              feeStructure: null,
              totalBilled: 0,
              totalPaid: 0,
              pendingDue: 0,
              payments: [],
            }))
          );
        } catch {
          setLedger([]);
        }
      }
      if (teachSettled.status === 'fulfilled') {
        setTeachers(teachSettled.value.teachers);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load directory');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadLedger();
  }, [loadLedger]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ledger.filter((row) => {
      if (classFilter !== 'All' && row.student.className !== classFilter) return false;
      if (onlyPending && row.pendingDue <= 0) return false;
      if (!q) return true;
      return (
        row.student.name.toLowerCase().includes(q) ||
        row.student.admissionNo.toLowerCase().includes(q) ||
        row.student.fatherName.toLowerCase().includes(q) ||
        row.student.villageOrSector.toLowerCase().includes(q)
      );
    });
  }, [classFilter, ledger, onlyPending, search]);

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.employeeId.toLowerCase().includes(q) ||
        t.qualification.toLowerCase().includes(q) ||
        t.subjects.some((s) => s.toLowerCase().includes(q))
    );
  }, [search, teachers]);

  const openStudentModal = (row: AdminLedgerRow) => {
    const feeBlock = getModuleBlock('fees');
    if (feeBlock) {
      Alert.alert(feeBlock.title, feeBlock.message);
      return;
    }
    setSelectedRow(row);
    setMonthsCovered('Jan–Mar 2027');
    setTuitionAmt(String(row.feeStructure?.monthlyTuitionFee || 1200));
    setExamOtherAmt('0');
    setPaymentMode('UPI');
    setTransactionRef('');
    setRemarks('');
  };

  const activeDirectoryBlock =
    directoryTab === 'students'
      ? getModuleBlock('studentsDirectory')
      : getModuleBlock('teachersDirectory');

  if (activeDirectoryBlock) {
    return <ServiceLockedScreen block={activeDirectoryBlock} onRetry={refreshControl} />;
  }

  const handleCollectFee = async () => {
    if (!selectedRow) return;
    if (!monthsCovered.trim()) {
      Alert.alert('Validation', 'Please enter months covered (e.g. Jan–Mar 2027).');
      return;
    }

    const heads: { head: string; amount: number }[] = [];
    const tAmt = Number(tuitionAmt) || 0;
    const exAmt = Number(examOtherAmt) || 0;

    if (tAmt > 0) heads.push({ head: 'Tuition Fee', amount: tAmt });
    if (exAmt > 0) heads.push({ head: 'Exam / Annual Charges', amount: exAmt });

    if (heads.length === 0) {
      Alert.alert('Validation', 'Enter at least one fee head amount greater than ₹0.');
      return;
    }

    setCollecting(true);
    try {
      const res = await adminApi.collectFee({
        studentId: selectedRow.student._id,
        monthsCovered: monthsCovered.trim(),
        feeHeads: heads,
        paymentMode,
        transactionRef: transactionRef.trim(),
        paidDate: getTodayISO(),
        remarks: remarks.trim(),
      });
      setSelectedRow(null);
      setReceiptModal(res.receipt);
      void loadLedger();
    } catch (err) {
      showApiError(err, 'Fee Collection Failed');
    } finally {
      setCollecting(false);
    }
  };

  return (
    <View style={styles.root}>
      <AppHeader
        title="Directory & Fee Desk"
        subtitle={
          directoryTab === 'students'
            ? `${filtered.length} students displayed`
            : `${filteredTeachers.length} faculty profiles`
        }
      />

      <View style={styles.filterSection}>
        <View style={styles.segmentWrap}>
          <Pressable
            onPress={() => setDirectoryTab('students')}
            style={[styles.segBtn, directoryTab === 'students' && styles.segBtnActive]}
          >
            <Text style={[styles.segText, directoryTab === 'students' && styles.segTextActive]}>
              Students & Fees ({ledger.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setDirectoryTab('teachers')}
            style={[styles.segBtn, directoryTab === 'teachers' && styles.segBtnActive]}
          >
            <Text style={[styles.segText, directoryTab === 'teachers' && styles.segTextActive]}>
              Staff Profiles ({teachers.length})
            </Text>
          </Pressable>
        </View>

        <View style={styles.searchBox}>
          <Search size={17} color={COLORS.muted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder={
              directoryTab === 'students'
                ? 'Search student, admission no., village...'
                : 'Search teacher name, Emp ID, subject...'
            }
            placeholderTextColor="#94A3B8"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <X size={16} color={COLORS.muted} />
            </Pressable>
          ) : null}
        </View>

        {directoryTab === 'students' ? (
          <View style={styles.filterRow}>
            <OptionPicker
              value={classFilter}
              options={CLASS_FILTERS}
              onSelect={setClassFilter}
              placeholder="All Classes"
            />
            <Pressable
              onPress={() => setOnlyPending((v) => !v)}
              style={[styles.duesChip, onlyPending && styles.duesChipActive]}
            >
              <Text style={[styles.duesChipText, onlyPending && styles.duesChipTextActive]}>
                {onlyPending ? 'Pending Dues ✓' : 'With Dues'}
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      {loading && ledger.length === 0 ? (
        <LoadingView message="Loading directory..." />
      ) : directoryTab === 'teachers' ? (
        <FlatList
          data={filteredTeachers}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadLedger();
              }}
              colors={[COLORS.navy]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              title="No matching teachers"
              subtitle="Adjust your search query above."
            />
          }
          renderItem={({ item }) => (
            <Card style={styles.studentCard}>
              <View style={styles.cardTop}>
                <AvatarCircle name={item.name} photo={item.profilePhoto} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.studentName}>{item.name}</Text>
                  <Text style={styles.studentSub}>
                    {item.employeeId} • {item.qualification}
                  </Text>
                </View>
                <Badge label={item.status} tone={item.status === 'Active' ? 'success' : 'warning'} />
              </View>
              <Text style={styles.metaText}>
                Class Teacher: {item.classTeacherOf || 'None'} • Subjects: {item.subjects.join(', ')}
              </Text>
              <View style={styles.cardActions}>
                <Pressable
                  onPress={() => void Linking.openURL(`tel:${item.phone.replace(/\s+/g, '')}`)}
                  style={styles.callBtn}
                >
                  <PhoneCall size={14} color={COLORS.navy} />
                  <Text style={styles.callBtnText}>{item.phone}</Text>
                </Pressable>
                <Pressable onPress={() => setProfileTeacher(item)} style={styles.callBtn}>
                  <Eye size={14} color={COLORS.navy} />
                  <Text style={styles.callBtnText}>View</Text>
                </Pressable>
                <Pressable onPress={() => setEditingTeacher(item)} style={styles.collectBtn}>
                  <Pencil size={14} color={COLORS.white} />
                  <Text style={styles.collectBtnText}>Edit</Text>
                </Pressable>
              </View>
            </Card>
          )}
        />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.student._id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadLedger();
              }}
              colors={[COLORS.navy]}
            />
          }
          ListHeaderComponent={
            error ? (
              <View style={{ marginBottom: 12 }}>
                <ErrorBanner message={error} onRetry={() => void loadLedger()} />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyState
              title="No matching students"
              subtitle="Adjust your search query or class filter."
            />
          }
          renderItem={({ item }) => (
            <Card style={styles.studentCard}>
              <View style={styles.cardTop}>
                <AvatarCircle name={item.student.name} photo={item.student.profilePhoto} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.studentName}>{item.student.name}</Text>
                  <Text style={styles.studentSub}>
                    {item.student.className} - Sec {item.student.section} • Roll #{item.student.rollNo} •{' '}
                    {item.student.admissionNo}
                  </Text>
                </View>
                <Badge
                  label={item.pendingDue > 0 ? `Due ${formatINR(item.pendingDue)}` : 'No Dues'}
                  tone={item.pendingDue > 0 ? 'warning' : 'success'}
                />
              </View>

              <Text style={styles.metaText}>
                Father: {item.student.fatherName} • {item.student.villageOrSector}
              </Text>

              <View style={styles.feeStrip}>
                <View style={styles.feeCol}>
                  <Text style={styles.feeLbl}>Billed</Text>
                  <Text style={styles.feeVal}>{formatINR(item.totalBilled)}</Text>
                </View>
                <View style={styles.feeCol}>
                  <Text style={styles.feeLbl}>Paid</Text>
                  <Text style={[styles.feeVal, { color: COLORS.success }]}>
                    {formatINR(item.totalPaid)}
                  </Text>
                </View>
                <View style={styles.feeCol}>
                  <Text style={styles.feeLbl}>Balance</Text>
                  <Text
                    style={[
                      styles.feeVal,
                      { color: item.pendingDue > 0 ? COLORS.danger : COLORS.success },
                    ]}
                  >
                    {formatINR(item.pendingDue)}
                  </Text>
                </View>
              </View>

              <View style={styles.cardActions}>
                <Pressable
                  onPress={() => setProfileStudent(item.student)}
                  style={styles.callBtn}
                >
                  <Eye size={14} color={COLORS.navy} />
                  <Text style={styles.callBtnText}>Profile</Text>
                </Pressable>
                <Pressable
                  onPress={() => setEditingStudent(item.student)}
                  style={styles.callBtn}
                >
                  <Pencil size={14} color={COLORS.navy} />
                  <Text style={styles.callBtnText}>Edit</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    void Linking.openURL(`tel:${item.student.contactNo.replace(/\s+/g, '')}`)
                  }
                  style={styles.callBtn}
                >
                  <PhoneCall size={14} color={COLORS.navy} />
                  <Text style={styles.callBtnText}>Call</Text>
                </Pressable>
                <Pressable onPress={() => openStudentModal(item)} style={styles.collectBtn}>
                  <IndianRupee size={14} color={COLORS.white} />
                  <Text style={styles.collectBtnText}>Fee</Text>
                </Pressable>
              </View>
            </Card>
          )}
        />
      )}

      <Modal
        visible={Boolean(selectedRow)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedRow(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{selectedRow?.student.name}</Text>
                <Text style={styles.modalSub}>
                  {selectedRow?.student.className}-{selectedRow?.student.section} •{' '}
                  {selectedRow?.student.admissionNo}
                </Text>
              </View>
              <Pressable onPress={() => setSelectedRow(null)} hitSlop={10}>
                <X size={20} color={COLORS.muted} />
              </Pressable>
            </View>

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text style={styles.subHeading}>Record New Fee Payment</Text>
              <Text style={styles.inputLbl}>Months Covered *</Text>
              <TextInput
                style={styles.input}
                value={monthsCovered}
                onChangeText={setMonthsCovered}
                placeholder="e.g. Jan–Mar 2027"
              />

              <View style={styles.amountGrid}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLbl}>Tuition (₹)</Text>
                  <TextInput
                    style={styles.input}
                    value={tuitionAmt}
                    onChangeText={setTuitionAmt}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLbl}>Exam/Other (₹)</Text>
                  <TextInput
                    style={styles.input}
                    value={examOtherAmt}
                    onChangeText={setExamOtherAmt}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={{ marginTop: 10 }}>
                <OptionPicker
                  label="Payment Mode"
                  value={paymentMode}
                  options={PAYMENT_MODES}
                  onSelect={(val) => setPaymentMode(val as PaymentMode)}
                />
              </View>

              <Text style={[styles.inputLbl, { marginTop: 10 }]}>Transaction Ref (UPI / Bank)</Text>
              <TextInput
                style={styles.input}
                value={transactionRef}
                onChangeText={setTransactionRef}
                placeholder="Optional UPI / UTR number"
              />

              <Text style={[styles.inputLbl, { marginTop: 10 }]}>Remarks</Text>
              <TextInput
                style={styles.input}
                value={remarks}
                onChangeText={setRemarks}
                placeholder="Optional note"
              />

              <PrimaryButton
                title={`Collect Fee (${formatINR((Number(tuitionAmt) || 0) + (Number(examOtherAmt) || 0))})`}
                onPress={() => void handleCollectFee()}
                loading={collecting}
                style={{ marginTop: 14 }}
              />

              <Text style={[styles.subHeading, { marginTop: 20 }]}>
                Payment History ({selectedRow?.payments.length || 0})
              </Text>
              {selectedRow?.payments.length ? (
                <View style={{ gap: 8, marginTop: 8 }}>
                  {selectedRow.payments.map((pay) => (
                    <Pressable
                      key={pay._id}
                      onPress={() => {
                        setSelectedRow(null);
                        setReceiptModal(pay);
                      }}
                      style={styles.historyRow}
                    >
                      <Receipt size={16} color={COLORS.navy} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.historyNo}>{pay.receiptNo}</Text>
                        <Text style={styles.historyMeta}>
                          {pay.monthsCovered} • {pay.paidDate} • {pay.paymentMode}
                        </Text>
                      </View>
                      <Text style={styles.historyAmt}>{formatINR(pay.totalAmount)}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <Text style={styles.noHistory}>No receipts recorded for this student yet.</Text>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <FeeReceiptModal receipt={receiptModal} onClose={() => setReceiptModal(null)} />
      <StudentProfileModal
        student={profileStudent}
        onClose={() => setProfileStudent(null)}
        onEdit={(st) => setEditingStudent(st)}
      />
      <TeacherProfileModal
        teacher={profileTeacher}
        onClose={() => setProfileTeacher(null)}
        onEdit={(t) => setEditingTeacher(t)}
      />
      <EditStudentModal
        student={editingStudent}
        onClose={() => setEditingStudent(null)}
        onSaved={() => void loadLedger()}
      />
      <EditTeacherModal
        teacher={editingTeacher}
        onClose={() => setEditingTeacher(null)}
        onSaved={() => void loadLedger()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  filterSection: {
    padding: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  segmentWrap: {
    flexDirection: 'row',
    gap: 8,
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    minHeight: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
  },
  duesChip: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  duesChipActive: {
    backgroundColor: COLORS.goldSoft,
    borderColor: COLORS.gold,
  },
  duesChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  duesChipTextActive: {
    color: COLORS.warning,
  },
  listContent: {
    padding: 14,
    gap: 12,
    paddingBottom: 28,
  },
  studentCard: {
    padding: 14,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  studentName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  studentSub: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  feeStrip: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  feeCol: {
    flex: 1,
    alignItems: 'center',
  },
  feeLbl: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },
  feeVal: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 8,
  },
  callBtn: {
    flex: 1,
    backgroundColor: COLORS.blueSoft,
    borderRadius: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  callBtnText: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  collectBtn: {
    flex: 1,
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  collectBtnText: {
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
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  modalSub: {
    fontSize: 12,
    color: COLORS.muted,
  },
  subHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.navyDark,
    marginBottom: 8,
  },
  inputLbl: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    minHeight: 42,
    fontSize: 13,
    color: COLORS.text,
  },
  amountGrid: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  historyNo: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navy,
  },
  historyMeta: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
  historyAmt: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.success,
  },
  noHistory: {
    fontSize: 12,
    color: COLORS.muted,
    marginBottom: 16,
  },
});
