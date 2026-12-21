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
import { Bell, KeyRound, LogOut, Pencil, X } from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  PrimaryButton,
} from '@/components/AppUI';
import { ChangePasswordModal } from '@/components/ChangePasswordModal';
import { OptionPicker } from '@/components/OptionPicker';
import { CLASS_LIST, COLORS, SCHOOL_INFO, SECTIONS } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { authApi, showApiError, teacherApi } from '@/services/api';
import type { NoticeItem, TeacherProfile } from '@/types';

const CLASS_TEACHER_OPTIONS = [
  'None',
  ...CLASS_LIST.flatMap((c) => SECTIONS.map((s) => `${c}-${s}`)),
];

export default function TeacherNoticesProfileScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(teacher)' });

  const { user, signOut, updateUser } = useAuth();
  const [teacher, setTeacher] = useState<TeacherProfile | null>(user?.teacherProfile || null);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [qualification, setQualification] = useState('');
  const [experienceYears, setExperienceYears] = useState('0');
  const [joiningDate, setJoiningDate] = useState('');
  const [subjects, setSubjects] = useState('');
  const [assignedClasses, setAssignedClasses] = useState('');
  const [classTeacherOf, setClassTeacherOf] = useState('None');

  const syncForm = useCallback((t: TeacherProfile | null) => {
    setName(t?.name || user?.name || '');
    setEmail(t?.email || user?.email || '');
    setPhone(t?.phone || '');
    setQualification(t?.qualification || '');
    setExperienceYears(String(t?.experienceYears ?? 0));
    setJoiningDate(t?.joiningDate || '');
    setSubjects(t?.subjects?.join(', ') || '');
    setAssignedClasses(t?.assignedClasses?.join(', ') || '');
    setClassTeacherOf(t?.classTeacherOf || 'None');
  }, [user?.email, user?.name]);

  const loadData = useCallback(async () => {
    try {
      setError('');
      const res = await teacherApi.getDashboard();
      if (res.teacher) {
        setTeacher(res.teacher);
        syncForm(res.teacher);
      }
      setNotices(res.notices);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load circulars');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [syncForm]);

  useEffect(() => {
    syncForm(teacher);
  }, [syncForm, teacher]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveProfile = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !qualification.trim()) {
      Alert.alert('Validation', 'Name, Email, Mobile, and Qualification are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await authApi.updateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        qualification: qualification.trim(),
        experienceYears: Number(experienceYears) || 0,
        joiningDate: joiningDate.trim(),
        subjects,
        assignedClasses,
        classTeacherOf,
      });
      await updateUser(res.user);
      if (res.user.teacherProfile) {
        setTeacher(res.user.teacherProfile);
      }
      setEditOpen(false);
      Alert.alert('Saved', res.message || 'Teacher profile updated.');
    } catch (err) {
      showApiError(err, 'Update Profile Failed');
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Log out of the Teacher ERP Portal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  if (loading && notices.length === 0) {
    return (
      <View style={styles.root}>
        <AppHeader title="Circulars & Profile" subtitle={SCHOOL_INFO.name} />
        <LoadingView />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <AppHeader title="Circulars & Profile" subtitle={SCHOOL_INFO.name} />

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

        <Card style={{ gap: 8 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.profileName}>{teacher?.name || user?.name}</Text>
            <Badge label={teacher?.status || 'Faculty'} tone="gold" />
          </View>
          <Text style={styles.metaText}>
            Employee ID: {teacher?.employeeId || user?.loginId}
          </Text>
          <Text style={styles.metaText}>Email: {teacher?.email || user?.email}</Text>
          {teacher ? (
            <>
              <Text style={styles.metaText}>Phone: {teacher.phone}</Text>
              <Text style={styles.metaText}>Qualification: {teacher.qualification}</Text>
              <Text style={styles.metaText}>
                Experience:{' '}
                {teacher.experienceYears !== undefined
                  ? `${teacher.experienceYears} years${teacher.joiningDate ? ` (Joined ${teacher.joiningDate})` : ''}`
                  : 'Active'}
              </Text>
              <Text style={styles.metaText}>
                Subjects: {teacher.subjects.join(', ') || 'General'}
              </Text>
              <Text style={styles.metaText}>
                Assigned Classes: {teacher.assignedClasses.join(', ') || 'All Junior Wings'}
              </Text>
              <Text style={styles.metaText}>
                Class Teacher Of: {teacher.classTeacherOf || 'None'}
              </Text>
            </>
          ) : null}

          <View style={styles.actionRow}>
            <Pressable
              onPress={() => {
                syncForm(teacher);
                setEditOpen(true);
              }}
              style={styles.editBtn}
            >
              <Pencil size={15} color={COLORS.navyDark} />
              <Text style={styles.editBtnText}>Edit Profile</Text>
            </Pressable>
            <Pressable onPress={() => setPwdOpen(true)} style={styles.pwdBtn}>
              <KeyRound size={15} color={COLORS.white} />
              <Text style={styles.pwdBtnText}>Change Password</Text>
            </Pressable>
          </View>
        </Card>

        <Card style={{ gap: 10 }}>
          <View style={styles.titleRow}>
            <Bell size={17} color={COLORS.navy} />
            <Text style={styles.sectionTitle}>School Notices & Circulars</Text>
          </View>
          {notices.length === 0 ? (
            <EmptyState title="No notices right now" subtitle="Circulars from the Principal appear here." />
          ) : (
            notices.map((n) => (
              <View key={n._id} style={styles.noticeBox}>
                <View style={styles.rowBetween}>
                  <Badge label={n.category} tone="navy" />
                  {n.eventDate ? <Text style={styles.metaText}>{n.eventDate}</Text> : null}
                </View>
                <Text style={styles.noticeTitle}>{n.title}</Text>
                <Text style={styles.noticeBody}>{n.content}</Text>
              </View>
            ))
          )}
        </Card>

        <PrimaryButton
          title="Sign Out"
          variant="danger"
          onPress={confirmLogout}
          icon={<LogOut size={17} color={COLORS.white} />}
        />
      </ScrollView>

      <Modal visible={editOpen} transparent animationType="slide" onRequestClose={() => setEditOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit My Faculty Profile</Text>
              <Pressable onPress={() => setEditOpen(false)} hitSlop={10}>
                <X size={20} color={COLORS.muted} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 11, paddingBottom: 14 }}>
              <FormField label="Full Name *" value={name} onChangeText={setName} />
              <FormField
                label="Official Email *"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <FormField label="Mobile Number *" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <FormField label="Qualification *" value={qualification} onChangeText={setQualification} />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <FormField label="Experience (Yrs)" value={experienceYears} onChangeText={setExperienceYears} keyboardType="number-pad" />
                <FormField label="Joining Date" value={joiningDate} onChangeText={setJoiningDate} />
              </View>
              <FormField label="Subjects (comma-separated)" value={subjects} onChangeText={setSubjects} />
              <FormField label="Assigned Classes (comma-separated)" value={assignedClasses} onChangeText={setAssignedClasses} />
              <OptionPicker label="Class Teacher Of" value={classTeacherOf} options={CLASS_TEACHER_OPTIONS} onSelect={setClassTeacherOf} />

              <View style={styles.modalActions}>
                <PrimaryButton title="Cancel" variant="outline" onPress={() => setEditOpen(false)} style={{ flex: 1 }} />
                <PrimaryButton title="Save Changes" loading={saving} onPress={() => void handleSaveProfile()} style={{ flex: 1.4 }} />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ChangePasswordModal visible={pwdOpen} onClose={() => setPwdOpen(false)} />
    </View>
  );
}

function FormField({
  label,
  value,
  onChangeText,
  keyboardType,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'number-pad';
  autoCapitalize?: 'none' | 'sentences';
}) {
  return (
    <View style={{ flex: 1, gap: 5 }}>
      <Text style={styles.formLbl}>{label}</Text>
      <TextInput
        style={styles.formInput}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 28,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.muted,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
  editBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBright,
    borderRadius: 11,
    paddingVertical: 10,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  pwdBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.navy,
    borderRadius: 11,
    paddingVertical: 10,
  },
  pwdBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  noticeBox: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  noticeBody: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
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
    maxHeight: '88%',
    padding: 20,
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
  formLbl: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  formInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.text,
    backgroundColor: '#F8FAFC',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
  },
});
