import React from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Share2, X } from 'lucide-react-native';
import { COLORS, SCHOOL_INFO, formatINR } from '@/constants/school';
import type { FeePaymentItem } from '@/types';
import { PrimaryButton } from './AppUI';

interface FeeReceiptModalProps {
  receipt: FeePaymentItem | null;
  onClose: () => void;
}

export async function shareFeeReceipt(receipt: FeePaymentItem): Promise<void> {
  const headLines = receipt.feeHeads
    .map((h) => `• ${h.head}: ${formatINR(h.amount)}`)
    .join('\n');

  const message = [
    `${SCHOOL_INFO.name}`,
    `${SCHOOL_INFO.shortAddress}`,
    `Official Fee Receipt`,
    `--------------------------------`,
    `Receipt No: ${receipt.receiptNo}`,
    `Paid Date: ${receipt.paidDate}`,
    `Student: ${receipt.studentName} (${receipt.admissionNo})`,
    receipt.fatherName ? `Father's Name: ${receipt.fatherName}` : null,
    `Class: ${receipt.className} - Sec ${receipt.section}`,
    `Months Covered: ${receipt.monthsCovered}`,
    `Payment Mode: ${receipt.paymentMode}${receipt.transactionRef ? ` (Ref: ${receipt.transactionRef})` : ''}`,
    `--------------------------------`,
    headLines,
    `--------------------------------`,
    `TOTAL PAID: ${formatINR(receipt.totalAmount)}`,
    `Collected By: ${receipt.collectedBy || 'Accounts Desk'}`,
  ]
    .filter(Boolean)
    .join('\n');

  await Share.share({
    title: `Fee Receipt ${receipt.receiptNo}`,
    message,
  });
}

export function FeeReceiptModal({ receipt, onClose }: FeeReceiptModalProps) {
  if (!receipt) return null;

  return (
    <Modal visible={Boolean(receipt)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.topBar}>
            <Text style={styles.modalLabel}>Official Fee Receipt</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={20} color={COLORS.muted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.letterhead}>
              <Image
                source={require('../../assets/lcs-logo.png')}
                style={styles.crest}
                resizeMode="contain"
              />
              <View style={styles.letterheadText}>
                <Text style={styles.schoolName}>{SCHOOL_INFO.name}</Text>
                <Text style={styles.schoolAddress}>{SCHOOL_INFO.shortAddress}</Text>
                <Text style={styles.schoolPhone}>Helpline: {SCHOOL_INFO.helpline}</Text>
              </View>
            </View>

            <View style={styles.receiptBanner}>
              <View>
                <Text style={styles.metaSmall}>Receipt Number</Text>
                <Text style={styles.receiptNo}>{receipt.receiptNo}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.metaSmall}>Paid Date</Text>
                <Text style={styles.paidDate}>{receipt.paidDate}</Text>
              </View>
            </View>

            <View style={styles.detailsGrid}>
              <DetailRow label="Student Name" value={receipt.studentName} />
              <DetailRow label="Admission No." value={receipt.admissionNo} />
              {receipt.fatherName ? <DetailRow label="Father's Name" value={receipt.fatherName} /> : null}
              <DetailRow label="Class & Section" value={`${receipt.className} (${receipt.section})`} />
              <DetailRow label="Months Covered" value={receipt.monthsCovered} />
              <DetailRow
                label="Payment Mode"
                value={
                  receipt.transactionRef
                    ? `${receipt.paymentMode} • ${receipt.transactionRef}`
                    : receipt.paymentMode
                }
              />
            </View>

            <View style={styles.table}>
              <View style={styles.tableHeader}>
                <Text style={styles.th}>Fee Particulars</Text>
                <Text style={styles.th}>Amount</Text>
              </View>
              {receipt.feeHeads.map((head, idx) => (
                <View key={`${head.head}-${idx}`} style={styles.tableRow}>
                  <Text style={styles.td}>{head.head}</Text>
                  <Text style={styles.tdAmt}>{formatINR(head.amount)}</Text>
                </View>
              ))}
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total Paid</Text>
                <Text style={styles.totalValue}>{formatINR(receipt.totalAmount)}</Text>
              </View>
            </View>

            {receipt.remarks ? (
              <Text style={styles.remarks}>Remarks: {receipt.remarks}</Text>
            ) : null}

            <Text style={styles.footerNote}>
              Collected by {receipt.collectedBy || 'Accounts Desk'} • Session {receipt.academicYear || '2026-27'}
            </Text>
          </ScrollView>

          <View style={styles.actions}>
            <PrimaryButton
              title="Share Receipt"
              onPress={() => void shareFeeReceipt(receipt)}
              icon={<Share2 size={16} color={COLORS.white} />}
              style={{ flex: 1 }}
            />
            <PrimaryButton title="Close" variant="outline" onPress={onClose} style={{ minWidth: 96 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    maxHeight: '88%',
    padding: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.navyDark,
  },
  letterhead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  crest: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  letterheadText: {
    flex: 1,
  },
  schoolName: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  schoolAddress: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
  schoolPhone: {
    fontSize: 11,
    color: COLORS.navy,
    fontWeight: '600',
    marginTop: 2,
  },
  receiptBanner: {
    marginTop: 12,
    backgroundColor: COLORS.navyDark,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaSmall: {
    fontSize: 10,
    color: '#CBD5E1',
  },
  receiptNo: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.goldBright,
    marginTop: 2,
  },
  paidDate: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
    marginTop: 2,
  },
  detailsGrid: {
    marginTop: 12,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },
  detailLabel: {
    fontSize: 12,
    color: COLORS.muted,
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    flex: 1,
  },
  table: {
    marginTop: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  tableHeader: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  th: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navyDark,
  },
  tableRow: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  td: {
    fontSize: 13,
    color: COLORS.text,
  },
  tdAmt: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.text,
  },
  totalRow: {
    backgroundColor: COLORS.blueSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  totalValue: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.success,
  },
  remarks: {
    marginTop: 10,
    fontSize: 12,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
  footerNote: {
    marginTop: 10,
    marginBottom: 4,
    fontSize: 11,
    color: COLORS.muted,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
});
