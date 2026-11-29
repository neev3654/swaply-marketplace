import React, { useCallback, useEffect, useState } from 'react';
import {
  AppState,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  EmptyState,
  ErrorState,
  LoadingState,
  ScreenContainer,
  ScreenHeader,
} from '@/components';
import {
  BorderRadius,
  Colors,
  IconSizes,
  Shadows,
  Spacing,
  Typography,
} from '@/constants';
import { notificationService } from '@/services';
import { parseApiError } from '@/utils';
import type { NotificationRecord, NotificationType } from '@/types';

const NOTIFICATION_ICON_MAP: Record<
  NotificationType,
  keyof typeof Ionicons.glyphMap
> = {
  ENQUIRY_RECEIVED: 'chatbubble-ellipses-outline',
  ENQUIRY_ACCEPTED: 'checkmark-circle-outline',
  ENQUIRY_REJECTED: 'close-circle-outline',
  ENQUIRY_CANCELLED: 'ban-outline',
  LISTING_RESERVED: 'bookmark-outline',
  LISTING_SOLD: 'bag-check-outline',
};

export default function NotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadNotifications = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setLoadError(null);

    try {
      const res = await notificationService.getNotifications(1, 50);
      setNotifications(res.notifications);
    } catch (error) {
      const parsed = parseApiError(error);
      setLoadError(parsed.message || 'Unable to load notifications.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        if (active) {
          await loadNotifications(notifications.length > 0);
        }
      })();
      return () => {
        active = false;
      };
    }, [loadNotifications, notifications.length])
  );

  // Refresh when app returns to the foreground (no aggressive background polling)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        void loadNotifications(true);
      }
    });
    return () => sub.remove();
  }, [loadNotifications]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    void loadNotifications(true);
  };

  const handleMarkAllRead = async () => {
    if (isMarkingAll) return;
    setIsMarkingAll(true);
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
      );
    } catch {
      // Refresh to stay consistent
      void loadNotifications(true);
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handlePressNotification = async (item: NotificationRecord) => {
    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) =>
          n._id === item._id
            ? { ...n, isRead: true, readAt: new Date().toISOString() }
            : n
        )
      );
      void notificationService.markAsRead(item._id).catch(() => {});
    }

    if (item.relatedEnquiry) {
      router.push(`/(app)/enquiries/${item.relatedEnquiry}`);
    } else if (item.relatedListing) {
      router.push(`/(app)/listings/${item.relatedListing}`);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <ScreenContainer
      padded={false}
      edges={['top', 'bottom']}
      header={
        <ScreenHeader
          title="Notifications"
          subtitle={
            unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'
          }
          showBack
          rightAction={
            unreadCount > 0 ? (
              <AppButton
                title="Mark All Read"
                variant="outline"
                size="sm"
                loading={isMarkingAll}
                disabled={isMarkingAll}
                onPress={() => void handleMarkAllRead()}
              />
            ) : undefined
          }
        />
      }
    >
      {isLoading && notifications.length === 0 ? (
        <LoadingState message="Loading notifications..." />
      ) : loadError && notifications.length === 0 ? (
        <ErrorState
          message={loadError}
          onRetry={() => void loadNotifications()}
        />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
          renderItem={({ item }) => {
            const iconName =
              NOTIFICATION_ICON_MAP[item.type] || 'notifications-outline';
            return (
              <Pressable
                style={[styles.card, !item.isRead && styles.cardUnread]}
                onPress={() => void handlePressNotification(item)}
              >
                <View
                  style={[
                    styles.iconBox,
                    !item.isRead && styles.iconBoxUnread,
                  ]}
                >
                  <Ionicons
                    name={iconName}
                    size={IconSizes.md}
                    color={!item.isRead ? Colors.primary : Colors.textSecondary}
                  />
                </View>

                <View style={styles.bodyCol}>
                  <View style={styles.titleRow}>
                    <Text style={styles.title} numberOfLines={1}>
                      {item.title}
                    </Text>
                    {!item.isRead ? <View style={styles.unreadDot} /> : null}
                  </View>
                  <Text style={styles.message}>{item.message}</Text>
                  <Text style={styles.timestamp}>
                    {new Date(item.createdAt).toLocaleString()}
                  </Text>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              icon="notifications-off-outline"
              title="No notifications yet"
              description="You will see alerts here when buyers send enquiries or sellers respond to your offers."
              actionLabel="Explore Marketplace"
              onActionPress={() => router.replace('/(app)/(tabs)/explore')}
            />
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    flexGrow: 1,
  },
  card: {
    flexDirection: 'row',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  cardUnread: {
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.primaryFaded,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxUnread: {
    backgroundColor: Colors.white,
  },
  bodyCol: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary,
  },
  message: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  timestamp: {
    fontSize: 11,
    color: Colors.textTertiary,
    marginTop: 2,
  },
});
