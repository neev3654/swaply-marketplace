import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  BorderRadius,
  Colors,
  IconSizes,
  Layout,
  Shadows,
  Spacing,
  Typography,
} from '@/constants';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  onPressFilter?: () => void;
  activeFilterCount?: number;
  readOnlyPress?: () => void;
}

export function SearchBar({
  value,
  onChangeText,
  placeholder = 'Search textbooks, calculators, electronics...',
  onSubmit,
  onPressFilter,
  activeFilterCount = 0,
  readOnlyPress,
}: SearchBarProps) {
  const inputContent = (
    <View style={styles.inputBox}>
      <Ionicons
        name="search-outline"
        size={IconSizes.md}
        color={Colors.textTertiary}
      />
      {readOnlyPress ? (
        <Text style={styles.placeholderText} numberOfLines={1}>
          {placeholder}
        </Text>
      ) : (
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={Colors.textTertiary}
          returnKeyType="search"
          onSubmitEditing={onSubmit}
          autoCorrect={false}
          clearButtonMode="never"
        />
      )}

      {!readOnlyPress && value.length > 0 ? (
        <TouchableOpacity
          onPress={() => onChangeText('')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <Ionicons
            name="close-circle"
            size={IconSizes.md - 2}
            color={Colors.textTertiary}
          />
        </TouchableOpacity>
      ) : null}
    </View>
  );

  return (
    <View style={styles.row}>
      {readOnlyPress ? (
        <TouchableOpacity
          style={styles.flex}
          onPress={readOnlyPress}
          activeOpacity={0.8}
          accessibilityRole="search"
          accessibilityLabel={placeholder}
        >
          {inputContent}
        </TouchableOpacity>
      ) : (
        <View style={styles.flex}>{inputContent}</View>
      )}

      {onPressFilter ? (
        <TouchableOpacity
          style={[
            styles.filterButton,
            activeFilterCount > 0 && styles.filterButtonActive,
          ]}
          onPress={onPressFilter}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Open filters"
        >
          <Ionicons
            name="options-outline"
            size={IconSizes.md}
            color={activeFilterCount > 0 ? Colors.textInverse : Colors.textPrimary}
          />
          {activeFilterCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{activeFilterCount}</Text>
            </View>
          ) : null}
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  flex: {
    flex: 1,
  },
  inputBox: {
    minHeight: Layout.touchTargetMin,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    ...Shadows.sm,
  },
  input: {
    flex: 1,
    fontSize: Typography.sizes.md,
    color: Colors.textPrimary,
    paddingVertical: Spacing.sm,
  },
  placeholderText: {
    flex: 1,
    fontSize: Typography.sizes.md,
    color: Colors.textTertiary,
  },
  filterButton: {
    width: Layout.touchTargetMin,
    height: Layout.touchTargetMin,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...Shadows.sm,
  },
  filterButtonActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
    color: Colors.textInverse,
  },
});
