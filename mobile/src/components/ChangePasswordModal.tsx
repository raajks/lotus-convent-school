import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Eye, EyeOff, KeyRound, X } from 'lucide-react-native';
import { COLORS } from '@/constants/school';
import { authApi, showApiError } from '@/services/api';
import { PrimaryButton } from './AppUI';

interface ChangePasswordModalProps {
  visible: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ visible, onClose }: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [saving, setSaving] = useState(false);

  const resetAndClose = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Validation', 'Please enter both your current password and a new password.');
      return;
    }
    if (newPassword.trim().length < 6) {
      Alert.alert('Validation', 'New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Validation', 'New password and confirm password do not match.');
      return;
    }

    setSaving(true);
    try {
      const res = await authApi.changePassword({
        currentPassword,
        newPassword: newPassword.trim(),
      });
      Alert.alert('Password Updated', res.message || 'Your login password has been updated.');
      resetAndClose();
    } catch (err) {
      showApiError(err, 'Password Update Failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={resetAndClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <KeyRound size={18} color={COLORS.navy} />
              <Text style={styles.title}>Change Account Password</Text>
            </View>
            <Pressable onPress={resetAndClose} hitSlop={10}>
              <X size={20} color={COLORS.muted} />
            </Pressable>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Current Password</Text>
            <View style={styles.inputWrap}>
              <TextInput
                style={styles.input}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                secureTextEntry={!showCurrent}
                placeholder="Enter current password"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
              />
              <Pressable onPress={() => setShowCurrent((v) => !v)} style={styles.eyeBtn}>
                {showCurrent ? <EyeOff size={18} color={COLORS.muted} /> : <Eye size={18} color={COLORS.muted} />}
              </Pressable>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>New Password (min 6 chars)</Text>
            <View style={styles.inputWrap}>
              <TextInput
                style={styles.input}
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry={!showNext}
                placeholder="Enter new password"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
              />
              <Pressable onPress={() => setShowNext((v) => !v)} style={styles.eyeBtn}>
                {showNext ? <EyeOff size={18} color={COLORS.muted} /> : <Eye size={18} color={COLORS.muted} />}
              </Pressable>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Confirm New Password</Text>
            <TextInput
              style={styles.plainInput}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showNext}
              placeholder="Re-enter new password"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.btnRow}>
            <PrimaryButton
              title="Cancel"
              variant="outline"
              onPress={resetAndClose}
              style={{ flex: 1 }}
            />
            <PrimaryButton
              title="Update Password"
              loading={saving}
              onPress={() => void handleSubmit()}
              style={{ flex: 1.3 }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
  },
  input: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  plainInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: COLORS.text,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 6,
    paddingBottom: 6,
  },
});
