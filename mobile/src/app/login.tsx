import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { Eye, EyeOff, Lock, ShieldCheck, User as UserIcon } from 'lucide-react-native';
import { AppHeader, Card, ErrorBanner, PrimaryButton } from '@/components/AppUI';
import { COLORS, DEMO_ACCOUNTS, SCHOOL_INFO } from '@/constants/school';
import { getHomeRouteForRole, useAuth } from '@/context/AuthContext';
import { useSystemControl } from '@/context/SystemControlContext';
import { ServiceLockedScreen } from '@/components/ServiceLockedScreen';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const { getPortalBlock, refreshControl } = useSystemControl();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loginBlock = getPortalBlock('login');
  if (loginBlock) {
    return <ServiceLockedScreen block={loginBlock} onRetry={refreshControl} />;
  }

  const handleLogin = async (customId?: string, customPw?: string) => {
    const idVal = (customId ?? identifier).trim();
    const pwVal = customPw ?? password;

    if (!idVal || !pwVal) {
      setError('Please enter your Email / Admission No. / Employee ID and Password.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const user = await signIn(idVal, pwVal);
      router.replace(getHomeRouteForRole(user.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in. Please check credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      <AppHeader
        title="ERP Portal Login"
        subtitle={`${SCHOOL_INFO.name} • Bambawar`}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandStrip}>
            <Image
              source={require('../../assets/lcs-logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.brandName}>{SCHOOL_INFO.name}</Text>
              <Text style={styles.brandSub}>
                Unified Sign In for Principal, Teachers & Parents
              </Text>
            </View>
          </View>

          {error ? <ErrorBanner message={error} /> : null}

          <Card style={styles.formCard}>
            <Text style={styles.fieldLabel}>Email / Admission No. / Employee ID</Text>
            <View style={styles.inputRow}>
              <UserIcon size={18} color={COLORS.muted} />
              <TextInput
                style={styles.input}
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="e.g. LCS-2026-041 or email"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                returnKeyType="next"
              />
            </View>

            <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Password</Text>
            <View style={styles.inputRow}>
              <Lock size={18} color={COLORS.muted} />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={() => void handleLogin()}
              />
              <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={10}>
                {showPassword ? (
                  <EyeOff size={18} color={COLORS.muted} />
                ) : (
                  <Eye size={18} color={COLORS.muted} />
                )}
              </Pressable>
            </View>

            <PrimaryButton
              title="Sign In to Portal"
              onPress={() => void handleLogin()}
              loading={submitting}
              style={{ marginTop: 18 }}
            />
          </Card>

          <Card style={styles.demoCard}>
            <View style={styles.demoHeader}>
              <ShieldCheck size={16} color={COLORS.gold} />
              <Text style={styles.demoTitle}>Quick Demo Access</Text>
            </View>
            <Text style={styles.demoHint}>
              Tap any role below to fill credentials, or double-check and tap Sign In:
            </Text>
            <View style={styles.demoList}>
              {DEMO_ACCOUNTS.map((acc) => (
                <Pressable
                  key={acc.role}
                  onPress={() => {
                    setIdentifier(acc.identifier);
                    setPassword(acc.password);
                    setError('');
                  }}
                  style={({ pressed }) => [styles.demoPill, pressed && { opacity: 0.85 }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.demoRole}>{acc.label}</Text>
                    <Text style={styles.demoId}>{acc.identifier}</Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      setIdentifier(acc.identifier);
                      setPassword(acc.password);
                      void handleLogin(acc.identifier, acc.password);
                    }}
                    style={styles.quickGoBtn}
                  >
                    <Text style={styles.quickGoText}>Login</Text>
                  </Pressable>
                </Pressable>
              ))}
            </View>
          </Card>

          <Pressable
            onPress={() => router.push('/school-info')}
            style={styles.enquiryFooter}
          >
            <Text style={styles.enquiryFooterText}>
              Looking for campus details? <Text style={styles.enquiryFooterLink}>School Info & Map</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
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
    paddingBottom: 32,
  },
  brandStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  logo: {
    width: 54,
    height: 54,
    borderRadius: 27,
  },
  brandName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  brandSub: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
  },
  formCard: {
    padding: 18,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    paddingVertical: 10,
  },
  demoCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  demoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  demoTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  demoHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 10,
  },
  demoList: {
    gap: 8,
  },
  demoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: 11,
    borderWidth: 1,
    borderColor: '#FDE68A',
    gap: 10,
  },
  demoRole: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navyDark,
  },
  demoId: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
  quickGoBtn: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  quickGoText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
  },
  enquiryFooter: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  enquiryFooterText: {
    fontSize: 13,
    color: COLORS.muted,
  },
  enquiryFooterLink: {
    color: COLORS.navy,
    fontWeight: '800',
  },
});
