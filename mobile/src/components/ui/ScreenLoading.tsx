import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Colors, IconSizes, Shadows, Spacing, Typography } from '@/constants';
import { AppButton } from './AppButton';
import { BrandLogo } from './BrandLogo';

export function ScreenLoading({ label = 'Restoring your session...' }: { label?: string }) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.center}>
        <BrandLogo size="lg" />
        <ActivityIndicator size="large" color={Colors.primary} style={styles.spinner} />
        <Text style={styles.loadingText}>{label}</Text>
      </View>
    </SafeAreaView>
  );
}

interface SessionRecoveryViewProps {
  message: string;
  onRetry: () => void;
  onLogout: () => void;
}

export function SessionRecoveryView({
  message,
  onRetry,
  onLogout,
}: SessionRecoveryViewProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.recoveryWrapper}>
        <View style={styles.recoveryCard}>
          <View style={styles.warningCircle}>
            <Ionicons name="cloud-offline-outline" size={IconSizes.xl} color={Colors.warning} />
          </View>
          <Text style={styles.recoveryTitle}>Connection Unavailable</Text>
          <Text style={styles.recoveryMessage}>{message}</Text>
          <Text style={styles.recoveryHint}>
            Your saved session is still intact. Retry once the server or network is available, or sign in with another account.
          </Text>

          <View style={styles.actions}>
            <AppButton title="Retry Connection" iconName="refresh" onPress={onRetry} />
            <AppButton
              title="Sign Out & Switch Account"
              variant="outline"
              iconName="log-out-outline"
              onPress={onLogout}
            />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  spinner: {
    marginTop: Spacing.xxl,
    marginBottom: Spacing.md,
  },
  loadingText: {
    fontSize: Typography.sizes.md,
    color: Colors.textSecondary,
  },
  recoveryWrapper: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  recoveryCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xxl,
    alignItems: 'center',
    ...Shadows.md,
  },
  warningCircle: {
    width: 68,
    height: 68,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.warningLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  recoveryTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  recoveryMessage: {
    fontSize: Typography.sizes.md,
    color: Colors.error,
    textAlign: 'center',
    marginBottom: Spacing.md,
    lineHeight: 22,
  },
  recoveryHint: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing.xxl,
  },
  actions: {
    width: '100%',
    gap: Spacing.md,
  },
});
