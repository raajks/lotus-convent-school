import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  Bell,
  Mail,
  MapPin,
  Navigation,
  PhoneCall,
  Send,
} from 'lucide-react-native';
import { AppHeader, Badge, Card, PrimaryButton } from '@/components/AppUI';
import { OptionPicker } from '@/components/OptionPicker';
import { CLASS_LIST, COLORS, SCHOOL_INFO } from '@/constants/school';
import { publicApi, showApiError } from '@/services/api';
import type { PublicHomeData } from '@/types';

export default function SchoolInfoScreen() {
  const [homeData, setHomeData] = useState<PublicHomeData | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Enquiry Form State
  const [studentName, setStudentName] = useState('');
  const [applyingClass, setApplyingClass] = useState<string>('Nursery');
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [villageAddress, setVillageAddress] = useState('');
  const [previousSchool, setPreviousSchool] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const data = await publicApi.getHomeData();
      setHomeData(data);
    } catch {
      // Fall back quietly to static SCHOOL_INFO while keeping form functional
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSubmitEnquiry = async () => {
    if (!studentName.trim() || !parentName.trim() || !phone.trim() || !villageAddress.trim()) {
      Alert.alert('Missing Details', 'Please fill student name, parent name, mobile number, and address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await publicApi.submitEnquiry({
        studentName: studentName.trim(),
        applyingClass,
        parentName: parentName.trim(),
        phone: phone.trim(),
        villageAddress: villageAddress.trim(),
        previousSchool: previousSchool.trim() || undefined,
      });
      Alert.alert(
        'Enquiry Submitted',
        res.message || 'Thank you! Our admission desk in Bambawar will contact you shortly.'
      );
      setStudentName('');
      setParentName('');
      setPhone('');
      setVillageAddress('');
      setPreviousSchool('');
    } catch (err) {
      showApiError(err, 'Enquiry Submission Failed');
    } finally {
      setSubmitting(false);
    }
  };

  const openDirections = () => {
    const { lat, lng } = SCHOOL_INFO.coordinates;
    void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
  };

  return (
    <View style={styles.root}>
      <AppHeader
        title="School Info & Admissions"
        subtitle={SCHOOL_INFO.name}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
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
            <Badge label={`Admissions Open ${SCHOOL_INFO.academicYear} (Nursery – VIII)`} tone="gold" />
            <Text style={styles.heading}>{SCHOOL_INFO.name}</Text>
            <Text style={styles.tagline}>{SCHOOL_INFO.tagline}</Text>

            <View style={styles.infoRow}>
              <MapPin size={17} color={COLORS.navy} />
              <Text style={styles.infoText}>{SCHOOL_INFO.address}</Text>
            </View>

            <View style={styles.actionRow}>
              <Pressable
                onPress={() =>
                  void Linking.openURL(`tel:${SCHOOL_INFO.helpline.replace(/\s+/g, '')}`)
                }
                style={styles.contactBtn}
              >
                <PhoneCall size={16} color={COLORS.white} />
                <Text style={styles.contactBtnText}>Call Helpline</Text>
              </Pressable>
              <Pressable onPress={openDirections} style={styles.mapBtn}>
                <Navigation size={16} color={COLORS.navy} />
                <Text style={styles.mapBtnText}>Get Directions</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => void Linking.openURL(`mailto:${SCHOOL_INFO.officeEmail}`)}
              style={styles.emailRow}
            >
              <Mail size={14} color={COLORS.muted} />
              <Text style={styles.emailText}>{SCHOOL_INFO.officeEmail}</Text>
            </Pressable>

            {homeData?.stats ? (
              <View style={styles.statsRow}>
                <View style={styles.miniStat}>
                  <Text style={styles.miniNum}>{homeData.stats.students}+</Text>
                  <Text style={styles.miniLbl}>Students</Text>
                </View>
                <View style={styles.miniStat}>
                  <Text style={styles.miniNum}>{homeData.stats.teachers}+</Text>
                  <Text style={styles.miniLbl}>Faculty</Text>
                </View>
                <View style={styles.miniStat}>
                  <Text style={styles.miniNum}>{homeData.stats.villagesCovered}+</Text>
                  <Text style={styles.miniLbl}>Villages</Text>
                </View>
              </View>
            ) : null}
          </Card>

          <Card>
            <Text style={styles.sectionTitle}>Online Admission Enquiry</Text>
            <Text style={styles.sectionSub}>
              Submit details directly to the Principal & Admissions office CRM.
            </Text>

            <Text style={styles.label}>Student Full Name *</Text>
            <TextInput
              style={styles.input}
              value={studentName}
              onChangeText={setStudentName}
              placeholder="e.g. Aarav Sharma"
              placeholderTextColor="#94A3B8"
            />

            <View style={{ marginTop: 12 }}>
              <OptionPicker
                label="Class Applying For *"
                value={applyingClass}
                options={CLASS_LIST}
                onSelect={setApplyingClass}
              />
            </View>

            <Text style={[styles.label, { marginTop: 12 }]}>Father's / Mother's Name *</Text>
            <TextInput
              style={styles.input}
              value={parentName}
              onChangeText={setParentName}
              placeholder="e.g. Rajesh Sharma"
              placeholderTextColor="#94A3B8"
            />

            <Text style={[styles.label, { marginTop: 12 }]}>Mobile Number *</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="10-digit WhatsApp / Mobile number"
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
            />

            <Text style={[styles.label, { marginTop: 12 }]}>Village / Sector Address *</Text>
            <TextInput
              style={styles.input}
              value={villageAddress}
              onChangeText={setVillageAddress}
              placeholder="e.g. Bambawar, Dujana, Dadri, Badalpur"
              placeholderTextColor="#94A3B8"
            />

            <Text style={[styles.label, { marginTop: 12 }]}>Previous School (Optional)</Text>
            <TextInput
              style={styles.input}
              value={previousSchool}
              onChangeText={setPreviousSchool}
              placeholder="Leave blank for fresh Nursery admission"
              placeholderTextColor="#94A3B8"
            />

            <PrimaryButton
              title="Submit Admission Enquiry"
              onPress={() => void handleSubmitEnquiry()}
              loading={submitting}
              icon={<Send size={16} color={COLORS.white} />}
              style={{ marginTop: 16 }}
            />
          </Card>

          {homeData?.notices && homeData.notices.length > 0 ? (
            <Card>
              <View style={styles.noticeHeader}>
                <Bell size={16} color={COLORS.gold} />
                <Text style={styles.sectionTitle}>Latest School Notices</Text>
              </View>
              <View style={{ gap: 10, marginTop: 10 }}>
                {homeData.notices.slice(0, 4).map((notice) => (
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
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  contactBtnText: {
    color: COLORS.white,
    fontWeight: '700',
    fontSize: 13,
  },
  mapBtn: {
    flex: 1,
    backgroundColor: COLORS.blueSoft,
    borderRadius: 10,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  mapBtnText: {
    color: COLORS.navy,
    fontWeight: '700',
    fontSize: 13,
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  emailText: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  miniStat: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  miniNum: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navy,
  },
  miniLbl: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  sectionSub: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 5,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 44,
    fontSize: 14,
    color: COLORS.text,
  },
  noticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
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
  },
  noticeBody: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
});
