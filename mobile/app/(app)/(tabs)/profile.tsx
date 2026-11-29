import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  BannerMessage,
  ConfirmDialog,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';
import {
  BorderRadius,
  Colors,
  IconSizes,
  Shadows,
  Spacing,
  Typography,
} from '@/constants';
import { useAuth } from '@/hooks';
import { authService } from '@/services';
import { parseApiError } from '@/utils';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ProfileTabScreen() {
  const { user, logout, refreshUser } = useAuth();
  const router = useRouter();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);
  const [feedback, setFeedback] = useState<{
    variant: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  const handleRefreshProfile = useCallback(async () => {
    setIsRefreshing(true);
    setFeedback(null);

    try {
      const updated = await refreshUser();
      setFeedback({
        variant: 'success',
        message: `Profile synced for ${updated.email}.`,
      });
    } catch (error: unknown) {
      const parsed = parseApiError(error, 'Failed to refresh profile.');
      if (!parsed.isUnauthorized) {
        setFeedback({
          variant: 'error',
          message: parsed.message,
        });
      }
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshUser]);

  const handleCheckHealth = useCallback(async () => {
    setFeedback(null);
    try {
      const health = await authService.checkHealth();
      setFeedback({
        variant: 'info',
        message: `${health.message} (Database: ${health.database || 'connected'})`,
      });
    } catch (error: unknown) {
      const parsed = parseApiError(error, 'Unable to check server health.');
      setFeedback({
        variant: 'error',
        message: parsed.message,
      });
    }
  }, []);

  const handleConfirmLogout = () => {
    setIsLoggingOut(true);
    void logout().finally(() => {
      setIsLoggingOut(false);
      setLogoutDialogVisible(false);
    });
  };

  if (!user) {
    return null;
  }

  return (
    <ScreenContainer
      scrollable
      edges={['top']}
      refreshing={isRefreshing}
      onRefresh={() => {
        void handleRefreshProfile();
      }}
      header={
        <ScreenHeader
          title="Profile"
          rightAction={
            <TouchableOpacity
              style={styles.headerRefresh}
              onPress={() => {
                void handleRefreshProfile();
              }}
              accessibilityRole="button"
              accessibilityLabel="Refresh profile"
            >
              <Ionicons name="refresh-outline" size={IconSizes.md + 2} color={Colors.primary} />
            </TouchableOpacity>
          }
        />
      }
    >
      {/* User Summary Card */}
      <View style={styles.card}>
        <View style={styles.userRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(user.name)}</Text>
          </View>
          <View style={styles.userMeta}>
            <Text style={styles.userName}>{user.name}</Text>
            <View style={styles.collegeRow}>
              <Ionicons name="school-outline" size={IconSizes.xs + 1} color={Colors.primary} />
              <Text style={styles.userCollege} numberOfLines={1}>
                {user.college}
              </Text>
            </View>
            <StatusBadge
              status="Available"
              label="Active Student"
              style={styles.verifiedBadge}
            />
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.infoList}>
          <InfoRow icon="mail-outline" label="Email" value={user.email} />
          <InfoRow
            icon="call-outline"
            label="Phone"
            value={user.phone || 'Not provided'}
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

      {feedback ? (
        <BannerMessage message={feedback.message} variant={feedback.variant} />
      ) : null}

      {/* Navigation Links to Stack Modules */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Marketplace Activity</Text>

        <MenuRow
          icon="pricetags-outline"
          title="My Listings"
          subtitle="Manage your active, reserved & sold items"
          onPress={() => router.push('/(app)/listings/mine')}
        />
        <MenuRow
          icon="stats-chart-outline"
          title="Seller Dashboard"
          subtitle="Listings overview & counts"
          onPress={() => router.push('/(app)/dashboard')}
        />
        <MenuRow
          icon="chatbubbles-outline"
          title="Enquiries & Offers"
          subtitle="Sent and received proposals"
          onPress={() => router.push('/(app)/enquiries')}
        />
        <MenuRow
          icon="notifications-outline"
          title="Notifications"
          subtitle="Seller & buyer updates"
          onPress={() => router.push('/(app)/notifications')}
        />
        <MenuRow
          icon="person-circle-outline"
          title="Public Seller Profile Preview"
          subtitle="How other students see your profile"
          isLast
          onPress={() =>
            router.push({
              pathname: '/(app)/sellers/[id]',
              params: { id: user._id },
            })
          }
        />
      </View>

      {/* Account & Session Controls */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Session & Diagnostics</Text>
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
              void handleCheckHealth();
            }}
          />
          <AppButton
            title="Sign Out"
            variant="danger"
            iconName="log-out-outline"
            onPress={() => setLogoutDialogVisible(true)}
          />
        </View>
      </View>

      <ConfirmDialog
        visible={logoutDialogVisible}
        title="Sign Out of Swaply?"
        message="You will need to sign back in with your email and password to access your account."
        confirmLabel="Sign Out"
        variant="danger"
        loading={isLoggingOut}
        onCancel={() => setLogoutDialogVisible(false)}
        onConfirm={handleConfirmLogout}
      />
    </ScreenContainer>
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
        <Ionicons name={icon} size={IconSizes.sm} color={Colors.textTertiary} />
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function MenuRow({
  icon,
  title,
  subtitle,
  isLast = false,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  isLast?: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={[styles.menuRow, isLast && styles.menuRowLast]}
      onPress={onPress}
      activeOpacity={0.75}
      accessibilityRole="button"
    >
      <View style={styles.menuIconBox}>
        <Ionicons name={icon} size={IconSizes.md} color={Colors.primary} />
      </View>
      <View style={styles.menuBody}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>
      <StatusBadge status="Placeholder" label="Preview" style={styles.menuBadge} />
      <Ionicons name="chevron-forward" size={IconSizes.md - 2} color={Colors.textTertiary} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  headerRefresh: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadows.sm,
  },
  userRow: {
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
  userMeta: {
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
    marginTop: 2,
  },
  userCollege: {
    fontSize: Typography.sizes.sm,
    color: Colors.primary,
    fontWeight: Typography.weights.medium,
    flex: 1,
  },
  verifiedBadge: {
    marginTop: Spacing.sm,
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
  sectionTitle: {
    fontSize: Typography.sizes.md + 1,
    fontWeight: Typography.weights.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    gap: Spacing.md,
  },
  menuRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuBody: {
    flex: 1,
  },
  menuTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  menuSubtitle: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  menuBadge: {
    marginRight: Spacing.xs,
  },
  buttonGroup: {
    gap: Spacing.md,
  },
});
