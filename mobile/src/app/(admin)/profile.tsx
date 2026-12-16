import React from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Globe, Info, LogOut, MapPin, PhoneCall, ShieldCheck } from 'lucide-react-native';
import { AppHeader, Badge, Card, PrimaryButton } from '@/components/AppUI';
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { API_BASE_URL } from '@/services/api';

export default function AdminProfileScreen() {
  const { user, signOut } = useAuth();
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(admin)' });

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
        <Card style={styles.profileCard}>
          <Image
            source={require('../../../assets/lcs-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.userName}>{user?.name || 'Principal Office'}</Text>
          <Text style={styles.userMeta}>{user?.designation || 'Principal / Super Admin'}</Text>
          <Badge label="Role: Admin" tone="navy" />
          <View style={styles.infoGrid}>
            <InfoRow label="Email" value={user?.email || SCHOOL_INFO.officeEmail} />
            <InfoRow label="Login ID" value={user?.loginId || '-'} />
            <InfoRow label="Academic Session" value={SCHOOL_INFO.academicYear} />
          </View>
        </Card>

        <Card style={{ gap: 10 }}>
          <View style={styles.titleRow}>
            <ShieldCheck size={17} color={COLORS.navy} />
            <Text style={styles.sectionTitle}>Campus & Sync Status</Text>
          </View>
          <View style={styles.metaRow}>
            <MapPin size={15} color={COLORS.muted} />
            <Text style={styles.metaText}>{SCHOOL_INFO.address}</Text>
          </View>
          <View style={styles.metaRow}>
            <PhoneCall size={15} color={COLORS.muted} />
            <Text style={styles.metaText}>Helpline: {SCHOOL_INFO.helpline}</Text>
          </View>
          <View style={styles.metaRow}>
            <Globe size={15} color={COLORS.muted} />
            <Text style={styles.metaText}>Live API: {API_BASE_URL}</Text>
          </View>
        </Card>

        <Card style={styles.noteCard}>
          <View style={styles.titleRow}>
            <Info size={16} color={COLORS.warning} />
            <Text style={styles.noteTitle}>Password & Security Note</Text>
          </View>
          <Text style={styles.noteText}>
            Your login session uses encrypted JWT storage. Self-service password updates are managed
            through the school ERP administrator credentials config.
          </Text>
        </Card>

        <PrimaryButton
          title="Sign Out"
          variant="danger"
          onPress={confirmLogout}
          icon={<LogOut size={17} color={COLORS.white} />}
        />
      </ScrollView>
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
  noteCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    gap: 6,
  },
  noteTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.warning,
  },
  noteText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
});
