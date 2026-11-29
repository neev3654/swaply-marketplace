import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Colors, Shadows, Spacing, Typography } from '@/constants';
import { AppButton } from './AppButton';

export function ScreenLoading({ label = 'Restoring your session...' }: { label?: string }) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.center}>
        <View style={styles.logoBadge}>
          <Ionicons name="swap-horizontal" size={34} color={Colors.textInverse} />
        </View>
        <Text style={styles.brandName}>Swaply</Text>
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
            <Ionicons name="cloud-offline-outline" size={38} color={Colors.warning} />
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
  logoBadge: {
    width: 68,
    height: 68,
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
    padding: Spacing.xxl,
    alignItems: 'center',
    ...Shadows.md,
  },
  warningCircle: {
    width: 72,
    height: 72,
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
