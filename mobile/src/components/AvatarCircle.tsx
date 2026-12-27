import React, { useEffect, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { COLORS } from '@/constants/school';
import { resolveImageUrl } from '@/services/api';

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

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
