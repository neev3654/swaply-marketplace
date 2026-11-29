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
import {
  BorderRadius,
  Colors,
  IconSizes,
  Layout,
  Shadows,
  Spacing,
  Typography,
} from '@/constants';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps extends Omit<TouchableOpacityProps, 'style'> {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  iconName?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
}

export function AppButton({
  title,
  variant = 'primary',
  size = 'md',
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
          : variant === 'ghost'
            ? styles.ghostContainer
            : styles.primaryContainer;

  const sizeContainerStyle =
    size === 'sm'
      ? styles.sizeSm
      : size === 'lg'
        ? styles.sizeLg
        : styles.sizeMd;

  const variantTextStyle =
    variant === 'outline' || variant === 'ghost'
      ? styles.primaryText
      : variant === 'secondary'
        ? styles.secondaryText
        : styles.inverseText;

  const indicatorColor =
    variant === 'outline' || variant === 'ghost'
      ? Colors.primary
      : variant === 'secondary'
        ? Colors.primaryDark
        : Colors.textInverse;

  const iconSize = size === 'sm' ? IconSizes.sm : IconSizes.md - 1;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        sizeContainerStyle,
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
            <Ionicons name={iconName} size={iconSize} color={indicatorColor} />
          ) : null}
          <Text
            style={[
              styles.baseText,
              size === 'sm' && styles.textSm,
              variantTextStyle,
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: BorderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  sizeSm: {
    minHeight: 40,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  sizeMd: {
    minHeight: Layout.touchTargetMin,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  sizeLg: {
    minHeight: 54,
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.md + 2,
  },
  primaryContainer: {
    backgroundColor: Colors.primary,
    ...Shadows.sm,
  },
  secondaryContainer: {
    backgroundColor: Colors.primaryFaded,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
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
  ghostContainer: {
    backgroundColor: 'transparent',
  },
  disabled: {
    opacity: 0.58,
  },
  baseText: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    letterSpacing: 0.15,
  },
  textSm: {
    fontSize: Typography.sizes.sm,
  },
  inverseText: {
    color: Colors.textInverse,
  },
  secondaryText: {
    color: Colors.primaryDark,
  },
  primaryText: {
    color: Colors.primary,
  },
});
