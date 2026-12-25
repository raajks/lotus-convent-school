import React, { useCallback, useEffect, useState } from 'react';
import {
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  Navigation,
  PhoneCall,
} from 'lucide-react-native';
import { AppHeader, Badge, Card, PrimaryButton } from '@/components/AppUI';
import { COLORS, SCHOOL_INFO } from '@/constants/school';
import { publicApi } from '@/services/api';
import type { PublicHomeData } from '@/types';

const WEBSITE_ADMISSIONS_URL = 'https://lotusconventschool.vercel.app/admissions';

export default function SchoolInfoScreen() {
  const [homeData, setHomeData] = useState<PublicHomeData | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const data = await publicApi.getHomeData();
      setHomeData(data);
    } catch {
      // Keep static campus info if offline
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openDirections = () => {
    const { lat, lng } = SCHOOL_INFO.coordinates;
    void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
  };

  return (
    <View style={styles.root}>
      <AppHeader
        title="School Info & Notices"
        subtitle={`${SCHOOL_INFO.name} • Greater Noida`}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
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
        <Card>
          <Badge label={`Admissions Open ${SCHOOL_INFO.academicYear} (Nursery – Class 8)`} tone="gold" />
          <Text style={styles.heading}>{SCHOOL_INFO.name}</Text>
          <Text style={styles.tagline}>{SCHOOL_INFO.tagline}</Text>

          <View style={styles.infoRow}>
            <MapPin size={16} color={COLORS.navy} style={{ marginTop: 2 }} />
            <Text style={styles.infoText}>{SCHOOL_INFO.address}</Text>
          </View>

          <View style={styles.infoRow}>
            <Mail size={16} color={COLORS.navy} />
            <Text style={styles.infoText}>{SCHOOL_INFO.officeEmail}</Text>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              onPress={() => void Linking.openURL(`tel:${SCHOOL_INFO.helpline.replace(/\s+/g, '')}`)}
              style={styles.contactBtn}
            >
              <PhoneCall size={15} color={COLORS.white} />
              <Text style={styles.contactBtnText}>Call Helpline</Text>
            </Pressable>
            <Pressable
              onPress={openDirections}
              style={[styles.contactBtn, { backgroundColor: COLORS.gold }]}
            >
              <Navigation size={15} color={COLORS.white} />
              <Text style={styles.contactBtnText}>Get Directions</Text>
            </Pressable>
          </View>
        </Card>

        <Card style={styles.webAdmissionCard}>
          <View style={styles.noticeHeader}>
            <Globe size={18} color={COLORS.navy} />
            <Text style={styles.sectionTitle}>Online Admission Enquiry (Website)</Text>
          </View>
          <Text style={styles.webHint}>
            New admission enquiries are submitted exclusively through our official school website so new parents can apply easily before joining the mobile app.
          </Text>
          <PrimaryButton
            title="Apply on School Website"
            onPress={() => void Linking.openURL(WEBSITE_ADMISSIONS_URL)}
            icon={<ExternalLink size={16} color={COLORS.white} />}
            style={{ marginTop: 12 }}
          />
        </Card>

        {homeData?.notices && homeData.notices.length > 0 ? (
          <Card>
            <View style={styles.noticeHeader}>
              <Bell size={16} color={COLORS.gold} />
              <Text style={styles.sectionTitle}>Latest School Notices</Text>
            </View>
            <View style={{ gap: 10, marginTop: 10 }}>
              {homeData.notices.slice(0, 6).map((notice) => (
                <View key={notice._id} style={styles.noticeItem}>
                  <View style={styles.noticeTop}>
                    <Badge label={notice.category} tone="navy" />
                    {notice.eventDate ? (
                      <Text style={styles.noticeDate}>{notice.eventDate}</Text>
                    ) : null}
                  </View>
                  <Text style={styles.noticeTitle}>{notice.title}</Text>
                  <Text style={styles.noticeBody}>{notice.content}</Text>
                </View>
              ))}
            </View>
          </Card>
        ) : null}
      </ScrollView>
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
  heading: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navyDark,
    marginTop: 10,
  },
  tagline: {
    fontSize: 13,
    color: COLORS.gold,
    fontWeight: '700',
    marginTop: 2,
  },
  infoRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    alignItems: 'flex-start',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  contactBtn: {
    flex: 1,
    height: 42,
    borderRadius: 11,
    backgroundColor: COLORS.navy,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  contactBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  webAdmissionCard: {
    backgroundColor: COLORS.blueSoft,
    borderColor: '#BFDBFE',
  },
  webHint: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginTop: 8,
  },
  noticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  noticeItem: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noticeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  noticeDate: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 6,
  },
  noticeBody: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 3,
    lineHeight: 18,
  },
});
