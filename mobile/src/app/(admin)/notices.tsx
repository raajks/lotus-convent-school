import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Pencil, PhoneCall, Plus, Trash2, X } from 'lucide-react-native';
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
import { ServiceLockedScreen } from '@/components/ServiceLockedScreen';
import {
  COLORS,
  ENQUIRY_STATUSES,
  NOTICE_CATEGORIES,
  TARGET_AUDIENCES,
} from '@/constants/school';
import { useMobileNotifications } from '@/context/MobileNotificationContext';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { useSystemControl } from '@/context/SystemControlContext';
import { adminApi, showApiError } from '@/services/api';
import type { EnquiryItem, EnquiryStatus, NoticeItem } from '@/types';

type TabMode = 'notices' | 'enquiries';

export default function AdminNoticesEnquiriesScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(admin)' });
  const { getModuleBlock, refreshControl } = useSystemControl();
  const { refreshNow } = useMobileNotifications();

  const [mode, setMode] = useState<TabMode>('notices');
  const [audienceFilter, setAudienceFilter] = useState<'ALL' | 'All' | 'Teachers' | 'StudentsParents'>('ALL');
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Create / Edit Notice Modal
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [editingNoticeId, setEditingNoticeId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<string>('General');
  const [targetAudience, setTargetAudience] = useState<string>('All');
  const [priority, setPriority] = useState<string>('Normal');
  const [eventDate, setEventDate] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [savingNotice, setSavingNotice] = useState(false);

  // Edit Enquiry Modal
  const [activeEnquiry, setActiveEnquiry] = useState<EnquiryItem | null>(null);
  const [enquiryStatus, setEnquiryStatus] = useState<EnquiryStatus>('New');
  const [enquiryNotes, setEnquiryNotes] = useState('');
  const [savingEnquiry, setSavingEnquiry] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      setError('');
      const [nSettled, eSettled] = await Promise.allSettled([
        adminApi.getNotices(),
        adminApi.getEnquiries(),
      ]);
      if (nSettled.status === 'fulfilled') setNotices(nSettled.value.notices);
      if (eSettled.status === 'fulfilled') setEnquiries(eSettled.value.enquiries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notices and enquiries');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const activeModuleBlock =
    mode === 'notices' ? getModuleBlock('noticesAndCms') : getModuleBlock('admissionsCrm');

  if (activeModuleBlock) {
    return <ServiceLockedScreen block={activeModuleBlock} onRetry={refreshControl} />;
  }

  const handlePublishNotice = async () => {
    if (!title.trim() || !content.trim()) {
      Alert.alert('Validation', 'Notice title and content are required.');
      return;
    }

    setSavingNotice(true);
    try {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        category,
        targetAudience,
        priority,
        isBroadcast: true,
        eventDate: eventDate.trim(),
        isPinned,
      };
      if (editingNoticeId) {
        await adminApi.updateNotice(editingNoticeId, payload);
      } else {
        await adminApi.createNotice(payload);
      }
      setShowNoticeModal(false);
      setEditingNoticeId(null);
      setTitle('');
      setContent('');
      setPriority('Normal');
      setEventDate('');
      setIsPinned(false);
      void refreshNow();
      void loadAll();
    } catch (err) {
      showApiError(err, 'Notice Publish Failed');
    } finally {
      setSavingNotice(false);
    }
  };

  const confirmDeleteNotice = (notice: NoticeItem) => {
    Alert.alert('Delete Notice', `Remove "${notice.title}" from the Website & ERP Apps?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await adminApi.deleteNotice(notice._id);
            void refreshNow();
            void loadAll();
          } catch (err) {
            showApiError(err, 'Delete Failed');
          }
        },
      },
    ]);
  };

  const openCreateNotice = () => {
    setEditingNoticeId(null);
    setTitle('');
    setContent('');
    setCategory('General');
    setTargetAudience('All');
    setPriority('Normal');
    setEventDate('');
    setIsPinned(false);
    setShowNoticeModal(true);
  };

  const openEditNotice = (n: NoticeItem) => {
    setEditingNoticeId(n._id);
    setTitle(n.title);
    setContent(n.content);
    setCategory(n.category);
    setTargetAudience(n.targetAudience);
    setPriority(n.priority || 'Normal');
    setEventDate(n.eventDate || '');
    setIsPinned(Boolean(n.isPinned));
    setShowNoticeModal(true);
  };

  const filteredNotices = notices.filter((n) => {
    if (audienceFilter === 'ALL') return true;
    if (audienceFilter === 'StudentsParents') {
      return n.targetAudience === 'Students' || n.targetAudience === 'Parents';
    }
    return n.targetAudience === audienceFilter;
  });

  const handleUpdateEnquiry = async () => {
    if (!activeEnquiry) return;
    setSavingEnquiry(true);
    try {
      await adminApi.updateEnquiry(activeEnquiry._id, {
        status: enquiryStatus,
        notes: enquiryNotes.trim(),
      });
      setActiveEnquiry(null);
      void loadAll();
    } catch (err) {
      showApiError(err, 'Update Failed');
    } finally {
      setSavingEnquiry(false);
    }
  };

  return (
    <View style={styles.root}>
      <AppHeader
        title="Notices & Enquiries"
        subtitle="Synced live with Website & Parent Apps"
        rightElement={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {mode === 'notices' ? (
              <Pressable onPress={openCreateNotice} style={styles.addBtn}>
                <Plus size={16} color={COLORS.navyDark} />
                <Text style={styles.addBtnText}>Post</Text>
              </Pressable>
            ) : null}
            <HeaderBellButton />
          </View>
        }
      />

      <View style={styles.segmentWrap}>
        <Pressable
          onPress={() => setMode('notices')}
          style={[styles.segmentTab, mode === 'notices' && styles.segmentActive]}
        >
          <Text style={[styles.segmentText, mode === 'notices' && styles.segmentTextActive]}>
            Notices ({notices.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMode('enquiries')}
          style={[styles.segmentTab, mode === 'enquiries' && styles.segmentActive]}
        >
          <Text style={[styles.segmentText, mode === 'enquiries' && styles.segmentTextActive]}>
            Admissions CRM ({enquiries.length})
          </Text>
        </Pressable>
      </View>

      {loading && notices.length === 0 && enquiries.length === 0 ? (
        <LoadingView />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadAll();
              }}
              colors={[COLORS.navy]}
            />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void loadAll()} /> : null}

          {mode === 'notices' ? (
            <>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                {(
                  [
                    { key: 'ALL', label: 'All' },
                    { key: 'All', label: 'School-Wide' },
                    { key: 'Teachers', label: 'Teachers Only' },
                    { key: 'StudentsParents', label: 'Students/Parents' },
                  ] as const
                ).map((f) => (
                  <Pressable
                    key={f.key}
                    onPress={() => setAudienceFilter(f.key)}
                    style={{
                      paddingHorizontal: 11,
                      paddingVertical: 6,
                      borderRadius: 9,
                      backgroundColor: audienceFilter === f.key ? COLORS.navy : COLORS.white,
                      borderWidth: 1,
                      borderColor: audienceFilter === f.key ? COLORS.navy : COLORS.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: audienceFilter === f.key ? COLORS.white : COLORS.navyDark,
                      }}
                    >
                      {f.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {filteredNotices.length === 0 ? (
                <EmptyState title="No notices posted" subtitle="Tap Post above to broadcast a circular." />
              ) : (
                filteredNotices.map((n) => (
                  <Card key={n._id} style={{ gap: 8 }}>
                    <View style={styles.rowBetween}>
                      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 }}>
                        <Badge label={n.category} tone="navy" />
                        <Badge
                          label={n.targetAudience === 'Teachers' ? 'Teachers Only' : n.targetAudience}
                          tone={n.targetAudience === 'Teachers' ? 'warning' : 'neutral'}
                        />
                        {n.priority === 'Urgent' ? <Badge label="Urgent" tone="danger" /> : null}
                        {n.isPinned ? <Badge label="Pinned" tone="gold" /> : null}
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <Pressable onPress={() => openEditNotice(n)} hitSlop={10}>
                          <Pencil size={16} color={COLORS.navy} />
                        </Pressable>
                        <Pressable onPress={() => confirmDeleteNotice(n)} hitSlop={10}>
                          <Trash2 size={17} color={COLORS.danger} />
                        </Pressable>
                      </View>
                    </View>
                    <Text style={styles.cardTitle}>{n.title}</Text>
                    <Text style={styles.cardBody}>{n.content}</Text>
                    {n.eventDate ? (
                      <Text style={styles.metaText}>Event / Date: {n.eventDate}</Text>
                    ) : null}
                  </Card>
                ))
              )}
            </>
          ) : enquiries.length === 0 ? (
            <EmptyState
              title="No admission enquiries yet"
              subtitle="Submissions from Website & Mobile Info screen arrive here."
            />
          ) : (
            enquiries.map((e) => (
              <Card key={e._id} style={{ gap: 8 }}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>
                    {e.studentName} ({e.applyingClass})
                  </Text>
                  <Badge
                    label={e.status}
                    tone={
                      e.status === 'Admitted'
                        ? 'success'
                        : e.status === 'New'
                        ? 'danger'
                        : 'gold'
                    }
                  />
                </View>
                <Text style={styles.metaText}>
                  Parent: {e.parentName} • {e.villageAddress}
                </Text>
                {e.previousSchool ? (
                  <Text style={styles.metaText}>Previous School: {e.previousSchool}</Text>
                ) : null}
                {e.notes ? <Text style={styles.notesText}>Notes: {e.notes}</Text> : null}

                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => void Linking.openURL(`tel:${e.phone.replace(/\s+/g, '')}`)}
                    style={styles.callChip}
                  >
                    <PhoneCall size={14} color={COLORS.navy} />
                    <Text style={styles.callChipText}>{e.phone}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      setActiveEnquiry(e);
                      setEnquiryStatus(e.status);
                      setEnquiryNotes(e.notes || '');
                    }}
                    style={styles.updateBtn}
                  >
                    <Text style={styles.updateBtnText}>Update Status</Text>
                  </Pressable>
                </View>
              </Card>
            ))
          )}
        </ScrollView>
      )}

      {/* Post Notice Modal */}
      <Modal
        visible={showNoticeModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowNoticeModal(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingNoticeId ? 'Edit School Notice' : 'Publish School Notice'}
              </Text>
              <Pressable onPress={() => setShowNoticeModal(false)} hitSlop={10}>
                <X size={20} color={COLORS.muted} />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled">
              <Text style={styles.label}>Title *</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Winter Timing & PTM Circular"
              />

              <Text style={[styles.label, { marginTop: 10 }]}>Content *</Text>
              <TextInput
                style={[styles.input, { minHeight: 90, textAlignVertical: 'top', paddingTop: 10 }]}
                value={content}
                onChangeText={setContent}
                placeholder="Enter full notice message..."
                multiline
              />

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                <OptionPicker
                  label="Category"
                  value={category}
                  options={NOTICE_CATEGORIES}
                  onSelect={setCategory}
                />
                <OptionPicker
                  label="Audience"
                  value={targetAudience}
                  options={TARGET_AUDIENCES}
                  onSelect={setTargetAudience}
                />
              </View>

              <View style={{ marginTop: 10 }}>
                <OptionPicker
                  label="Priority"
                  value={priority}
                  options={['Normal', 'Important', 'Urgent']}
                  onSelect={setPriority}
                />
              </View>

              <Text style={[styles.label, { marginTop: 10 }]}>Event Date (Optional)</Text>
              <TextInput
                style={styles.input}
                value={eventDate}
                onChangeText={setEventDate}
                placeholder="YYYY-MM-DD"
              />

              <View style={styles.switchRow}>
                <Text style={styles.switchLbl}>Pin to top of notice board</Text>
                <Switch value={isPinned} onValueChange={setIsPinned} />
              </View>

              <PrimaryButton
                title={editingNoticeId ? 'Update Notice' : 'Publish Notice'}
                onPress={() => void handlePublishNotice()}
                loading={savingNotice}
                style={{ marginTop: 12 }}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Update Enquiry Modal */}
      <Modal
        visible={Boolean(activeEnquiry)}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveEnquiry(null)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Admission Lead</Text>
              <Pressable onPress={() => setActiveEnquiry(null)} hitSlop={10}>
                <X size={20} color={COLORS.muted} />
              </Pressable>
            </View>
            <Text style={styles.metaText}>
              {activeEnquiry?.studentName} • {activeEnquiry?.applyingClass}
            </Text>

            <View style={{ marginTop: 12 }}>
              <OptionPicker
                label="Enquiry Status"
                value={enquiryStatus}
                options={ENQUIRY_STATUSES}
                onSelect={(val) => setEnquiryStatus(val as EnquiryStatus)}
              />
            </View>

            <Text style={[styles.label, { marginTop: 12 }]}>Counselor Notes</Text>
            <TextInput
              style={[styles.input, { minHeight: 80, textAlignVertical: 'top', paddingTop: 10 }]}
              value={enquiryNotes}
              onChangeText={setEnquiryNotes}
              placeholder="Follow-up call remarks or visit date..."
              multiline
            />

            <PrimaryButton
              title="Save Lead Status"
              onPress={() => void handleUpdateEnquiry()}
              loading={savingEnquiry}
              style={{ marginTop: 14 }}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  addBtn: {
    backgroundColor: COLORS.goldBright,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    padding: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  segmentTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: COLORS.background,
  },
  segmentActive: {
    backgroundColor: COLORS.navy,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  segmentTextActive: {
    color: COLORS.white,
  },
  scrollContent: {
    padding: 14,
    gap: 12,
    paddingBottom: 28,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.navyDark,
    flex: 1,
  },
  cardBody: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  metaText: {
    fontSize: 12,
    color: COLORS.muted,
  },
  notesText: {
    fontSize: 12,
    color: COLORS.navy,
    backgroundColor: COLORS.blueSoft,
    padding: 8,
    borderRadius: 8,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  callChip: {
    flex: 1,
    backgroundColor: COLORS.blueSoft,
    borderRadius: 10,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  callChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navy,
  },
  updateBtn: {
    flex: 1,
    backgroundColor: COLORS.navy,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  updateBtnText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '700',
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
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 44,
    fontSize: 13,
    color: COLORS.text,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  switchLbl: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
  },
});
