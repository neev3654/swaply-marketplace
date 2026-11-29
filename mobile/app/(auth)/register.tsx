import React, { useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  AppInput,
  BannerMessage,
  PasswordInput,
  ScreenContainer,
  type AppInputRef,
} from '@/components';
import { BorderRadius, Colors, IconSizes, Shadows, Spacing, Typography } from '@/constants';
import { useAuth } from '@/hooks';
import {
  parseApiError,
  TextStyles,
  validateRegisterForm,
  type FormFieldErrors,
  type RegisterFormValues,
} from '@/utils';

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();

  const emailRef = useRef<AppInputRef>(null);
  const collegeRef = useRef<AppInputRef>(null);
  const phoneRef = useRef<AppInputRef>(null);
  const passwordRef = useRef<AppInputRef>(null);
  const confirmPasswordRef = useRef<AppInputRef>(null);

  const [values, setValues] = useState<RegisterFormValues>({
    name: '',
    email: '',
    college: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors<keyof RegisterFormValues>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (field: keyof RegisterFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (submitError) setSubmitError(null);
  };

  const handleRegister = async () => {
    if (isSubmitting) return;

    setSubmitError(null);
    const validation = validateRegisterForm(values);

    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const trimmedPhone = values.phone.trim();
      await register({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        college: values.college.trim(),
        password: values.password,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      });
    } catch (error: unknown) {
      const parsed = parseApiError(error, 'Unable to create account. Please try again.');
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors({
          name: parsed.fieldErrors.name,
          email: parsed.fieldErrors.email,
          college: parsed.fieldErrors.college,
          phone: parsed.fieldErrors.phone,
          password: parsed.fieldErrors.password,
        });
      }
      setSubmitError(parsed.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAvoiding>
      <TouchableOpacity
        style={styles.backRow}
        onPress={() => router.back()}
        disabled={isSubmitting}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="arrow-back" size={IconSizes.md} color={Colors.primary} />
        <Text style={styles.backText}>Back to Sign In</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <Text style={TextStyles.h1}>Create Account</Text>
        <Text style={[TextStyles.bodySmall, styles.subtitle]}>
          Join Swaply to buy, sell, or swap study essentials with fellow students
        </Text>
      </View>

      <View style={styles.card}>
        {submitError ? <BannerMessage message={submitError} variant="error" /> : null}

        <AppInput
          label="Full Name"
          leftIcon="person-outline"
          placeholder="e.g. Aarav Sharma"
          value={values.name}
          onChangeText={(text) => updateField('name', text)}
          error={fieldErrors.name}
          editable={!isSubmitting}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
          onSubmitEditing={() => emailRef.current?.focus()}
        />

        <AppInput
          ref={emailRef}
          label="Email Address"
          leftIcon="mail-outline"
          placeholder="student@college.edu"
          value={values.email}
          onChangeText={(text) => updateField('email', text)}
          error={fieldErrors.email}
          editable={!isSubmitting}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => collegeRef.current?.focus()}
        />

        <AppInput
          ref={collegeRef}
          label="College / University"
          leftIcon="school-outline"
          placeholder="e.g. NIT Surat"
          value={values.college}
          onChangeText={(text) => updateField('college', text)}
          error={fieldErrors.college}
          editable={!isSubmitting}
          autoCapitalize="words"
          returnKeyType="next"
          onSubmitEditing={() => phoneRef.current?.focus()}
        />

        <AppInput
          ref={phoneRef}
          label="Phone Number"
          optional
          leftIcon="call-outline"
          placeholder="e.g. +91 9876543210"
          value={values.phone}
          onChangeText={(text) => updateField('phone', text)}
          error={fieldErrors.phone}
          helperText="Hidden from other students unless enabled in contact preferences."
          editable={!isSubmitting}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />

        <PasswordInput
          ref={passwordRef}
          label="Password"
          placeholder="Create a strong password"
          value={values.password}
          onChangeText={(text) => updateField('password', text)}
          error={fieldErrors.password}
          helperText="At least 8 characters with uppercase, lowercase, and a number."
          editable={!isSubmitting}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="next"
          onSubmitEditing={() => confirmPasswordRef.current?.focus()}
        />

        <PasswordInput
          ref={confirmPasswordRef}
          label="Confirm Password"
          leftIcon="shield-checkmark-outline"
          placeholder="Re-enter your password"
          value={values.confirmPassword}
          onChangeText={(text) => updateField('confirmPassword', text)}
          error={fieldErrors.confirmPassword}
          editable={!isSubmitting}
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="done"
          onSubmitEditing={() => {
            void handleRegister();
          }}
        />

        <AppButton
          title="Create Account"
          onPress={() => {
            void handleRegister();
          }}
          loading={isSubmitting}
          iconName="person-add-outline"
          style={styles.submitButton}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account?</Text>
        <TouchableOpacity
          onPress={() => router.replace('/(auth)/login')}
          disabled={isSubmitting}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.footerLink}>Sign In</Text>
        </TouchableOpacity>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Spacing.xs + 2,
    marginBottom: Spacing.lg,
  },
  backText: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.primary,
  },
  header: {
    marginBottom: Spacing.xl,
  },
  subtitle: {
    marginTop: Spacing.xs + 2,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    ...Shadows.md,
  },
  submitButton: {
    marginTop: Spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.xxl,
    gap: Spacing.xs + 2,
  },
  footerText: {
    fontSize: Typography.sizes.md,
    color: Colors.textSecondary,
  },
  footerLink: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
});
