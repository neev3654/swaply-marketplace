import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  type TouchableOpacityProps,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Colors, Shadows, Spacing, Typography } from '@/constants';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger';

interface AppButtonProps extends Omit<TouchableOpacityProps, 'style'> {
  title: string;
  variant?: ButtonVariant;
  loading?: boolean;
  iconName?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}

export function AppButton({
  title,
  variant = 'primary',
  loading = false,
  disabled = false,
  iconName,
  style,
  ...rest
}: AppButtonProps) {
  const isDisabled = disabled || loading;

  const variantContainerStyle =
    variant === 'secondary'
      ? styles.secondaryContainer
      : variant === 'outline'
        ? styles.outlineContainer
        : variant === 'danger'
          ? styles.dangerContainer
          : styles.primaryContainer;

  const variantTextStyle =
    variant === 'outline'
      ? styles.outlineText
      : variant === 'secondary'
        ? styles.secondaryText
        : styles.inverseText;

  const indicatorColor =
    variant === 'outline'
      ? Colors.primary
      : variant === 'secondary'
        ? Colors.textPrimary
        : Colors.textInverse;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        variantContainerStyle,
        isDisabled && styles.disabled,
        style,
      ]}
      disabled={isDisabled}
      activeOpacity={0.78}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={indicatorColor} />
      ) : (
        <>
          {iconName ? (
            <Ionicons name={iconName} size={19} color={indicatorColor} />
          ) : null}
          <Text style={[styles.baseText, variantTextStyle]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  primaryContainer: {
    backgroundColor: Colors.primary,
    ...Shadows.sm,
  },
  secondaryContainer: {
    backgroundColor: Colors.primaryFaded,
  },
  outlineContainer: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  dangerContainer: {
    backgroundColor: Colors.error,
    ...Shadows.sm,
  },
  disabled: {
    opacity: 0.6,
  },
  baseText: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    letterSpacing: 0.2,
  },
  inverseText: {
    color: Colors.textInverse,
  },
  secondaryText: {
    color: Colors.primaryDark,
  },
  outlineText: {
    color: Colors.primary,
  },
});
