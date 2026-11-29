import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  BorderRadius,
  Colors,
  IconSizes,
  Shadows,
  Spacing,
  Typography,
} from '@/constants';
import { TextStyles } from '@/utils';
import { AppButton } from './AppButton';
import { StatusBadge } from './StatusBadge';

interface PlaceholderFeatureCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  plannedItems: string[];
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export function PlaceholderFeatureCard({
  icon,
  title,
  description,
  plannedItems,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
}: PlaceholderFeatureCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.badgeWrap}>
        <StatusBadge status="Placeholder" size="md" />
      </View>

      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={IconSizes.xl} color={Colors.primary} />
      </View>

      <Text style={[TextStyles.h3, styles.title]}>{title}</Text>
      <Text style={[TextStyles.bodySmall, styles.description]}>{description}</Text>

      <View style={styles.listBox}>
        {plannedItems.map((item) => (
          <View key={item} style={styles.listRow}>
            <Ionicons
              name="ellipse"
              size={6}
              color={Colors.primary}
              style={styles.bullet}
            />
            <Text style={styles.listText}>{item}</Text>
          </View>
        ))}
      </View>

      {primaryActionLabel && onPrimaryAction ? (
        <View style={styles.actions}>
          <AppButton title={primaryActionLabel} onPress={onPrimaryAction} />
          {secondaryActionLabel && onSecondaryAction ? (
            <AppButton
              title={secondaryActionLabel}
              variant="outline"
              onPress={onSecondaryAction}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.sm,
  },
  badgeWrap: {
    marginBottom: Spacing.lg,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    textAlign: 'center',
    marginBottom: Spacing.xs + 2,
  },
  description: {
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  listBox: {
    width: '100%',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    gap: Spacing.sm + 2,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm + 2,
  },
  bullet: {
    marginTop: 7,
  },
  listText: {
    flex: 1,
    fontSize: Typography.sizes.sm,
    color: Colors.textPrimary,
    lineHeight: 19,
  },
  actions: {
    width: '100%',
    gap: Spacing.md,
    marginTop: Spacing.xl,
  },
});
