import React, { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { X } from 'lucide-react-native';
import { Badge, EmptyState, ErrorBanner, LoadingView } from '@/components/AppUI';
import { SoftBlueBackground, StudentTopBar } from '@/components/StudentThemeUI';
import { COLORS, GALLERY_CATEGORIES } from '@/constants/school';
import { usePortalBackHandler } from '@/hooks/usePortalBackHandler';
import { publicApi, resolveImageUrl } from '@/services/api';
import type { GalleryPhotoItem } from '@/types';

export default function StudentGalleryScreen() {
  usePortalBackHandler({ isHomeTab: false, homeRoute: '/(student)' });

  const [category, setCategory] = useState<string>('All');
  const [photos, setPhotos] = useState<GalleryPhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<GalleryPhotoItem | null>(null);

  const loadGallery = useCallback(async () => {
    try {
      setError('');
      const res = await publicApi.getGallery(category);
      setPhotos(res.photos);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load school gallery');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [category]);

  useEffect(() => {
    setLoading(true);
    void loadGallery();
  }, [loadGallery]);

  return (
    <SoftBlueBackground>
      <StudentTopBar title="Image Gallery" leftMode="back" rightMode="bell" />

      <View style={styles.catWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catScroll}>
          {GALLERY_CATEGORIES.map((cat) => {
            const active = cat === category;
            return (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.catChip, active && styles.catChipActive]}
              >
                <Text style={[styles.catText, active && styles.catTextActive]}>{cat}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading && photos.length === 0 ? (
        <LoadingView message="Loading campus gallery..." />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                void loadGallery();
              }}
              colors={[COLORS.royalBlue]}
            />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void loadGallery()} /> : null}

          {photos.length === 0 ? (
            <EmptyState
              title="No photos in this category"
              subtitle="Photos uploaded from the School Admin ERP appear here."
            />
          ) : (
            <View style={styles.grid}>
              {photos.map((photo) => (
                <Pressable
                  key={photo._id}
                  onPress={() => setSelected(photo)}
                  style={({ pressed }) => [styles.photoCard, pressed && { opacity: 0.85 }]}
                >
                  <Image
                    source={{ uri: resolveImageUrl(photo.imageUrl) }}
                    style={styles.thumb}
                    resizeMode="cover"
                  />
                  <View style={styles.photoMeta}>
                    <Text style={styles.photoTitle} numberOfLines={1}>
                      {photo.title}
                    </Text>
                    <Text style={styles.photoCat} numberOfLines={1}>
                      {photo.category}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      <Modal
        visible={Boolean(selected)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalTop}>
              <Badge label={selected?.category || 'Campus'} tone="navy" />
              <Pressable onPress={() => setSelected(null)} hitSlop={10}>
                <X size={20} color={COLORS.muted} />
              </Pressable>
            </View>
            {selected ? (
              <>
                <Image
                  source={{ uri: resolveImageUrl(selected.imageUrl) }}
                  style={styles.fullImage}
                  resizeMode="cover"
                />
                <Text style={styles.modalTitle}>{selected.title}</Text>
                {selected.description ? (
                  <Text style={styles.modalDesc}>{selected.description}</Text>
                ) : null}
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </SoftBlueBackground>
  );
}

const styles = StyleSheet.create({
  catWrap: {
    paddingVertical: 6,
  },
  catScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  catChip: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#E2E9FA',
  },
  catChipActive: {
    backgroundColor: COLORS.royalBlue,
    borderColor: COLORS.royalBlue,
  },
  catText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  catTextActive: {
    color: COLORS.white,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 28,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  photoCard: {
    width: '48%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5EDFC',
    shadowColor: COLORS.navyDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  thumb: {
    width: '100%',
    height: 124,
    backgroundColor: '#DBEAFE',
  },
  photoMeta: {
    padding: 10,
    gap: 2,
  },
  photoTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.navyDark,
  },
  photoCat: {
    fontSize: 11,
    color: COLORS.muted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 33, 82, 0.72)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 16,
    gap: 10,
  },
  modalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fullImage: {
    width: '100%',
    height: 240,
    borderRadius: 14,
    backgroundColor: '#DBEAFE',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  modalDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
});
