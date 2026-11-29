import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  CategoryCard,
  countActiveFilters,
  DEFAULT_MARKETPLACE_FILTERS,
  EmptyState,
  ErrorState,
  FilterSortModal,
  ProductCard,
  ProductCardSkeleton,
  ScreenContainer,
  ScreenHeader,
  SearchBar,
  type MarketplaceFilters,
  type ProductCardItem,
} from '@/components';
import {
  BorderRadius,
  CATEGORIES,
  Colors,
  IconSizes,
  Spacing,
  Typography,
} from '@/constants';
import { useFavorites } from '@/contexts';
import { listingService, listingToCardItem } from '@/services';
import { parseApiError } from '@/utils';
import { localStore } from '@/utils/localStore';
import type { ListingCategory, PaginationMeta } from '@/types';

const PAGE_LIMIT = 12;
const SEARCH_DEBOUNCE_MS = 350;

export default function ExploreTabScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [filters, setFilters] = useState<MarketplaceFilters>(
    DEFAULT_MARKETPLACE_FILTERS
  );

  const activeCategory = CATEGORIES.includes(params.category as ListingCategory)
    ? (params.category as ListingCategory)
    : undefined;

  const effectiveFilters = useMemo<MarketplaceFilters>(
    () => ({ ...filters, category: activeCategory }),
    [filters, activeCategory]
  );

  const { isFavorite, toggleFavorite } = useFavorites();
  const [items, setItems] = useState<ProductCardItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    void localStore.getRecentSearches().then(setRecentSearches);
  }, []);

  // Sequence counter to discard stale responses from earlier rapid searches
  const requestSeqRef = useRef(0);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchPage = useCallback(
    async (
      page: number,
      mode: 'initial' | 'refresh' | 'append'
    ) => {
      const seq = ++requestSeqRef.current;

      if (mode === 'initial') setIsLoading(true);
      if (mode === 'refresh') setIsRefreshing(true);
      if (mode === 'append') setIsLoadingMore(true);
      if (mode !== 'append') setLoadError(null);

      try {
        const effectiveSort =
          debouncedSearch && effectiveFilters.sort === 'newest'
            ? 'relevance'
            : effectiveFilters.sort;

        const result = await listingService.discoverListings({
          page,
          limit: PAGE_LIMIT,
          category: effectiveFilters.category,
          condition: effectiveFilters.condition,
          listingType: effectiveFilters.listingType,
          minPrice: effectiveFilters.minPricePaise,
          maxPrice: effectiveFilters.maxPricePaise,
          search: debouncedSearch || undefined,
          sort: effectiveSort,
        });

        // Ignore stale responses from superseded queries
        if (seq !== requestSeqRef.current) return;

        const mapped = result.listings.map(listingToCardItem);
        setItems((prev) => (mode === 'append' ? [...prev, ...mapped] : mapped));
        setMeta(result.meta);
      } catch (error) {
        if (seq !== requestSeqRef.current) return;
        const parsed = parseApiError(error);
        setLoadError(parsed.message || 'Unable to load listings.');
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
          setIsLoadingMore(false);
        }
      }
    },
    [debouncedSearch, effectiveFilters]
  );

  useEffect(() => {
    const seq = ++requestSeqRef.current;
    const effectiveSort =
      debouncedSearch && effectiveFilters.sort === 'newest'
        ? 'relevance'
        : effectiveFilters.sort;

    void listingService
      .discoverListings({
        page: 1,
        limit: PAGE_LIMIT,
        category: effectiveFilters.category,
        condition: effectiveFilters.condition,
        listingType: effectiveFilters.listingType,
        minPrice: effectiveFilters.minPricePaise,
        maxPrice: effectiveFilters.maxPricePaise,
        search: debouncedSearch || undefined,
        sort: effectiveSort,
      })
      .then((result) => {
        if (seq !== requestSeqRef.current) return;
        setItems(result.listings.map(listingToCardItem));
        setMeta(result.meta);
        setLoadError(null);
        if (debouncedSearch.length >= 2) {
          void localStore.addRecentSearch(debouncedSearch).then(setRecentSearches);
        }
      })
      .catch((error) => {
        if (seq !== requestSeqRef.current) return;
        const parsed = parseApiError(error);
        setLoadError(parsed.message || 'Unable to load listings.');
      })
      .finally(() => {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
          setIsLoadingMore(false);
        }
      });
  }, [debouncedSearch, effectiveFilters]);

  const handleSelectCategory = (category: string) => {
    const nextCategory =
      category === 'All' ? undefined : (category as ListingCategory);
    router.setParams({ category: nextCategory });
  };

  const handleLoadMore = () => {
    if (isLoading || isRefreshing || isLoadingMore || !meta?.hasNextPage) {
      return;
    }
    void fetchPage(meta.page + 1, 'append');
  };

  const handleResetAll = () => {
    setSearchInput('');
    setDebouncedSearch('');
    router.setParams({ category: undefined });
    setFilters(DEFAULT_MARKETPLACE_FILTERS);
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

  const activeFilterCount = useMemo(
    () => countActiveFilters(effectiveFilters),
    [effectiveFilters]
  );
  const selectedCategoryLabel = activeCategory || 'All';

  return (
    <ScreenContainer
      padded={false}
      edges={['top']}
      header={
        <ScreenHeader
          title="Explore"
          subtitle="Discover campus listings"
          rightAction={
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.headerIconBtn}
                onPress={() => setFilterModalVisible(true)}
                accessibilityRole="button"
                accessibilityLabel="Open filters and sorting"
              >
                <Ionicons
                  name="options-outline"
                  size={IconSizes.md}
                  color={activeFilterCount > 0 ? Colors.primary : Colors.textPrimary}
                />
                {activeFilterCount > 0 ? (
                  <View style={styles.filterBadge}>
                    <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                  </View>
                ) : null}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.headerIconBtn}
                onPress={() =>
                  setLayout((prev) => (prev === 'grid' ? 'list' : 'grid'))
                }
                accessibilityRole="button"
                accessibilityLabel="Switch grid or list layout"
              >
                <Ionicons
                  name={layout === 'grid' ? 'list-outline' : 'grid-outline'}
                  size={IconSizes.md}
                  color={Colors.textPrimary}
                />
              </TouchableOpacity>
            </View>
          }
        />
      }
    >
      <View style={styles.controlsBlock}>
        <SearchBar
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder="Search textbooks, electronics, dorm items..."
        />

        {!searchInput.trim() && recentSearches.length > 0 ? (
          <View style={styles.recentWrap}>
            <View style={styles.recentHeader}>
              <Text style={styles.recentLabel}>Recent Searches</Text>
              <TouchableOpacity
                onPress={() => {
                  setRecentSearches([]);
                  void localStore.clearRecentSearches();
                }}
              >
                <Text style={styles.clearText}>Clear</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recentChipsRow}
            >
              {recentSearches.map((term) => (
                <TouchableOpacity
                  key={term}
                  style={styles.recentChip}
                  onPress={() => setSearchInput(term)}
                >
                  <Ionicons
                    name="time-outline"
                    size={13}
                    color={Colors.textSecondary}
                  />
                  <Text style={styles.recentChipText}>{term}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {['All', ...CATEGORIES].map((category) => (
            <CategoryCard
              key={category}
              label={category}
              variant="pill"
              selected={selectedCategoryLabel === category}
              onPress={() => handleSelectCategory(category)}
            />
          ))}
        </ScrollView>

        {!isLoading && meta ? (
          <View style={styles.resultsBar}>
            <Text style={styles.resultsCount}>
              {meta.total} {meta.total === 1 ? 'listing' : 'listings'} found
            </Text>
            {activeFilterCount > 0 || debouncedSearch ? (
              <TouchableOpacity onPress={handleResetAll}>
                <Text style={styles.clearText}>Reset all</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}
      </View>

      {isLoading ? (
        <View style={styles.skeletonGrid}>
          <View style={styles.gridCard}>
            <ProductCardSkeleton />
          </View>
          <View style={styles.gridCard}>
            <ProductCardSkeleton />
          </View>
          <View style={styles.gridCard}>
            <ProductCardSkeleton />
          </View>
          <View style={styles.gridCard}>
            <ProductCardSkeleton />
          </View>
        </View>
      ) : loadError && items.length === 0 ? (
        <ErrorState
          message={loadError}
          onRetry={() => void fetchPage(1, 'initial')}
        />
      ) : (
        <FlatList
          key={layout}
          data={items}
          numColumns={layout === 'grid' ? 2 : 1}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={layout === 'grid' ? styles.columnWrap : undefined}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void fetchPage(1, 'refresh')}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
          renderItem={({ item }) => (
            <ProductCard
              item={item}
              layout={layout}
              isSaved={isFavorite(item._id)}
              onPress={handleOpenListing}
              onToggleSave={handleToggleSave}
              style={layout === 'grid' ? styles.gridCard : undefined}
            />
          )}
          ListFooterComponent={
            isLoadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={Colors.primary} />
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title="No matching listings"
              description="Try adjusting your search keywords or clearing active filters."
              actionLabel="Reset Filters"
              onActionPress={handleResetAll}
            />
          }
        />
      )}

      {filterModalVisible ? (
        <FilterSortModal
          visible={filterModalVisible}
          filters={effectiveFilters}
          onClose={() => setFilterModalVisible(false)}
          onApply={(next) => {
            router.setParams({ category: next.category });
            setFilters(next);
          }}
        />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  filterBadgeText: {
    color: Colors.textInverse,
    fontSize: 10,
    fontWeight: Typography.weights.bold,
  },
  controlsBlock: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    gap: Spacing.md,
  },
  chipsRow: {
    gap: Spacing.sm,
  },
  resultsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.xs,
  },
  resultsCount: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  clearText: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.primary,
    fontWeight: Typography.weights.semibold,
  },
  recentWrap: {
    gap: Spacing.xs,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recentLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  recentChipsRow: {
    gap: Spacing.xs + 2,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs + 1,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  recentChipText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textPrimary,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    flexGrow: 1,
  },
  columnWrap: {
    gap: Spacing.md,
  },
  gridCard: {
    flex: 1,
    maxWidth: '48%',
  },
  footerLoader: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
});
