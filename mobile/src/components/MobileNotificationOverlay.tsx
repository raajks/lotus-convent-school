import React, { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, CheckCheck, Megaphone, Pin, Radio, UserPlus, X } from 'lucide-react-native';
import { Badge } from '@/components/AppUI';
import { COLORS } from '@/constants/school';
import { useAuth } from '@/context/AuthContext';
import { useMobileNotifications } from '@/context/MobileNotificationContext';

export function MobileNotificationOverlay() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const {
    notices,
    newEnquiries,
    unreadCount,
    bellOpen,
    openBell,
    closeBell,
    markAllRead,
    liveAlert,
    dismissLiveAlert,
  } = useMobileNotifications();

  const slideY = useRef(new Animated.Value(-160)).current;

  useEffect(() => {
    Animated.spring(slideY, {
      toValue: liveAlert ? 0 : -180,
      useNativeDriver: true,
      damping: 18,
      stiffness: 170,
    }).start();
  }, [liveAlert, slideY]);

  const openRoleNoticeBoard = () => {
    closeBell();
    if (!user) return;
    if (user.role === 'admin') router.navigate('/(admin)/notices');
    else if (user.role === 'director') router.navigate('/(director)/activity');
    else if (user.role === 'teacher') router.navigate('/(teacher)/notices');
    else router.navigate('/(student)/notifications');
  };

  return (
    <>
      {/* Live Real-Time Toast Banner whenever a new Principal / Teacher notification arrives */}
      {liveAlert && user ? (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.toastWrap,
            { top: insets.top + 8, transform: [{ translateY: slideY }] },
          ]}
        >
          <Pressable
            onPress={() => {
              dismissLiveAlert();
              openBell();
            }}
            style={styles.toastCard}
          >
            <View style={styles.toastIcon}>
              <Megaphone size={18} color="#FDE68A" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.toastBadge}>
                LIVE • {liveAlert.senderRole === 'teacher' ? 'From Teacher' : 'From Principal'} (
                {liveAlert.targetAudience === 'Teachers' ? 'Teachers Only' : liveAlert.targetAudience})
              </Text>
              <Text style={styles.toastTitle} numberOfLines={1}>
                {liveAlert.title}
              </Text>
              <Text style={styles.toastBody} numberOfLines={2}>
                {liveAlert.content}
              </Text>
            </View>
            <Pressable onPress={dismissLiveAlert} hitSlop={10}>
              <X size={16} color="#CBD5E1" />
            </Pressable>
          </Pressable>
        </Animated.View>
      ) : null}

      {/* Top Bell Latest Notifications Drawer Modal */}
      <Modal visible={bellOpen} transparent animationType="slide" onRequestClose={closeBell}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { paddingBottom: Math.max(18, insets.bottom + 10) }]}>
            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                <View style={styles.headerBellCircle}>
                  <Bell size={18} color={COLORS.navy} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.modalTitle}>Latest Notifications</Text>
                    <Radio size={13} color={COLORS.success} />
                  </View>
                  <Text style={styles.modalSub}>
                    Real-time alerts from Principal &amp; Teachers
                  </Text>
                </View>
              </View>
              <Pressable onPress={closeBell} hitSlop={10}>
                <X size={21} color={COLORS.muted} />
              </Pressable>
            </View>

            <View style={styles.actionStrip}>
              <Text style={styles.unreadLbl}>
                {unreadCount > 0 ? `${unreadCount} Unread Alert${unreadCount > 1 ? 's' : ''}` : 'All Caught Up'}
              </Text>
              {unreadCount > 0 ? (
                <Pressable onPress={markAllRead} style={styles.readAllBtn}>
                  <CheckCheck size={14} color={COLORS.navy} />
                  <Text style={styles.readAllTxt}>Mark All Read</Text>
                </Pressable>
              ) : null}
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.feedList}>
              {newEnquiries.length > 0 ? (
                <View style={styles.enqGroup}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <UserPlus size={14} color={COLORS.danger} />
                    <Text style={styles.enqGroupTitle}>
                      New Admission Enquiries ({newEnquiries.length})
                    </Text>
                  </View>
                  {newEnquiries.slice(0, 3).map((enq) => (
                    <Pressable key={enq._id} onPress={openRoleNoticeBoard} style={styles.enqCard}>
                      <Text style={styles.nTitle}>
                        {enq.studentName} ({enq.applyingClass})
                      </Text>
                      <Text style={styles.nMeta}>
                        Parent: {enq.parentName} • {enq.phone}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {notices.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTxt}>No notifications available yet.</Text>
                </View>
              ) : (
                notices.map((n) => (
                  <View key={n._id} style={styles.nCard}>
                    <View style={styles.badgeRow}>
                      <Badge
                        label={n.senderRole === 'teacher' ? 'From Teacher' : 'From Principal'}
                        tone={n.senderRole === 'teacher' ? 'gold' : 'navy'}
                      />
                      <Badge
                        label={n.targetAudience === 'Teachers' ? 'Teachers Only' : n.targetAudience}
                        tone={n.targetAudience === 'Teachers' ? 'warning' : 'neutral'}
                      />
                      {n.priority === 'Urgent' ? <Badge label="Urgent" tone="danger" /> : null}
                      {n.isPinned ? (
                        <View style={styles.pinPill}>
                          <Pin size={10} color={COLORS.danger} />
                          <Text style={styles.pinTxt}>Pinned</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.nTitle}>{n.title}</Text>
                    <Text style={styles.nBody}>{n.content}</Text>
                    <Text style={styles.nMeta}>
                      By {n.createdBy || 'Principal Office'}
                      {n.createdAt
                        ? ` • ${new Date(n.createdAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}`
                        : ''}
                    </Text>
                  </View>
                ))
              )}
            </ScrollView>

            <Pressable onPress={openRoleNoticeBoard} style={styles.fullPageBtn}>
              <Text style={styles.fullPageBtnTxt}>Open Full Notice Board Page</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  toastWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 1200,
  },
  toastCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: COLORS.navyDark,
    borderWidth: 1.5,
    borderColor: COLORS.goldBright,
    borderRadius: 16,
    padding: 13,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 12,
  },
  toastIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FDE68A',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  toastTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 2,
  },
  toastBody: {
    fontSize: 11,
    color: '#E2E8F0',
    marginTop: 2,
    lineHeight: 15,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '86%',
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerBellCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  modalSub: {
    fontSize: 11,
    color: COLORS.muted,
  },
  actionStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  unreadLbl: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  readAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.blueSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  readAllTxt: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.navy,
  },
  feedList: {
    gap: 10,
    paddingBottom: 12,
  },
  enqGroup: {
    backgroundColor: COLORS.dangerBg,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  enqGroupTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.danger,
  },
  enqCard: {
    backgroundColor: COLORS.white,
    borderRadius: 10,
    padding: 9,
  },
  emptyBox: {
    padding: 28,
    alignItems: 'center',
  },
  emptyTxt: {
    fontSize: 13,
    color: COLORS.muted,
    fontWeight: '600',
  },
  nCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 5,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  pinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  pinTxt: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.danger,
  },
  nTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  nBody: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  nMeta: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },
  fullPageBtn: {
    marginTop: 10,
    backgroundColor: COLORS.navy,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  fullPageBtnTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.white,
  },
});
