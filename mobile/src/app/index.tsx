import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowRight,
  Building2,
  GraduationCap,
  LogIn,
  MapPin,
  PhoneCall,
  ShieldCheck,
} from 'lucide-react-native';
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import { getHomeRouteForRole, useAuth } from '@/context/AuthContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';

export default function WelcomeScreen() {
  const { user, isLoading } = useAuth();

  usePortalBackHandler({ isHomeTab: true, confirmExit: true });

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(getHomeRouteForRole(user.role));
    }
  }, [isLoading, user]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroBanner}>
          <View style={styles.pillRow}>
            <View style={styles.sessionPill}>
              <Text style={styles.sessionPillText}>SESSION {SCHOOL_INFO.academicYear} OPEN</Text>
            </View>
            <View style={styles.classPill}>
              <Text style={styles.classPillText}>NURSERY – CLASS VIII</Text>
            </View>
          </View>

          <View style={styles.logoFrame}>
            <Image
              source={require('../../assets/lcs-logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.schoolTitle}>{SCHOOL_INFO.name}</Text>
          <Text style={styles.tagline}>{SCHOOL_INFO.tagline}</Text>

          <View style={styles.addressRow}>
            <MapPin size={14} color={COLORS.goldBright} />
            <Text style={styles.addressText}>{SCHOOL_INFO.shortAddress}</Text>
          </View>
        </View>

        <View style={styles.body}>
          {isLoading ? (
            <View style={styles.authLoaderBox}>
              <ActivityIndicator size="large" color={COLORS.navy} />
              <Text style={styles.authLoaderText}>Restoring your ERP session...</Text>
            </View>
          ) : user ? (
            <Pressable
              onPress={() => router.replace(getHomeRouteForRole(user.role))}
              style={({ pressed }) => [styles.primaryCta, pressed && { opacity: 0.9 }]}
            >
              <ShieldCheck size={20} color={COLORS.white} />
              <Text style={styles.primaryCtaText}>Continue as {user.name}</Text>
              <ArrowRight size={18} color={COLORS.white} />
            </Pressable>
          ) : (
            <View style={styles.ctaStack}>
              <Pressable
                onPress={() => router.push('/login')}
                style={({ pressed }) => [styles.primaryCta, pressed && { opacity: 0.9 }]}
              >
                <LogIn size={20} color={COLORS.white} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.primaryCtaText}>ERP Portal Login</Text>
                  <Text style={styles.primaryCtaSub}>
                    Admin, Teacher, Student & Parent Access
                  </Text>
                </View>
                <ArrowRight size={18} color={COLORS.white} />
              </Pressable>

              <Pressable
                onPress={() => router.push('/school-info')}
                style={({ pressed }) => [styles.secondaryCta, pressed && { opacity: 0.9 }]}
              >
                <Building2 size={20} color={COLORS.navy} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.secondaryCtaText}>School Info & Admission Enquiry</Text>
                  <Text style={styles.secondaryCtaSub}>
                    Campus location, notices & 2026-27 online enquiry
                  </Text>
                </View>
                <ArrowRight size={18} color={COLORS.navy} />
              </Pressable>
            </View>
          )}

          <View style={styles.featureGrid}>
            <View style={styles.featureCard}>
              <GraduationCap size={20} color={COLORS.navy} />
              <Text style={styles.featureTitle}>Student & Parent</Text>
              <Text style={styles.featureDesc}>
                Fee receipts, attendance, homework, exam results & behaviour reports
              </Text>
            </View>
            <View style={styles.featureCard}>
              <ShieldCheck size={20} color={COLORS.gold} />
              <Text style={styles.featureTitle}>Staff & Principal</Text>
              <Text style={styles.featureDesc}>
                1-tap attendance, marks entry, fee collection & notice circulars
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => void Linking.openURL(`tel:${SCHOOL_INFO.helpline.replace(/\s+/g, '')}`)}
            style={styles.helplineBar}
          >
            <PhoneCall size={17} color={COLORS.navy} />
            <Text style={styles.helplineText}>
              Admission Helpline: <Text style={styles.helplineNum}>{SCHOOL_INFO.helpline}</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroBanner: {
    backgroundColor: COLORS.navyDark,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    alignItems: 'center',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.goldBright,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  sessionPill: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  sessionPillText: {
    color: COLORS.goldBright,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  classPill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  classPillText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  logoFrame: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: COLORS.white,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
  logo: {
    width: 96,
    height: 96,
  },
  schoolTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 14,
    textAlign: 'center',
  },
  tagline: {
    fontSize: 13,
    color: '#FDE68A',
    marginTop: 4,
    textAlign: 'center',
    fontWeight: '600',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingHorizontal: 12,
  },
  addressText: {
    fontSize: 12,
    color: '#CBD5E1',
    textAlign: 'center',
    flexShrink: 1,
  },
  body: {
    padding: 18,
    gap: 16,
  },
  authLoaderBox: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  authLoaderText: {
    fontSize: 14,
    color: COLORS.muted,
    fontWeight: '600',
  },
  ctaStack: {
    gap: 12,
  },
  primaryCta: {
    backgroundColor: COLORS.navy,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryCtaText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
  },
  primaryCtaSub: {
    color: '#DBEAFE',
    fontSize: 12,
    marginTop: 2,
  },
  secondaryCta: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.navy,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  secondaryCtaText: {
    color: COLORS.navyDark,
    fontSize: 15,
    fontWeight: '800',
  },
  secondaryCtaSub: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 2,
  },
  featureGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  featureCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  featureTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
  },
  featureDesc: {
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 16,
  },
  helplineBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.goldSoft,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  helplineText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.navyDark,
  },
  helplineNum: {
    fontWeight: '800',
    color: COLORS.navy,
  },
});
