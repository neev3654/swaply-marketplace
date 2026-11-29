import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import { getStatusTheme, type BadgeStatusKey } from '@/utils';

interface StatusBadgeProps {
  status: BadgeStatusKey | string;
  label?: string;
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

export function StatusBadge({
  status,
  label,
  size = 'sm',
  style,
}: StatusBadgeProps) {
  const theme = getStatusTheme(status);

  return (
    <View
      style={[
        styles.badge,
        size === 'md' && styles.badgeMd,
        {
          backgroundColor: theme.backgroundColor,
          borderColor: theme.borderColor,
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          size === 'md' && styles.textMd,
          { color: theme.textColor },
        ]}
        numberOfLines={1}
      >
        {label || theme.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
  },
  badgeMd: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: BorderRadius.md,
  },
  text: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
  },
  textMd: {
    fontSize: Typography.sizes.sm,
  },
});
