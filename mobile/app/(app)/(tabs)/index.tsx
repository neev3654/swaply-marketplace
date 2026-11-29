import React, { useCallback, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  BrandLogo,
  CategoryCard,
  EmptyState,
  ErrorState,
  ProductCard,
  ProductCardSkeleton,
  ScreenContainer,
  SearchBar,
  SectionHeader,
  type ProductCardItem,
} from '@/components';
import {
  BorderRadius,
  CATEGORIES,
  Colors,
  IconSizes,
  Shadows,
  Spacing,
  Typography,
} from '@/constants';
import { useAuth } from '@/hooks';
import { useFavorites } from '@/contexts';
import {
  listingService,
  listingToCardItem,
  notificationService,
} from '@/services';
import { parseApiError, TextStyles } from '@/utils';
import { localStore } from '@/utils/localStore';

export default function HomeTabScreen() {
  const { user } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();
  const router = useRouter();

  const [listings, setListings] = useState<ProductCardItem[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<ProductCardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Student';

  const loadFeed = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setLoadError(null);

    try {
      const [result, nextUnread, nextRecent] = await Promise.all([
        listingService.discoverListings({
          page: 1,
          limit: 12,
          sort: 'newest',
        }),
        notificationService.getUnreadCount().catch(() => 0),
        localStore.getRecentlyViewed(),
      ]);
      setListings(result.listings.map(listingToCardItem));
      setUnreadCount(nextUnread);
      setRecentlyViewed(nextRecent);
    } catch (error) {
      const parsed = parseApiError(error);
      setLoadError(parsed.message || 'Unable to load marketplace listings.');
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
          await loadFeed(listings.length > 0);
        }
      })();
      return () => {
        active = false;
      };
    }, [loadFeed, listings.length])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    void loadFeed(true);
  };

  const handleToggleSave = useCallback(
    (item: ProductCardItem) => {
      void toggleFavorite(item._id);
    },
    [toggleFavorite]
  );

  const handleOpenListing = useCallback(
    (item: ProductCardItem) => {
      router.push(`/(app)/listings/${item._id}`);
    },
    [router]
  );

  const recentListings = listings.slice(0, 6);

  return (
    <ScreenContainer
      scrollable
      edges={['top']}
      refreshing={isRefreshing}
      onRefresh={handleRefresh}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <BrandLogo size="sm" showWordmark={false} />
          <View style={styles.greetingBlock}>
            <Text style={TextStyles.h3} numberOfLines={1}>
              Hi, {firstName}
            </Text>
            <View style={styles.collegeRow}>
              <Ionicons
                name="school-outline"
                size={IconSizes.xs}
                color={Colors.primary}
              />
              <Text style={styles.collegeText} numberOfLines={1}>
                {user?.college || 'Campus Marketplace'}
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.iconButton}
          onPress={() => router.push('/(app)/notifications')}
          accessibilityRole="button"
          accessibilityLabel="Open notifications"
        >
          <Ionicons
            name="notifications-outline"
            size={IconSizes.md + 2}
            color={Colors.textPrimary}
          />
          {unreadCount > 0 ? (
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      {/* Search Entry -> Navigates to Explore */}
      <View style={styles.searchSection}>
        <SearchBar
          value=""
          onChangeText={() => {}}
          readOnlyPress={() => router.push('/(app)/(tabs)/explore')}
        />
      </View>

      {/* Quick Navigation Shortcuts */}
      <View style={styles.quickRow}>
        <TouchableOpacity
          style={styles.quickCard}
          onPress={() => router.push('/(app)/listings/mine')}
          activeOpacity={0.8}
        >
          <View style={styles.quickIcon}>
            <Ionicons name="pricetags-outline" size={IconSizes.md} color={Colors.primary} />
          </View>
          <View style={styles.quickText}>
            <Text style={styles.quickTitle}>My Listings</Text>
            <Text style={styles.quickSub}>Manage items</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.quickCard}
          onPress={() => router.push('/(app)/enquiries')}
          activeOpacity={0.8}
        >
          <View style={[styles.quickIcon, styles.quickIconAmber]}>
            <Ionicons
              name="chatbubbles-outline"
              size={IconSizes.md}
              color={Colors.secondaryDark}
            />
          </View>
          <View style={styles.quickText}>
            <Text style={styles.quickTitle}>Enquiries</Text>
            <Text style={styles.quickSub}>Offers & chats</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Category Shortcuts */}
      <SectionHeader
        title="Categories"
        actionLabel="Explore all"
        onActionPress={() => router.push('/(app)/(tabs)/explore')}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalRow}
        style={styles.sectionBlock}
      >
        {CATEGORIES.map((category) => (
          <CategoryCard
            key={category}
            label={category}
            onPress={() =>
              router.push({
                pathname: '/(app)/(tabs)/explore',
                params: { category },
              })
            }
          />
        ))}
      </ScrollView>

      {isLoading ? (
        <View style={styles.skeletonGrid}>
          <View style={styles.gridItem}>
            <ProductCardSkeleton />
          </View>
          <View style={styles.gridItem}>
            <ProductCardSkeleton />
          </View>
        </View>
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={() => void loadFeed()} />
      ) : listings.length === 0 ? (
        <EmptyState
          icon="storefront-outline"
          title="No listings posted yet"
          description="Be the first student on campus to list a textbook, gadget, or dorm item."
          actionLabel="Sell an Item"
          onActionPress={() => router.push('/(app)/(tabs)/sell')}
        />
      ) : (
        <>
          <SectionHeader
            title="Recently Added"
            actionLabel="See more"
            onActionPress={() => router.push('/(app)/(tabs)/explore')}
          />
          <FlatList
            horizontal
            data={recentListings}
            keyExtractor={(item) => item._id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalRow}
            style={styles.sectionBlock}
            renderItem={({ item }) => (
              <ProductCard
                item={item}
                isSaved={isFavorite(item._id)}
                onPress={handleOpenListing}
                onToggleSave={handleToggleSave}
                style={styles.horizontalCard}
              />
            )}
          />

          <SectionHeader
            title="Available on Campus"
            actionLabel="Browse all"
            onActionPress={() => router.push('/(app)/(tabs)/explore')}
          />
          <View style={styles.grid}>
            {listings.map((item) => (
              <ProductCard
                key={item._id}
                item={item}
                isSaved={isFavorite(item._id)}
                onPress={handleOpenListing}
                onToggleSave={handleToggleSave}
                style={styles.gridItem}
              />
            ))}
          </View>

          {recentlyViewed.length > 0 ? (
            <View style={styles.recentSection}>
              <SectionHeader
                title="Recently Viewed"
                actionLabel="Clear"
                onActionPress={() => {
                  setRecentlyViewed([]);
                  void localStore.clearRecentlyViewed();
                }}
              />
              <FlatList
                horizontal
                data={recentlyViewed}
                keyExtractor={(item) => `rv-${item._id}`}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalRow}
                renderItem={({ item }) => (
                  <ProductCard
                    item={item}
                    isSaved={isFavorite(item._id)}
                    onPress={handleOpenListing}
                    onToggleSave={handleToggleSave}
                    style={styles.horizontalCard}
                  />
                )}
              />
            </View>
          ) : null}
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  greetingBlock: {
    flex: 1,
  },
  collegeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  collegeText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    flex: 1,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.sm,
  },
  bellBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    color: Colors.textInverse,
    fontSize: 10,
    fontWeight: Typography.weights.bold,
  },
  searchSection: {
    marginBottom: Spacing.lg,
  },
  quickRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  quickCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  quickIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickIconAmber: {
    backgroundColor: Colors.secondaryLight,
  },
  quickText: {
    flex: 1,
  },
  quickTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  quickSub: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  sectionBlock: {
    marginBottom: Spacing.xl,
  },
  recentSection: {
    marginTop: Spacing.xl,
  },
  horizontalRow: {
    gap: Spacing.md,
    paddingRight: Spacing.sm,
  },
  horizontalCard: {
    width: 172,
  },
  skeletonGrid: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  gridItem: {
    width: '48%',
  },
});
