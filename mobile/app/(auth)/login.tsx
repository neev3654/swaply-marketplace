import React, { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppInput, BannerMessage, type AppInputRef } from '@/components';
import { BorderRadius, Colors, Shadows, Spacing, Typography } from '@/constants';
import { useAuth } from '@/hooks';
import {
  parseApiError,
  validateLoginForm,
  type FormFieldErrors,
  type LoginFormValues,
} from '@/utils';

export default function LoginScreen() {
  const { login, sessionExpiredMessage, clearSessionExpiredMessage } = useAuth();

  const passwordInputRef = useRef<AppInputRef>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FormFieldErrors<keyof LoginFormValues>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: undefined }));
    }
    if (submitError) setSubmitError(null);
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
    }
    if (submitError) setSubmitError(null);
  };

  const handleLogin = async () => {
    if (isSubmitting) return;

    clearSessionExpiredMessage();
    setSubmitError(null);

    const validation = validateLoginForm({ email, password });
    if (!validation.isValid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await login({
        email: email.trim().toLowerCase(),
        password,
      });
    } catch (error: unknown) {
      const parsed = parseApiError(error, 'Unable to sign in. Please try again.');
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors({
          email: parsed.fieldErrors.email,
          password: parsed.fieldErrors.password,
        });
      }
      setSubmitError(parsed.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand Header */}
          <View style={styles.header}>
            <View style={styles.logoBadge}>
              <Ionicons name="swap-horizontal" size={32} color={Colors.textInverse} />
            </View>
            <Text style={styles.brandName}>Swaply</Text>
            <Text style={styles.subtitle}>Your campus second-hand marketplace</Text>
          </View>

          {/* Form Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Welcome back</Text>
            <Text style={styles.cardSubtitle}>
              Sign in with your Swaply student account
            </Text>

            {sessionExpiredMessage ? (
              <BannerMessage message={sessionExpiredMessage} variant="warning" />
            ) : null}

            {submitError ? <BannerMessage message={submitError} variant="error" /> : null}

            <AppInput
              label="Email Address"
              leftIcon="mail-outline"
              placeholder="student@college.edu"
              value={email}
              onChangeText={handleEmailChange}
              error={fieldErrors.email}
              editable={!isSubmitting}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordInputRef.current?.focus()}
            />

            <AppInput
              ref={passwordInputRef}
              label="Password"
              leftIcon="lock-closed-outline"
              placeholder="Enter your password"
              value={password}
              onChangeText={handlePasswordChange}
              error={fieldErrors.password}
              editable={!isSubmitting}
              isPassword
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={() => {
                void handleLogin();
              }}
            />

            <AppButton
              title="Sign In"
              onPress={() => {
                void handleLogin();
              }}
              loading={isSubmitting}
              iconName="log-in-outline"
              style={styles.submitButton}
            />
          </View>

          {/* Register Link */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>New to Swaply?</Text>
            <Link href="/(auth)/register" asChild>
              <TouchableOpacity
                disabled={isSubmitting}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={styles.footerLink}>Create an account</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  header: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
    ...Shadows.md,
  },
  brandName: {
    fontSize: Typography.sizes.xxxl,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    ...Shadows.md,
  },
  cardTitle: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  cardSubtitle: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.xl,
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
