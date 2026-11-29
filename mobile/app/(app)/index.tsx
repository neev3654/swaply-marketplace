import React, { useCallback, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, BannerMessage } from '@/components';
import { BorderRadius, Colors, Shadows, Spacing, Typography } from '@/constants';
import { useAuth } from '@/hooks';
import { authService } from '@/services';
import { parseApiError } from '@/utils';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AuthenticatedHomeScreen() {
  const { user, logout, refreshUser } = useAuth();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    variant: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const handleRefreshProfile = useCallback(async () => {
    setIsRefreshing(true);
    setStatusFeedback(null);

    try {
      const updated = await refreshUser();
      setStatusFeedback({
        variant: 'success',
        message: `Session verified for ${updated.email}.`,
      });
    } catch (error: unknown) {
      const parsed = parseApiError(error, 'Failed to refresh profile.');
      // Global 401 handler triggers logout automatically if token expired
      if (!parsed.isUnauthorized) {
        setStatusFeedback({
          variant: 'error',
          message: parsed.message,
        });
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshUser]);

  const handleCheckServerHealth = useCallback(async () => {
    setStatusFeedback(null);
    try {
      const health = await authService.checkHealth();
      setStatusFeedback({
        variant: 'info',
        message: `${health.message} (Database: ${health.database || 'connected'})`,
      });
    } catch (error: unknown) {
      const parsed = parseApiError(error, 'Unable to check server health.');
      setStatusFeedback({
        variant: 'error',
        message: parsed.message,
      });
    }
  }, []);

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Swaply?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => {
          setIsLoggingOut(true);
          void logout().finally(() => setIsLoggingOut(false));
        },
      },
    ]);
  };

  if (!user) {
    return null;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              void handleRefreshProfile();
            }}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Profile Summary Card */}
        <View style={styles.profileCard}>
          <View style={styles.profileHeader}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{getInitials(user.name)}</Text>
            </View>
            <View style={styles.profileMeta}>
              <Text style={styles.userName}>{user.name}</Text>
              <View style={styles.collegeRow}>
                <Ionicons name="school-outline" size={15} color={Colors.primary} />
                <Text style={styles.userCollege}>{user.college}</Text>
              </View>
            </View>
          </View>

          <View style={styles.badgeRow}>
            <View style={styles.activeBadge}>
              <Ionicons name="shield-checkmark" size={14} color={Colors.primaryDark} />
              <Text style={styles.activeBadgeText}>Authenticated Student</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoList}>
            <InfoRow icon="mail-outline" label="Email" value={user.email} />
            <InfoRow
              icon="call-outline"
              label="Phone"
              value={user.phone ? user.phone : 'Not provided'}
            />
            <InfoRow
              icon="chatbubble-ellipses-outline"
              label="Preferred Contact"
              value={
                user.contactPreferences.preferredMethod === 'in_app'
                  ? 'In-App Enquiries'
                  : user.contactPreferences.preferredMethod === 'email'
                    ? 'Email'
                    : 'Phone'
              }
            />
            <InfoRow
              icon="calendar-outline"
              label="Member Since"
              value={new Date(user.createdAt).toLocaleDateString()}
            />
          </View>
        </View>

        {statusFeedback ? (
          <BannerMessage
            message={statusFeedback.message}
            variant={statusFeedback.variant}
          />
        ) : null}

        {/* Marketplace Preview Card */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Ionicons name="storefront-outline" size={20} color={Colors.secondaryDark} />
            <Text style={styles.cardTitle}>Campus Marketplace Workspace</Text>
          </View>
          <Text style={styles.cardBody}>
            Your Swaply authentication and persistent SecureStore session are active. Marketplace browsing, listings, enquiries, and favorites will live here in upcoming updates.
          </Text>
        </View>

        {/* Session Actions */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Session & Account</Text>
          <Text style={styles.cardSubtitle}>
            Pull down or tap below to verify your stored JWT with the backend API.
          </Text>

          <View style={styles.buttonGroup}>
            <AppButton
              title="Refresh Profile"
              variant="secondary"
              iconName="refresh-outline"
              loading={isRefreshing}
              onPress={() => {
                void handleRefreshProfile();
              }}
            />

            <AppButton
              title="Check API Health"
              variant="outline"
              iconName="pulse-outline"
              onPress={() => {
                void handleCheckServerHealth();
              }}
            />

            <AppButton
              title="Sign Out"
              variant="danger"
              iconName="log-out-outline"
              loading={isLoggingOut}
              onPress={confirmLogout}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoLabelGroup}>
        <Ionicons name={icon} size={16} color={Colors.textTertiary} />
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.section,
  },
  profileCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadows.md,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.textInverse,
  },
  profileMeta: {
    flex: 1,
  },
  userName: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.textPrimary,
  },
  collegeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  userCollege: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.primary,
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    marginTop: Spacing.md,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.primaryFaded,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 1,
    borderRadius: BorderRadius.full,
  },
  activeBadgeText: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
    color: Colors.primaryDark,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginVertical: Spacing.lg,
  },
  infoList: {
    gap: Spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.md,
  },
  infoLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  infoLabel: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  infoValue: {
    fontSize: Typography.sizes.sm,
    color: Colors.textPrimary,
    fontWeight: Typography.weights.semibold,
    flexShrink: 1,
    textAlign: 'right',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadows.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  cardTitle: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.textPrimary,
  },
  cardSubtitle: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  cardBody: {
    fontSize: Typography.sizes.md,
    color: Colors.textSecondary,
    lineHeight: 22,
  },
  buttonGroup: {
    gap: Spacing.md,
  },
});
