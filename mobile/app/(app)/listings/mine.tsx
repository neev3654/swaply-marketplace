import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  BannerMessage,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';
import { BorderRadius, Colors, IconSizes, Shadows, Spacing, Typography } from '@/constants';
import { listingService } from '@/services';
import { parseApiError } from '@/utils';
import type { Listing, ListingStatus, MyListingsQuery } from '@/types';

type FilterTab = 'ALL' | 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'INACTIVE';

const FILTER_TABS: { key: FilterTab; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'AVAILABLE', label: 'Available' },
  { key: 'RESERVED', label: 'Reserved' },
  { key: 'SOLD', label: 'Sold' },
  { key: 'INACTIVE', label: 'Inactive' },
];

type PendingAction =
  | { type: 'DELETE'; listing: Listing }
  | { type: 'MARK_SOLD'; listing: Listing }
  | null;

function formatListingPriceLabel(listing: Listing): string {
  if (listing.listingType === 'FREE') return 'Free';
  if (listing.listingType === 'EXCHANGE') {
    return listing.exchangePreference
      ? `Exchange: ${listing.exchangePreference}`
      : 'Exchange';
  }
  const paise = listing.price ?? 0;
  const rupees = paise / 100;
  return Number.isInteger(rupees) ? `₹${rupees}` : `₹${rupees.toFixed(2)}`;
}

function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function buildQueryForTab(tab: FilterTab): MyListingsQuery {
  if (tab === 'INACTIVE') return { isActive: false, limit: 50 };
  if (tab === 'ALL') return { limit: 50 };
  return { status: tab, limit: 50 };
}

