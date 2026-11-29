import React, { forwardRef, useState, type ComponentRef } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  type TextInputProps,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  BorderRadius,
  Colors,
  IconSizes,
  Layout,
  Spacing,
  Typography,
} from '@/constants';

export type AppInputRef = ComponentRef<typeof TextInput>;

export interface AppInputProps extends TextInputProps {
  label: string;
  error?: string;
  helperText?: string;
  optional?: boolean;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  isPassword?: boolean;
}

export const AppInput = forwardRef<AppInputRef, AppInputProps>(function AppInput(
  {
    label,
    error,
    helperText,
    optional = false,
    leftIcon,
    isPassword = false,
    editable = true,
    style,
    onFocus,
    onBlur,
    ...rest
  },
  ref
) {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordHidden, setIsPasswordHidden] = useState(isPassword);

  const hasError = Boolean(error);

  return (
    <View style={styles.wrapper}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {optional ? <Text style={styles.optionalTag}>Optional</Text> : null}
      </View>

      <View
        style={[
          styles.inputContainer,
          isFocused && styles.inputContainerFocused,
          hasError && styles.inputContainerError,
          !editable && styles.inputContainerDisabled,
        ]}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={IconSizes.md - 1}
            color={
              hasError
                ? Colors.error
                : isFocused
                  ? Colors.primary
                  : Colors.textTertiary
            }
            style={styles.leftIcon}
          />
        ) : null}

        <TextInput
          ref={ref}
          style={[styles.input, style]}
          placeholderTextColor={Colors.textTertiary}
          editable={editable}
          secureTextEntry={isPassword ? isPasswordHidden : false}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          {...rest}
        />

        {isPassword ? (
          <TouchableOpacity
            onPress={() => setIsPasswordHidden((prev) => !prev)}
            style={styles.eyeButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={isPasswordHidden ? 'Show password' : 'Hide password'}
          >
            <Ionicons
              name={isPasswordHidden ? 'eye-outline' : 'eye-off-outline'}
              size={IconSizes.md}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      {hasError ? (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle" size={IconSizes.xs} color={Colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.lg,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs + 2,
  },
  label: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  optionalTag: {
    fontSize: Typography.sizes.xs,
    color: Colors.textTertiary,
    fontWeight: Typography.weights.medium,
  },
  inputContainer: {
    minHeight: Layout.touchTargetMin,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
  },
  inputContainerFocused: {
    borderColor: Colors.borderFocus,
    backgroundColor: Colors.white,
  },
  inputContainerError: {
    borderColor: Colors.error,
  },
  inputContainerDisabled: {
    backgroundColor: Colors.surfaceMuted,
    opacity: 0.75,
  },
  leftIcon: {
    marginRight: Spacing.sm + 2,
  },
  input: {
    flex: 1,
    fontSize: Typography.sizes.md,
    color: Colors.textPrimary,
    paddingVertical: Spacing.sm + 2,
  },
  eyeButton: {
    paddingLeft: Spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xs + 2,
  },
  errorText: {
    flex: 1,
    fontSize: Typography.sizes.xs + 1,
    color: Colors.error,
    fontWeight: Typography.weights.medium,
  },
  helperText: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.textSecondary,
    marginTop: Spacing.xs + 2,
    lineHeight: 17,
  },
});
