import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  AppButton,
  ErrorState,
  LoadingState,
  ScreenContainer,
  ScreenHeader,
  SectionHeader,
  StatusBadge,
} from '@/components';
import {
  BorderRadius,
  Colors,
  Shadows,
  Spacing,
  Typography,
} from '@/constants';
import {
  dashboardService,
  enquiryService,
  listingService,
} from '@/services';
import { formatListingPrice, parseApiError } from '@/utils';
import type { DashboardStats, EnquiryRecord, Listing } from '@/types';

export default function DashboardScreen() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentEnquiries, setRecentEnquiries] = useState<EnquiryRecord[]>([]);
  const [recentListings, setRecentListings] = useState<Listing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setLoadError(null);

    try {
      const [statsRes, enquiriesRes, listingsRes] = await Promise.all([
        dashboardService.getStats(),
        enquiryService.getReceivedEnquiries({ status: 'PENDING', limit: 3 }),
        listingService.getMyListings({ limit: 3 }),
      ]);
      setStats(statsRes);
      setRecentEnquiries(enquiriesRes.enquiries);
      setRecentListings(listingsRes.listings);
    } catch (error) {
      const parsed = parseApiError(error);
      setLoadError(parsed.message || 'Could not load dashboard statistics.');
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
          await loadDashboard(stats !== null);
        }
      })();
      return () => {
        active = false;
      };
    }, [loadDashboard, stats])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    void loadDashboard(true);
  };

  return (
    <ScreenContainer
      scrollable
      refreshing={isRefreshing}
      onRefresh={handleRefresh}
      header={
        <ScreenHeader
          title="Seller Dashboard"
          subtitle="Marketplace activity summary"
          showBack
        />
      }
    >
      {isLoading && !stats ? (
        <LoadingState message="Loading dashboard..." />
      ) : loadError && !stats ? (
        <ErrorState message={loadError} onRetry={() => void loadDashboard()} />
      ) : stats ? (
        <View style={styles.content}>
          {/* Listing Stats */}
          <SectionHeader title={`Listings (${stats.totalListings})`} />
          <View style={styles.statsRow}>
            <StatTile
              label="Available"
              value={String(stats.activeAvailableListings)}
              color={Colors.available}
            />
            <StatTile
              label="Reserved"
              value={String(stats.reservedListings)}
              color={Colors.reserved}
            />
            <StatTile
              label="Sold"
              value={String(stats.soldListings)}
              color={Colors.sold}
            />
            <StatTile
              label="Inactive"
              value={String(stats.inactiveListings)}
              color={Colors.textSecondary}
            />
          </View>

          {/* Enquiry & Saved Stats */}
          <SectionHeader title="Enquiries & Saved" />
          <View style={styles.statsRow}>
            <StatTile
              label="Pending"
              value={String(stats.pendingReceivedEnquiries)}
              color={Colors.primary}
            />
            <StatTile
              label="Offers"
              value={String(stats.pendingOffers)}
              color={Colors.secondaryDark}
            />
            <StatTile
              label="Sent"
              value={String(stats.sentEnquiries)}
              color={Colors.info}
            />
            <StatTile
              label="Saved"
              value={String(stats.savedListingsCount)}
              color={Colors.error}
            />
          </View>

          {/* Quick Actions */}
          <View style={styles.quickGrid}>
            <AppButton
              title="My Listings"
              variant="outline"
              size="sm"
              iconName="pricetags-outline"
              onPress={() => router.push('/(app)/listings/mine')}
              style={styles.quickBtn}
            />
            <AppButton
              title="Enquiries"
              variant="outline"
              size="sm"
              iconName="chatbubbles-outline"
              onPress={() => router.push('/(app)/enquiries')}
              style={styles.quickBtn}
            />
            <AppButton
              title="Sell Item"
              size="sm"
              iconName="add-circle-outline"
              onPress={() => router.push('/(app)/(tabs)/sell')}
              style={styles.quickBtn}
            />
          </View>

          {/* Pending Enquiries Preview */}
          <SectionHeader
            title="Pending Enquiries"
            actionLabel="View all"
            onActionPress={() => router.push('/(app)/enquiries')}
          />
          {recentEnquiries.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                No pending enquiries right now.
              </Text>
            </View>
          ) : (
            <View style={styles.listGroup}>
              {recentEnquiries.map((enq) => {
                const buyerName =
                  typeof enq.buyer === 'object' && enq.buyer
                    ? enq.buyer.name
                    : 'Buyer';
                return (
                  <Pressable
                    key={enq._id}
                    style={styles.rowCard}
                    onPress={() => router.push(`/(app)/enquiries/${enq._id}`)}
                  >
                    <View style={styles.rowBody}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {enq.listing?.title || enq.listingSnapshot.title}
                      </Text>
                      <Text style={styles.rowSub} numberOfLines={1}>
                        {buyerName} · {enq.enquiryType.replace('_', ' ')}
                        {enq.enquiryType === 'OFFER' && typeof enq.offerPrice === 'number'
                          ? ` (${formatListingPrice(enq.offerPrice, 'SALE')})`
                          : ''}
                      </Text>
                    </View>
                    <StatusBadge status={enq.status} />
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Recent Listings Preview */}
          <SectionHeader
            title="Recent Listings"
            actionLabel="Manage all"
            onActionPress={() => router.push('/(app)/listings/mine')}
          />
          {recentListings.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                You have not published any listings yet.
              </Text>
            </View>
          ) : (
            <View style={styles.listGroup}>
              {recentListings.map((item) => (
                <Pressable
                  key={item._id}
                  style={styles.rowCard}
                  onPress={() => router.push(`/(app)/listings/${item._id}`)}
                >
                  <View style={styles.rowBody}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.rowSub}>
                      {formatListingPrice(item.price, item.listingType)} · {item.category}
                    </Text>
                  </View>
                  <StatusBadge status={item.status} />
                </Pressable>
              ))}
            </View>
          )}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

function StatTile({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.statTile}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.lg,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statTile: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xs,
    alignItems: 'center',
    ...Shadows.sm,
  },
  statValue: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
  },
  statLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
    marginTop: 2,
  },
  quickGrid: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  quickBtn: {
    flex: 1,
  },
  listGroup: {
    gap: Spacing.sm,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  rowSub: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  emptyCard: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.textSecondary,
  },
});
