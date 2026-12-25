import React, { useCallback, useEffect, useMemo, useState } from 'react';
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
import { Eye, KeyRound, LogOut, Pencil, Search, X } from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  LoadingView,
  PrimaryButton,
} from '@/components/AppUI';
import { AvatarCircle, pickProfilePhotoDataUrl, ProfilePhotoEditorRow } from '@/components/AvatarCircle';
import { ChangePasswordModal } from '@/components/ChangePasswordModal';
import { StudentProfileModal, TeacherProfileModal } from '@/components/PersonProfileModal';
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { authApi, directorApi, showApiError } from '@/services/api';
import type { StudentProfile, TeacherProfile } from '@/types';

type SubMode = 'account' | 'students' | 'teachers';

export default function DirectorDirectoryAndProfileScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(director)' });
  const { user, signOut, updateUser } = useAuth();

  const [mode, setMode] = useState<SubMode>('students');
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState('');

  const [viewStudent, setViewStudent] = useState<StudentProfile | null>(null);
  const [viewTeacher, setViewTeacher] = useState<TeacherProfile | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [designation, setDesignation] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setEmail(user.email || '');
    setDesignation(user.designation || '');
    setPhone(user.phone || SCHOOL_INFO.helpline);
    setAddress(user.address || SCHOOL_INFO.address);
  }, [user]);

  const loadDirectory = useCallback(async () => {
    try {
      setError('');
      const res = await directorApi.getDirectory();
      setStudents(res.students);
      setTeachers(res.teachers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load directory');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        `${s.className}-${s.section}`.toLowerCase().includes(q)
    );
  }, [search, students]);

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.employeeId.toLowerCase().includes(q) ||
        t.subjects.join(' ').toLowerCase().includes(q)
    );
  }, [search, teachers]);

  const handlePhotoUpdate = async (nextPhoto: string) => {
    setPhotoBusy(true);
    try {
      const res = await authApi.uploadProfilePhoto(nextPhoto);
      await updateUser(res.user);
      Alert.alert('Saved', res.message || 'Director profile picture updated.');
    } catch (err) {
      showApiError(err, 'Photo Update Failed');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSaveOwnProfile = async () => {
    if (!name.trim() || !email.trim()) {
      Alert.alert('Validation', 'Name and Email are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await authApi.updateProfile({
        name: name.trim(),
        email: email.trim(),
        designation: designation.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
      await updateUser(res.user);
      setEditOpen(false);
      Alert.alert('Saved', res.message || 'Director account profile updated.');
    } catch (err) {
      showApiError(err, 'Update Profile Failed');
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Log out of the Director Desk Portal?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  return (
    <View style={styles.root}>
      <AppHeader title="Directory & Director Me" subtitle={`${SCHOOL_INFO.name} • Read-Only`} />

      <View style={styles.topControls}>
        <View style={styles.tabRow}>
          {(
            [
              { key: 'students', label: `Students (${students.length})` },
              { key: 'teachers', label: `Teachers (${teachers.length})` },
              { key: 'account', label: 'My Desk Account' },
            ] as const
          ).map((t) => (
            <Pressable
              key={t.key}
              onPress={() => setMode(t.key)}
              style={[styles.tabPill, mode === t.key && styles.tabPillActive]}
            >
              <Text style={[styles.tabTxt, mode === t.key && styles.tabTxtActive]} numberOfLines={1}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {mode !== 'account' ? (
          <View style={styles.searchBox}>
            <Search size={16} color={COLORS.muted} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder={mode === 'students' ? 'Search student name / adm no...' : 'Search teacher name / subject...'}
              placeholderTextColor="#94A3B8"
            />
          </View>
        ) : null}
      </View>

      {loading && students.length === 0 && mode !== 'account' ? (
        <LoadingView message="Loading campus directory..." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadDirectory();
              }}
              colors={[COLORS.navy]}
            />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void loadDirectory()} /> : null}

          {mode === 'account' ? (
            <>
              <ProfilePhotoEditorRow
                label="Director Profile Photo"
                name={user?.name || 'School Director'}
                photo={user?.profilePhoto}
                busy={photoBusy}
                onPick={() => {
                  void pickProfilePhotoDataUrl().then((url) => {
                    if (url) void handlePhotoUpdate(url);
                  });
                }}
                onRemove={
                  user?.profilePhoto
                    ? () => {
                        void handlePhotoUpdate('');
                      }
                    : undefined
                }
              />

              <Card style={{ gap: 8 }}>
                <View style={styles.rowBetween}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                    <AvatarCircle name={user?.name || 'SD'} photo={user?.profilePhoto} size={50} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.personName}>{user?.name || 'School Director'}</Text>
                      <Text style={styles.metaText}>{user?.designation || 'School Director'}</Text>
                    </View>
                  </View>
                  <Badge label="Director (Read-Only)" tone="gold" />
                </View>
                <Text style={styles.metaText}>Email: {user?.email}</Text>
                <Text style={styles.metaText}>Login ID: {user?.loginId}</Text>
                <Text style={styles.metaText}>Contact: {user?.phone || SCHOOL_INFO.helpline}</Text>

                <View style={styles.actionRow}>
                  <Pressable onPress={() => setEditOpen(true)} style={styles.editBtn}>
                    <Pencil size={15} color={COLORS.navyDark} />
                    <Text style={styles.editBtnText}>Edit Profile</Text>
                  </Pressable>
                  <Pressable onPress={() => setPwdOpen(true)} style={styles.pwdBtn}>
                    <KeyRound size={15} color={COLORS.white} />
                    <Text style={styles.pwdBtnText}>Password</Text>
                  </Pressable>
                </View>
              </Card>

              <PrimaryButton
                title="Sign Out"
                variant="danger"
                onPress={confirmLogout}
                icon={<LogOut size={17} color={COLORS.white} />}
              />
            </>
          ) : mode === 'students' ? (
            filteredStudents.length === 0 ? (
              <EmptyState title="No students found" subtitle="Adjust your search filter above." />
            ) : (
              filteredStudents.map((s) => (
                <Card key={s._id} style={styles.personCard}>
                  <AvatarCircle name={s.name} photo={s.profilePhoto} size={44} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.personName}>{s.name}</Text>
                    <Text style={styles.metaText}>
                      {s.className}-{s.section} • Roll #{s.rollNo} • {s.admissionNo}
                    </Text>
                    <Text style={styles.metaText}>Father: {s.fatherName}</Text>
                  </View>
                  <Pressable onPress={() => setViewStudent(s)} style={styles.viewChip}>
                    <Eye size={14} color={COLORS.navy} />
                    <Text style={styles.viewTxt}>View</Text>
                  </Pressable>
                </Card>
              ))
            )
          ) : filteredTeachers.length === 0 ? (
            <EmptyState title="No teachers found" subtitle="Adjust your search filter above." />
          ) : (
            filteredTeachers.map((t) => (
              <Card key={t._id} style={styles.personCard}>
                <AvatarCircle name={t.name} photo={t.profilePhoto} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.personName}>{t.name}</Text>
                  <Text style={styles.metaText}>
                    {t.employeeId} • {t.qualification}
                  </Text>
                  <Text style={styles.metaText}>
                    CT: {t.classTeacherOf || 'None'} • {t.subjects.join(', ')}
                  </Text>
                </View>
                <Pressable onPress={() => setViewTeacher(t)} style={styles.viewChip}>
                  <Eye size={14} color={COLORS.navy} />
                  <Text style={styles.viewTxt}>View</Text>
                </Pressable>
              </Card>
            ))
          )}
        </ScrollView>
      )}

      {/* Read-Only Person Profile Modals (no onEdit passed) */}
      <StudentProfileModal student={viewStudent} onClose={() => setViewStudent(null)} />
      <TeacherProfileModal teacher={viewTeacher} onClose={() => setViewTeacher(null)} />

      <Modal visible={editOpen} transparent animationType="slide" onRequestClose={() => setEditOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Director Account Profile</Text>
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
              <FormField label="Designation" value={designation} onChangeText={setDesignation} />
              <FormField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <FormField label="Office Address" value={address} onChangeText={setAddress} />
              <View style={styles.modalActions}>
                <PrimaryButton title="Cancel" variant="outline" onPress={() => setEditOpen(false)} style={{ flex: 1 }} />
                <PrimaryButton title="Save Profile" loading={saving} onPress={() => void handleSaveOwnProfile()} style={{ flex: 1.4 }} />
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
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences';
}) {
  return (
    <View style={{ gap: 5 }}>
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
  root: { flex: 1, backgroundColor: COLORS.background },
  topControls: {
    backgroundColor: COLORS.white,
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
  },
  tabRow: { flexDirection: 'row', gap: 6 },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    alignItems: 'center',
  },
  tabPillActive: { backgroundColor: COLORS.navy },
  tabTxt: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  tabTxtActive: { color: COLORS.white },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 11,
    height: 40,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.text },
  scrollContent: { padding: 16, gap: 12, paddingBottom: 28 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  personCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  personName: { fontSize: 14, fontWeight: '800', color: COLORS.navyDark },
  metaText: { fontSize: 11, color: COLORS.muted, marginTop: 1 },
  viewChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.blueSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
  },
  viewTxt: { fontSize: 11, fontWeight: '800', color: COLORS.navy },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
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
  editBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.navyDark },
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
  pwdBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.white },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.55)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    padding: 18,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: COLORS.navyDark },
  formLbl: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  formInput: {
    height: 42,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    backgroundColor: COLORS.white,
    fontSize: 13,
    color: COLORS.text,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
});
