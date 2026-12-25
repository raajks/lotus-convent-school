import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Trash2 } from 'lucide-react-native';
import { COLORS } from '@/constants/school';
import { resolveImageUrl } from '@/services/api';

export async function pickProfilePhotoDataUrl(): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    Alert.alert(
      'Permission Required',
      'Please allow Photo Library access in settings to upload a profile picture.'
    );
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.45,
    base64: true,
  });

  if (result.canceled || !result.assets?.[0]) {
    return null;
  }

  const asset = result.assets[0];
  if (!asset.base64) {
    Alert.alert('Upload Failed', 'Unable to encode selected image. Please pick another photo.');
    return null;
  }

  const mime = asset.mimeType && asset.mimeType.startsWith('image/') ? asset.mimeType : 'image/jpeg';
  const dataUrl = `data:${mime};base64,${asset.base64}`;
  if (dataUrl.length > 1400000) {
    Alert.alert(
      'Image Too Large',
      'Please choose a smaller/cropped portrait photo (under 1 MB).'
    );
    return null;
  }
  return dataUrl;
}

export function AvatarCircle({
  name,
  photo,
  size = 46,
  backgroundColor = COLORS.navy,
  textColor = COLORS.white,
  borderColor = 'rgba(245, 158, 11, 0.55)',
  style,
}: {
  name?: string;
  photo?: string | null;
  size?: number;
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photo]);

  const resolved = photo ? resolveImageUrl(photo) : '';
  const initials = (name || 'LS')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <View
      style={[
        styles.wrap,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor,
          borderColor,
        },
        style,
      ]}
    >
      {resolved && !failed ? (
        <Image
          source={{ uri: resolved }}
          onError={() => setFailed(true)}
          style={{ width: size - 4, height: size - 4, borderRadius: (size - 4) / 2 }}
        />
      ) : (
        <Text
          style={{
            color: textColor,
            fontSize: Math.max(11, Math.round(size * 0.34)),
            fontWeight: '800',
          }}
        >
          {initials || 'LS'}
        </Text>
      )}
    </View>
  );
}

export function ProfilePhotoEditorRow({
  name,
  photo,
  busy = false,
  onPick,
  onRemove,
  label = 'Profile Picture',
}: {
  name: string;
  photo?: string | null;
  busy?: boolean;
  onPick: () => void;
  onRemove?: () => void;
  label?: string;
}) {
  return (
    <View style={styles.editorCard}>
      <AvatarCircle name={name} photo={photo} size={62} />
      <View style={{ flex: 1 }}>
        <Text style={styles.editorTitle}>{label}</Text>
        <Text style={styles.editorSub}>Square portrait synced to Web ERP & Mobile App</Text>
        <View style={styles.editorActions}>
          <Pressable
            disabled={busy}
            onPress={onPick}
            style={({ pressed }) => [styles.pickBtn, (pressed || busy) && { opacity: 0.7 }]}
          >
            <Camera size={14} color={COLORS.white} />
            <Text style={styles.pickBtnText}>{busy ? 'Uploading...' : photo ? 'Change Photo' : 'Upload Photo'}</Text>
          </Pressable>
          {photo && onRemove ? (
            <Pressable
              disabled={busy}
              onPress={onRemove}
              style={({ pressed }) => [styles.removeBtn, pressed && { opacity: 0.75 }]}
            >
              <Trash2 size={13} color={COLORS.danger} />
              <Text style={styles.removeBtnText}>Remove</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  editorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    backgroundColor: COLORS.blueSoft,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginBottom: 12,
  },
  editorTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.navyDark,
  },
  editorSub: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
    marginBottom: 8,
  },
  editorActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.navy,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 9,
  },
  pickBtnText: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '800',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.dangerBg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  removeBtnText: {
    color: COLORS.danger,
    fontSize: 11,
    fontWeight: '800',
  },
});
