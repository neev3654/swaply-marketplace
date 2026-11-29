import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Colors, Spacing, Typography } from '@/constants';

type BannerVariant = 'error' | 'warning' | 'success' | 'info';

interface BannerMessageProps {
  message: string;
  variant?: BannerVariant;
}

const VARIANT_CONFIG: Record<
  BannerVariant,
  {
    bg: string;
    border: string;
    color: string;
    icon: keyof typeof Ionicons.glyphMap;
  }
> = {
  error: {
    bg: Colors.errorLight,
    border: Colors.error,
    color: Colors.error,
    icon: 'alert-circle',
  },
  warning: {
    bg: Colors.warningLight,
    border: Colors.warning,
    color: Colors.warning,
    icon: 'warning',
  },
  success: {
    bg: Colors.successLight,
    border: Colors.success,
    color: Colors.success,
    icon: 'checkmark-circle',
  },
  info: {
    bg: Colors.infoLight,
    border: Colors.info,
    color: Colors.info,
    icon: 'information-circle',
  },
};

export function BannerMessage({ message, variant = 'error' }: BannerMessageProps) {
  const config = VARIANT_CONFIG[variant];

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: config.bg, borderColor: config.border },
      ]}
      accessibilityRole="alert"
    >
      <Ionicons name={config.icon} size={18} color={config.color} style={styles.icon} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    gap: Spacing.sm + 2,
  },
  icon: {
    marginTop: 1,
  },
  text: {
    flex: 1,
    fontSize: Typography.sizes.sm,
    color: Colors.textPrimary,
    lineHeight: 19,
    fontWeight: Typography.weights.medium,
  },
});
