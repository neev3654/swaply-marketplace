import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Colors, IconSizes, Shadows, Spacing, Typography } from '@/constants';

const CATEGORY_ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  All: 'apps-outline',
  Books: 'book-outline',
  Electronics: 'laptop-outline',
  Furniture: 'bed-outline',
  Stationery: 'pencil-outline',
  Other: 'cube-outline',
};

interface CategoryCardProps {
  label: string;
  selected?: boolean;
  variant?: 'pill' | 'tile';
  count?: number;
  onPress: () => void;
}

export function CategoryCard({
  label,
  selected = false,
  variant = 'pill',
  count,
  onPress,
}: CategoryCardProps) {
  const iconName = CATEGORY_ICON_MAP[label] || 'pricetag-outline';

  if (variant === 'tile') {
    return (
      <TouchableOpacity
        style={[styles.tile, selected && styles.tileSelected]}
        onPress={onPress}
        activeOpacity={0.78}
        accessibilityRole="button"
        accessibilityState={{ selected }}
      >
        <View style={[styles.tileIconBox, selected && styles.tileIconBoxSelected]}>
          <Ionicons
            name={iconName}
            size={IconSizes.md}
            color={selected ? Colors.textInverse : Colors.primary}
          />
        </View>
        <Text
          style={[styles.tileLabel, selected && styles.tileLabelSelected]}
          numberOfLines={1}
        >
          {label}
        </Text>
        {typeof count === 'number' ? (
          <Text style={styles.tileCount}>{count} items</Text>
        ) : null}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.pill, selected && styles.pillSelected]}
      onPress={onPress}
      activeOpacity={0.78}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Ionicons
        name={iconName}
        size={IconSizes.sm}
        color={selected ? Colors.textInverse : Colors.primary}
      />
      <Text style={[styles.pillLabel, selected && styles.pillLabelSelected]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs + 2,
    paddingHorizontal: Spacing.md + 2,
    paddingVertical: Spacing.sm + 1,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pillSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  pillLabel: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  pillLabelSelected: {
    color: Colors.textInverse,
  },
  tile: {
    width: 96,
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.sm,
  },
  tileSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryFaded,
  },
  tileIconBox: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  tileIconBoxSelected: {
    backgroundColor: Colors.primary,
  },
  tileLabel: {
    fontSize: Typography.sizes.xs + 1,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  tileLabelSelected: {
    color: Colors.primaryDark,
  },
  tileCount: {
    fontSize: 10,
    color: Colors.textTertiary,
    marginTop: 2,
  },
});
