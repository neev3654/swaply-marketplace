import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Colors, Shadows, Spacing, Typography } from '@/constants';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  tagline?: string;
}

const SIZE_MAP = {
  sm: { box: 36, icon: 20, radius: BorderRadius.md, title: Typography.sizes.lg },
  md: { box: 52, icon: 26, radius: BorderRadius.lg, title: Typography.sizes.xxl },
  lg: { box: 64, icon: 32, radius: BorderRadius.xl, title: Typography.sizes.xxxl },
} as const;

export function BrandLogo({
  size = 'md',
  showWordmark = true,
  tagline,
}: BrandLogoProps) {
  const dims = SIZE_MAP[size];

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.badge,
          {
            width: dims.box,
            height: dims.box,
            borderRadius: dims.radius,
          },
        ]}
      >
        <Ionicons name="swap-horizontal" size={dims.icon} color={Colors.textInverse} />
        <View style={styles.accentDot} />
      </View>

      {showWordmark ? (
        <Text style={[styles.wordmark, { fontSize: dims.title }]}>Swaply</Text>
      ) : null}

      {tagline ? <Text style={styles.tagline}>{tagline}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  badge: {
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...Shadows.md,
  },
  accentDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.secondary,
  },
  wordmark: {
    marginTop: Spacing.sm + 2,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
    letterSpacing: -0.5,
  },
  tagline: {
    marginTop: Spacing.xs,
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
