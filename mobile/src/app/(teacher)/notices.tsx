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
import { router } from 'expo-router';
import { Bell, Megaphone, Plus, Trash2, X } from 'lucide-react-native';
import {
  AppHeader,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  HeaderBellButton,
  LoadingView,
  PrimaryButton,
} from '@/components/AppUI';
import { OptionPicker } from '@/components/OptionPicker';
import { CLASS_LIST, COLORS, SCHOOL_INFO, SECTIONS } from '@/constants/school';
import { useMobileNotifications } from '@/context/MobileNotificationContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { showApiError, teacherApi } from '@/services/api';
import type { NoticeItem } from '@/types';

const TEACHER_AUDIENCES = ['Students', 'Parents', 'All'] as const;
const PRIORITIES = ['Normal', 'Important', 'Urgent'] as const;
const CLASS_OPTIONS = ['All Classes', ...CLASS_LIST.flatMap((c) => SECTIONS.map((s) => `${c}-${s}`))];

export default function TeacherNoticesScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(teacher)' });
  const { refreshNow } = useMobileNotifications();

  const [tab, setTab] = useState<'faculty' | 'students'>('faculty');
  const [facultyNotices, setFacultyNotices] = useState<NoticeItem[]>([]);
  const [studentNotices, setStudentNotices] = useState<NoticeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [composeOpen, setComposeOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] = useState<'Students' | 'Parents' | 'All'>('Students');
  const [targetClass, setTargetClass] = useState('All Classes');
  const [priority, setPriority] = useState<'Normal' | 'Important' | 'Urgent'>('Normal');
  const [sending, setSending] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setError('');
      const res = await teacherApi.getNotices();
      setFacultyNotices(res.facultyNotices || []);
      setStudentNotices(res.studentNotices || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notice board');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSend = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Validation', 'Please enter notice title and message.');
      return;
    }
    setSending(true);
    try {
      await teacherApi.postNotice({
        title: title.trim(),
        content: content.trim(),
        targetAudience: audience,
        priority,
        targetClass: targetClass === 'All Classes' ? '' : targetClass,
      });
      setComposeOpen(false);
      setTitle('');
      setContent('');
      void refreshNow();
      void loadData();
      Alert.alert('Sent', 'Live notification sent to students and parents.');
    } catch (err) {
      showApiError(err, 'Send Failed');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = (n: NoticeItem) => {
    Alert.alert('Delete Message', `Remove "${n.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          void teacherApi
            .deleteNotice(n._id)
            .then(() => {
              void refreshNow();
              void loadData();
            })
            .catch((err) => showApiError(err, 'Delete Failed'));
        },
      },
    ]);
  };

  const activeList = tab === 'faculty' ? facultyNotices : studentNotices;

  return (
    <View style={styles.root}>
      <AppHeader
        title="Notice Board"
        subtitle={`${SCHOOL_INFO.name} • Separated Alerts`}
        onBack={() => router.navigate('/(teacher)')}
        rightElement={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable onPress={() => setComposeOpen(true)} style={styles.postBtn}>
              <Plus size={14} color={COLORS.navyDark} />
              <Text style={styles.postBtnText}>Message</Text>
            </Pressable>
            <HeaderBellButton />
          </View>
        }
      />

      <View style={styles.tabBar}>
        <Pressable
          onPress={() => setTab('faculty')}
          style={[styles.tabPill, tab === 'faculty' && styles.tabPillActive]}
        >
          <Bell size={14} color={tab === 'faculty' ? COLORS.white : COLORS.navy} />
          <Text style={[styles.tabTxt, tab === 'faculty' && styles.tabTxtActive]}>
            From Principal ({facultyNotices.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('students')}
          style={[styles.tabPill, tab === 'students' && styles.tabPillActive]}
        >
          <Megaphone size={14} color={tab === 'students' ? COLORS.white : COLORS.navy} />
          <Text style={[styles.tabTxt, tab === 'students' && styles.tabTxtActive]}>
            Student Msgs ({studentNotices.length})
          </Text>
        </Pressable>
      </View>

      {loading && activeList.length === 0 ? (
        <LoadingView message="Loading Notice Board..." />
      ) : (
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

          {activeList.length === 0 ? (
            <EmptyState
              title={tab === 'faculty' ? 'No faculty notices yet' : 'No student messages yet'}
              subtitle={
                tab === 'faculty'
                  ? 'Principal circulars for teachers appear here in real time.'
                  : 'Tap Message above to send an instant notice to students and parents.'
              }
            />
          ) : (
            activeList.map((n) => (
              <Card key={n._id} style={{ gap: 8 }}>
                <View style={styles.rowBetween}>
                  <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 }}>
                    <Badge
                      label={n.targetAudience === 'Teachers' ? 'Teachers Only' : n.targetAudience}
                      tone={n.targetAudience === 'Teachers' ? 'warning' : 'navy'}
                    />
                    {n.targetClass ? <Badge label={n.targetClass} tone="gold" /> : null}
                    {n.priority === 'Urgent' ? <Badge label="Urgent" tone="danger" /> : null}
                  </View>
                  {tab === 'students' ? (
                    <Pressable onPress={() => handleDelete(n)} hitSlop={10}>
                      <Trash2 size={16} color={COLORS.danger} />
                    </Pressable>
                  ) : null}
                </View>
                <Text style={styles.noticeTitle}>{n.title}</Text>
                <Text style={styles.noticeBody}>{n.content}</Text>
                <Text style={styles.metaText}>
                  {n.createdBy || 'Principal Office'}
                  {n.createdAt
                    ? ` • ${new Date(n.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}`
                    : ''}
                </Text>
              </Card>
            ))
          )}
        </ScrollView>
      )}

      <Modal visible={composeOpen} transparent animationType="slide" onRequestClose={() => setComposeOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Message Students / Parents</Text>
              <Pressable onPress={() => setComposeOpen(false)} hitSlop={10}>
                <X size={20} color={COLORS.muted} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 11, paddingBottom: 14 }}>
              <OptionPicker
                label="Audience"
                value={audience}
                options={TEACHER_AUDIENCES}
                onSelect={(v) => setAudience(v as 'Students' | 'Parents' | 'All')}
              />
              <OptionPicker label="Class Scope" value={targetClass} options={CLASS_OPTIONS} onSelect={setTargetClass} />
              <OptionPicker
                label="Priority"
                value={priority}
                options={PRIORITIES}
                onSelect={(v) => setPriority(v as 'Normal' | 'Important' | 'Urgent')}
              />
              <Text style={styles.lbl}>Message Title *</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g., Lab Notebook Check Tomorrow"
              />
              <Text style={styles.lbl}>Message Content *</Text>
              <TextInput
                style={[styles.input, { height: 96, textAlignVertical: 'top', paddingTop: 10 }]}
                multiline
                value={content}
                onChangeText={setContent}
                placeholder="Write instructions for students and parents..."
              />
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                <PrimaryButton title="Cancel" variant="outline" onPress={() => setComposeOpen(false)} style={{ flex: 1 }} />
                <PrimaryButton title="Send Live Alert" loading={sending} onPress={() => void handleSend()} style={{ flex: 1.4 }} />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  postBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.goldBright,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  postBtnText: { fontSize: 12, fontWeight: '800', color: COLORS.navyDark },
  tabBar: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: COLORS.white,
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.background,
  },
  tabPillActive: { backgroundColor: COLORS.navy },
  tabTxt: { fontSize: 12, fontWeight: '700', color: COLORS.navyDark },
  tabTxtActive: { color: COLORS.white },
  scrollContent: { padding: 16, gap: 12, paddingBottom: 28 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  noticeTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navyDark },
  noticeBody: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  metaText: { fontSize: 11, color: COLORS.muted },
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
  lbl: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  input: {
    height: 42,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    backgroundColor: COLORS.white,
    fontSize: 13,
    color: COLORS.text,
  },
});