export default function MyListingsScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [listings, setListings] = useState<Listing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyListingId, setBusyListingId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const fetchListings = useCallback(async (tab: FilterTab, silent = false) => {
    if (!silent) setIsLoading(true);
    setLoadError(null);

    try {
      const result = await listingService.getMyListings(buildQueryForTab(tab));
      setListings(result.listings);
    } catch (error) {
      const parsed = parseApiError(error);
      setLoadError(parsed.message || 'Unable to load your listings.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        if (!cancelled) {
          await fetchListings(activeTab);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [activeTab, fetchListings])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    void fetchListings(activeTab, true);
  };

  const handleStatusChange = async (listing: Listing, nextStatus: ListingStatus) => {
    setBusyListingId(listing._id);
    setActionError(null);
    try {
      await listingService.updateListingStatus(listing._id, { status: nextStatus });
      await fetchListings(activeTab, true);
    } catch (error) {
      const parsed = parseApiError(error);
      setActionError(parsed.message || 'Could not update listing status.');
    } finally {
      setBusyListingId(null);
      setPendingAction(null);
    }
  };

  const handleToggleVisibility = async (listing: Listing) => {
    setBusyListingId(listing._id);
    setActionError(null);
    try {
      await listingService.updateListingVisibility(listing._id, {
        isActive: !listing.isActive,
      });
      await fetchListings(activeTab, true);
    } catch (error) {
      const parsed = parseApiError(error);
      setActionError(parsed.message || 'Could not update listing visibility.');
    } finally {
      setBusyListingId(null);
    }
  };

  const handleDeleteConfirm = async (listing: Listing) => {
    setBusyListingId(listing._id);
    setActionError(null);
    try {
      await listingService.deleteListing(listing._id);
      await fetchListings(activeTab, true);
    } catch (error) {
      const parsed = parseApiError(error);
      setActionError(parsed.message || 'Could not delete listing.');
    } finally {
      setBusyListingId(null);
      setPendingAction(null);
    }
  };

  const renderItem = ({ item }: { item: Listing }) => {
    const cover = item.images.find((img) => img.isPrimary) ?? item.images[0];
    const isBusy = busyListingId === item._id;
    const isSold = item.status === 'SOLD';

    return (
      <View style={styles.itemCard}>
        <Pressable
          style={styles.itemTop}
          onPress={() => router.push(`/(app)/listings/${item._id}`)}
        >
          {cover ? (
            <Image source={{ uri: cover.url }} style={styles.thumb} resizeMode="cover" />
          ) : (
            <View style={styles.thumbPlaceholder}>
              <Ionicons name="image-outline" size={IconSizes.md} color={Colors.textTertiary} />
            </View>
          )}

          <View style={styles.itemInfo}>
            <View style={styles.badgeRow}>
              <StatusBadge status={item.status} />
              {!item.isActive ? <StatusBadge status="Inactive" label="Inactive" /> : null}
            </View>
            <Text style={styles.itemTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.itemPrice} numberOfLines={1}>
              {formatListingPriceLabel(item)}
            </Text>
            <Text style={styles.itemDate}>Posted {formatShortDate(item.createdAt)}</Text>
          </View>
        </Pressable>

        <View style={styles.actionsWrap}>
          {!isSold ? (
            <AppButton
              title="Edit"
              variant="outline"
              size="sm"
              iconName="create-outline"
              disabled={isBusy}
              onPress={() => router.push(`/(app)/listings/edit/${item._id}`)}
            />
          ) : null}

          {!isSold ? (
            <AppButton
              title={item.isActive ? 'Deactivate' : 'Activate'}
              variant="outline"
              size="sm"
              iconName={item.isActive ? 'eye-off-outline' : 'eye-outline'}
              loading={isBusy}
              disabled={isBusy}
              onPress={() => void handleToggleVisibility(item)}
            />
          ) : null}

          {item.status === 'AVAILABLE' ? (
            <AppButton
              title="Reserve"
              variant="outline"
              size="sm"
              iconName="bookmark-outline"
              disabled={isBusy}
              onPress={() => void handleStatusChange(item, 'RESERVED')}
            />
          ) : null}

          {item.status === 'RESERVED' ? (
            <AppButton
              title="Release"
              variant="outline"
              size="sm"
              iconName="refresh-outline"
              disabled={isBusy}
              onPress={() => void handleStatusChange(item, 'AVAILABLE')}
            />
          ) : null}

          {!isSold ? (
            <AppButton
              title="Mark Sold"
              variant="secondary"
              size="sm"
              iconName="checkmark-done-outline"
              disabled={isBusy}
              onPress={() => setPendingAction({ type: 'MARK_SOLD', listing: item })}
            />
          ) : null}

          <AppButton
            title="Delete"
            variant="danger"
            size="sm"
            iconName="trash-outline"
            disabled={isBusy}
            onPress={() => setPendingAction({ type: 'DELETE', listing: item })}
          />
        </View>
      </View>
    );
  };

  return (
    <ScreenContainer
      padded={false}
      edges={['top', 'bottom']}
      header={
        <ScreenHeader
          title="My Listings"
          subtitle="Manage your campus items"
          showBack
          rightAction={
            <AppButton
              title="New"
              size="sm"
              iconName="add"
              onPress={() => router.push('/(app)/(tabs)/sell')}
            />
          }
        />
      }
    >
      <View style={styles.tabsBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
        >
          {FILTER_TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {actionError ? (
        <View style={styles.errorBannerPad}>
          <BannerMessage variant="error" message={actionError} />
        </View>
      ) : null}

      {isLoading ? (
        <LoadingState message="Loading your listings..." />
      ) : loadError ? (
        <ErrorState
          message={loadError}
          onRetry={() => void fetchListings(activeTab)}
        />
      ) : (
        <FlatList
          data={listings}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="pricetag-outline"
              title="No listings here yet"
              description={
                activeTab === 'ALL'
                  ? 'Publish your first textbook, gadget, or dorm item to get started.'
                  : `You do not have any ${activeTab.toLowerCase()} listings.`
              }
              actionLabel="Create Listing"
              onActionPress={() => router.push('/(app)/(tabs)/sell')}
            />
          }
        />
      )}

      <ConfirmDialog
        visible={Boolean(pendingAction)}
        title={
          pendingAction?.type === 'DELETE'
            ? 'Delete Listing?'
            : 'Mark Listing as Sold?'
        }
        message={
          pendingAction?.type === 'DELETE'
            ? `Are you sure you want to delete "${pendingAction.listing.title}"? It will be removed from marketplace discovery.`
            : `Once "${pendingAction?.listing.title}" is marked Sold, it cannot be edited or reopened.`
        }
        confirmLabel={pendingAction?.type === 'DELETE' ? 'Delete' : 'Mark Sold'}
        variant={pendingAction?.type === 'DELETE' ? 'danger' : 'default'}
        loading={Boolean(busyListingId)}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => {
          if (!pendingAction) return;
          if (pendingAction.type === 'DELETE') {
            void handleDeleteConfirm(pendingAction.listing);
          } else {
            void handleStatusChange(pendingAction.listing, 'SOLD');
          }
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  tabsBar: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  tabsContent: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    gap: Spacing.sm,
  },
  tabPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 3,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  tabPillActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryFaded,
  },
  tabText: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  tabTextActive: {
    color: Colors.primaryDark,
    fontWeight: Typography.weights.semibold,
  },
  errorBannerPad: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    flexGrow: 1,
  },
  itemCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.md,
    ...Shadows.sm,
  },
  itemTop: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  thumb: {
    width: 84,
    height: 84,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceMuted,
  },
  thumbPlaceholder: {
    width: 84,
    height: 84,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  itemTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  itemPrice: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  itemDate: {
    fontSize: Typography.sizes.xs,
    color: Colors.textTertiary,
  },
  actionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.sm,
  },
});
