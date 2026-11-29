import React, { useContext, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AppButton,
  BannerMessage,
  PasswordInput,
  ScreenContainer,
  ScreenHeader,
} from '@/components';
import { BorderRadius, Colors, Shadows, Spacing } from '@/constants';
import { AuthContext } from '@/contexts';
import { authService } from '@/services';
import { parseApiError } from '@/utils';

const PASSWORD_POLICY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

export default function ChangePasswordScreen() {
  const router = useRouter();
  const auth = useContext(AuthContext);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!currentPassword) {
      setErrorMessage('Current password is required.');
      return;
    }
    if (!PASSWORD_POLICY_REGEX.test(newPassword)) {
      setErrorMessage(
        'New password must be at least 8 characters with uppercase, lowercase, and a number.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('New password and confirmation do not match.');
      return;
    }
    if (currentPassword === newPassword) {
      setErrorMessage('New password must be different from your current password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authService.changePassword({
        currentPassword,
        newPassword,
      });
      await auth?.updateSession(result.user, result.token);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccessMessage(
        'Password updated! All other active sessions have been signed out.'
      );
    } catch (error) {
      const parsed = parseApiError(error);
      setErrorMessage(parsed.message || 'Could not update password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer
      scrollable
      keyboardAvoiding
      header={
        <ScreenHeader
          title="Change Password"
          subtitle="Security & session protection"
          showBack
        />
      }
    >
      <View style={styles.card}>
        {errorMessage ? (
          <BannerMessage variant="error" message={errorMessage} />
        ) : null}
        {successMessage ? (
          <BannerMessage variant="success" message={successMessage} />
        ) : null}

        <PasswordInput
          label="Current Password"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          placeholder="Enter current password"
          editable={!isSubmitting}
        />

        <PasswordInput
          label="New Password"
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="Min 8 chars, upper, lower, number"
          editable={!isSubmitting}
        />

        <PasswordInput
          label="Confirm New Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          placeholder="Re-enter new password"
          editable={!isSubmitting}
        />

        <AppButton
          title={isSubmitting ? 'Updating...' : 'Update Password'}
          iconName="shield-checkmark-outline"
          loading={isSubmitting}
          disabled={isSubmitting}
          onPress={() => void handleSubmit()}
        />

        {successMessage ? (
          <AppButton
            title="Back to Profile"
            variant="outline"
            onPress={() => router.back()}
          />
        ) : null}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.lg,
    ...Shadows.sm,
  },
});
