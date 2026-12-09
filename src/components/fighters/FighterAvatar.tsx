import { Image } from 'expo-image';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useSettings } from '@/hooks/useSettings';
import { useTheme } from '@/theme/ThemeContext';
import { fontFamilies, radii, spacing, typography } from '@/theme/tokens';
import type { Fighter } from '@/types/mma';
import { formatInitials } from '@/utils/formatters';

interface FighterAvatarProps {
  fighter: Fighter;
  size?: number;
  corner?: 'red' | 'blue' | 'gold' | 'neutral';
  variant?: 'circle' | 'portrait';
}

export function FighterAvatar({
  fighter,
  size = 48,
  corner = 'neutral',
  variant = 'circle',
}: FighterAvatarProps) {
  const { colors } = useTheme();
  const { settings } = useSettings();
  const [imageFailed, setImageFailed] = useState(false);

  const ringColor =
    corner === 'red'
      ? colors.redCorner
      : corner === 'blue'
        ? colors.blueCorner
        : corner === 'gold'
          ? colors.gold
          : colors.borderStrong;

  const showRemoteImage =
    Boolean(fighter.photoUrl) && !settings.dataSaver && !imageFailed;

  if (variant === 'portrait') {
    const portraitWidth = size;
    const portraitHeight = Math.round(size * 1.16);

    return (
      <View
        style={[
          styles.portraitBox,
          {
            width: portraitWidth,
            height: portraitHeight,
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
          },
        ]}
      >
        {showRemoteImage && fighter.photoUrl ? (
          <Image
            source={{ uri: fighter.photoUrl }}
            style={styles.portraitImage}
            contentFit="cover"
            contentPosition="top"
            cachePolicy="memory-disk"
            transition={180}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View style={styles.portraitFallback}>
            <Text
              style={[
                styles.portraitInitials,
                {
                  fontSize: Math.round(portraitWidth * 0.36),
                  color: colors.textPrimary,
                },
              ]}
            >
              {formatInitials(fighter)}
            </Text>
            <Text style={[typography.micro, { color: colors.textMuted }]}>
              {fighter.countryCode}
            </Text>
          </View>
        )}

        <View
          style={[
            styles.portraitCornerStrip,
            { backgroundColor: ringColor },
          ]}
        />
      </View>
    );
  }

  const containerStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderColor: ringColor,
    backgroundColor: colors.surfaceElevated,
  };

  if (showRemoteImage && fighter.photoUrl) {
    return (
      <View style={[styles.wrapper, containerStyle]}>
        <Image
          source={{ uri: fighter.photoUrl }}
          style={{
            width: size - 3,
            height: size - 3,
            borderRadius: (size - 3) / 2,
          }}
          contentFit="cover"
          contentPosition="top"
          cachePolicy="memory-disk"
          transition={180}
          onError={() => setImageFailed(true)}
        />
      </View>
    );
  }

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <Text
        style={{
          fontFamily: fontFamilies.displayBold,
          fontSize: Math.round(size * 0.36),
          color: colors.textPrimary,
          letterSpacing: 0.4,
        }}
      >
        {formatInitials(fighter)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  portraitBox: {
    borderRadius: radii.card - 4,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    position: 'relative',
  },
  portraitImage: {
    width: '100%',
    height: '100%',
  },
  portraitFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxs,
    paddingBottom: 4,
  },
  portraitInitials: {
    fontFamily: fontFamilies.displayBold,
    letterSpacing: 0.8,
  },
  portraitCornerStrip: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
  },
});
