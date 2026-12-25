import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Globe,
  KeyRound,
  LogOut,
  MapPin,
  Pencil,
  PhoneCall,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import { AppHeader, Badge, Card, PrimaryButton } from '@/components/AppUI';
import { AvatarCircle, pickProfilePhotoDataUrl, ProfilePhotoEditorRow } from '@/components/AvatarCircle';
import { ChangePasswordModal } from '@/components/ChangePasswordModal';
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { API_BASE_URL, authApi, showApiError } from '@/services/api';

export default function AdminProfileScreen() {
  const { user, signOut, updateUser } = useAuth();
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(admin)' });

  const [editOpen, setEditOpen] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loginId, setLoginId] = useState('');
  const [designation, setDesignation] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setEmail(user.email || '');
    setLoginId(user.loginId || '');
    setDesignation(user.designation || '');
    setPhone(user.phone || SCHOOL_INFO.helpline);
    setAddress(user.address || SCHOOL_INFO.address);
  }, [user]);

  const handleSaveProfile = async () => {
    if (!name.trim() || !email.trim() || !loginId.trim()) {
      Alert.alert('Validation', 'Name, Email, and Login ID are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await authApi.updateProfile({
        name: name.trim(),
        email: email.trim(),
        loginId: loginId.trim(),
        designation: designation.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
      await updateUser(res.user);
      setEditOpen(false);
      Alert.alert('Saved', res.message || 'Admin profile updated.');
    } catch (err) {
      showApiError(err, 'Update Profile Failed');
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpdate = async (nextPhoto: string) => {
    setPhotoBusy(true);
    try {
      const res = await authApi.uploadProfilePhoto(nextPhoto);
      await updateUser(res.user);
      Alert.alert('Saved', res.message || 'Principal profile picture updated.');
    } catch (err) {
      showApiError(err, 'Photo Update Failed');
    } finally {
      setPhotoBusy(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out of the Principal ERP?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  return (
    <View style={styles.root}>
      <AppHeader title="School & Account Profile" subtitle={SCHOOL_INFO.name} />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <ProfilePhotoEditorRow
          label="Principal Profile Photo"
          name={user?.name || 'Principal Office'}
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

        <Card style={styles.profileCard}>
          {user?.profilePhoto ? (
            <AvatarCircle name={user.name} photo={user.profilePhoto} size={72} />
          ) : (
            <Image
              source={require('../../../assets/lcs-logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          )}
          <Text style={styles.userName}>{user?.name || 'Principal Office'}</Text>
          <Text style={styles.userMeta}>{user?.designation || 'Principal / Super Admin'}</Text>
          <Badge label="Role: Admin" tone="navy" />
          <View style={styles.infoGrid}>
            <InfoRow label="Email" value={user?.email || SCHOOL_INFO.officeEmail} />
            <InfoRow label="Login ID" value={user?.loginId || '-'} />
            <InfoRow label="Contact" value={user?.phone || SCHOOL_INFO.helpline} />
            <InfoRow label="Academic Session" value={SCHOOL_INFO.academicYear} />
          </View>

          <View style={styles.actionRow}>
            <Pressable onPress={() => setEditOpen(true)} style={styles.editBtn}>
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
            <ShieldCheck size={17} color={COLORS.navy} />
            <Text style={styles.sectionTitle}>Campus & Sync Status</Text>
          </View>
          <View style={styles.metaRow}>
            <MapPin size={15} color={COLORS.muted} />
            <Text style={styles.metaText}>{user?.address || SCHOOL_INFO.address}</Text>
          </View>
          <View style={styles.metaRow}>
            <PhoneCall size={15} color={COLORS.muted} />
            <Text style={styles.metaText}>Helpline: {user?.phone || SCHOOL_INFO.helpline}</Text>
          </View>
          <View style={styles.metaRow}>
            <Globe size={15} color={COLORS.muted} />
            <Text style={styles.metaText}>Live API: {API_BASE_URL}</Text>
          </View>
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
              <Text style={styles.modalTitle}>Edit Admin Account Profile</Text>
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
              <FormField label="Admin Login ID *" value={loginId} onChangeText={setLoginId} />
              <FormField label="Designation" value={designation} onChangeText={setDesignation} />
              <FormField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <FormField label="Office / Campus Address" value={address} onChangeText={setAddress} />
              <View style={styles.modalActions}>
                <PrimaryButton title="Cancel" variant="outline" onPress={() => setEditOpen(false)} style={{ flex: 1 }} />
                <PrimaryButton title="Save Profile" loading={saving} onPress={() => void handleSaveProfile()} style={{ flex: 1.4 }} />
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

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLbl}>{label}</Text>
      <Text style={styles.infoVal}>{value}</Text>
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
  profileCard: {
    alignItems: 'center',
    gap: 6,
  },
  logo: {
    width: 68,
    height: 68,
    borderRadius: 34,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.navyDark,
    marginTop: 4,
  },
  userMeta: {
    fontSize: 13,
    color: COLORS.muted,
    marginBottom: 4,
  },
  infoGrid: {
    width: '100%',
    marginTop: 10,
    gap: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 12,
  },
  infoLbl: {
    fontSize: 12,
    color: COLORS.muted,
  },
  infoVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
    flex: 1,
  },
  actionRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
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
    borderRadius: 12,
    paddingVertical: 11,
  },
  editBtnText: {
    fontSize: 13,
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
    borderRadius: 12,
    paddingVertical: 11,
  },
  pwdBtnText: {
    fontSize: 13,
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
  metaRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
  },
  metaText: {
    flex: 1,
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
