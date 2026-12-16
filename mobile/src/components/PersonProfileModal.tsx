import React from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PhoneCall, X } from 'lucide-react-native';
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import type { StudentProfile, TeacherProfile } from '@/types';
import { Badge, PrimaryButton } from './AppUI';

export function StudentProfileModal({
  student,
  onClose,
}: {
  student: StudentProfile | null;
  onClose: () => void;
}) {
  if (!student) return null;

  return (
    <Modal visible={Boolean(student)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.topBar}>
            <Text style={styles.modalLabel}>Student Official Profile</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={20} color={COLORS.muted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.banner}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{student.name.slice(0, 2).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{student.name}</Text>
                <Text style={styles.sub}>
                  {student.className} - Sec {student.section} • Roll #{student.rollNo}
                </Text>
                <Text style={styles.idText}>{student.admissionNo}</Text>
              </View>
              <Badge label={student.status} tone="gold" />
            </View>

            <View style={styles.rows}>
              <InfoRow label="Father's Name" value={student.fatherName} />
              <InfoRow label="Mother's Name" value={student.motherName || 'Not Recorded'} />
              <InfoRow label="Gender" value={student.gender || 'Not Specified'} />
              <InfoRow label="Date of Birth" value={student.dob || 'Not Recorded'} />
              <InfoRow label="Blood Group" value={student.bloodGroup || 'Not Specified'} />
              <InfoRow label="Village / Sector" value={student.villageOrSector} />
              <InfoRow label="Transport Route" value={student.transportRoute || 'Self / Walk'} />
              <InfoRow label="Contact Number" value={student.contactNo} />
              <InfoRow label="Academic Session" value={SCHOOL_INFO.academicYear} />
            </View>
          </ScrollView>

          <View style={styles.actions}>
            <Pressable
              onPress={() => void Linking.openURL(`tel:${student.contactNo.replace(/\s+/g, '')}`)}
              style={styles.callBtn}
            >
              <PhoneCall size={16} color={COLORS.white} />
              <Text style={styles.callBtnText}>Call Parent</Text>
            </Pressable>
            <PrimaryButton title="Close" variant="outline" onPress={onClose} style={{ minWidth: 96 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function TeacherProfileModal({
  teacher,
  onClose,
}: {
  teacher: TeacherProfile | null;
  onClose: () => void;
}) {
  if (!teacher) return null;

  return (
    <Modal visible={Boolean(teacher)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.topBar}>
            <Text style={styles.modalLabel}>Faculty Complete Profile</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <X size={20} color={COLORS.muted} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.banner}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{teacher.name.slice(0, 2).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{teacher.name}</Text>
                <Text style={styles.sub}>{teacher.qualification}</Text>
                <Text style={styles.idText}>{teacher.employeeId}</Text>
              </View>
              <Badge label={teacher.status} tone="gold" />
            </View>

            <View style={styles.rows}>
              <InfoRow label="Official Email" value={teacher.email} />
              <InfoRow label="Mobile Contact" value={teacher.phone} />
              <InfoRow label="Class Teacher Of" value={teacher.classTeacherOf || 'None'} />
              <InfoRow
                label="Experience"
                value={
                  teacher.experienceYears !== undefined
                    ? `${teacher.experienceYears} years${teacher.joiningDate ? ` (${teacher.joiningDate})` : ''}`
                    : 'Active Faculty'
                }
              />
              <InfoRow label="Teaching Subjects" value={teacher.subjects.join(', ') || 'General'} />
              <InfoRow
                label="Assigned Classes"
                value={teacher.assignedClasses.join(', ') || 'All Junior Wings'}
              />
            </View>
          </ScrollView>

          <View style={styles.actions}>
            <Pressable
              onPress={() => void Linking.openURL(`tel:${teacher.phone.replace(/\s+/g, '')}`)}
              style={styles.callBtn}
            >
              <PhoneCall size={16} color={COLORS.white} />
              <Text style={styles.callBtnText}>Call Teacher</Text>
            </Pressable>
            <PrimaryButton title="Close" variant="outline" onPress={onClose} style={{ minWidth: 96 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLbl}>{label}</Text>
      <Text style={styles.rowVal}>{value}</Text>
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
    maxHeight: '86%',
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
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  banner: {
    backgroundColor: COLORS.navyDark,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.goldBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  name: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.white,
  },
  sub: {
    fontSize: 12,
    color: '#CBD5E1',
    marginTop: 2,
  },
  idText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.goldBright,
    marginTop: 2,
  },
  rows: {
    marginTop: 12,
    gap: 2,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },
  rowLbl: {
    fontSize: 12,
    color: COLORS.muted,
  },
  rowVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  callBtn: {
    flex: 1,
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  callBtnText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
