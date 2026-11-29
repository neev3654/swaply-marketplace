import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  BannerMessage,
  CategoryCard,
  EmptyState,
  ProductCard,
  ProductCardSkeleton,
  ScreenContainer,
  ScreenHeader,
  SearchBar,
  StatusBadge,
  type ProductCardItem,
} from '@/components';
import { CATEGORIES, Colors, IconSizes, Spacing } from '@/constants';
import { SAMPLE_LISTINGS } from '@/data/mockMarketplace';

export default function ExploreTabScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();

  const [query, setQuery] = useState('');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [showSkeletonPreview, setShowSkeletonPreview] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>(['sample-2']);

  const selectedCategory = params.category || 'All';

  const handleSelectCategory = (category: string) => {
    router.setParams({ category: category === 'All' ? undefined : category });
  };

  const filteredListings = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return SAMPLE_LISTINGS.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      const matchesQuery =
        !normalizedQuery ||
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.description.toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesQuery;
    });
  }, [query, selectedCategory]);

  const handleToggleSave = (item: ProductCardItem) => {
    setSavedIds((prev) =>
      prev.includes(item._id)
        ? prev.filter((id) => id !== item._id)
        : [...prev, item._id]
    );
  };

  const resetFilters = () => {
    setQuery('');
    router.setParams({ category: undefined });
  };

  return (
    <ScreenContainer
      scrollable
      edges={['top']}
      header={
        <ScreenHeader
          title="Explore"
          subtitle="Search & filter UI preview"
          rightAction={
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.headerIconBtn}
                onPress={() => setShowSkeletonPreview((prev) => !prev)}
                accessibilityRole="button"
                accessibilityLabel="Toggle skeleton preview"
              >
                <Ionicons
                  name={showSkeletonPreview ? 'eye-off-outline' : 'sparkles-outline'}
                  size={IconSizes.md}
                  color={showSkeletonPreview ? Colors.primary : Colors.textSecondary}
                />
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
      <View style={styles.searchWrapper}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search sample items by title..."
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
        style={styles.chipsScroll}
      >
        {['All', ...CATEGORIES].map((category) => (
          <CategoryCard
            key={category}
            label={category}
            variant="pill"
            selected={selectedCategory === category}
            onPress={() => handleSelectCategory(category)}
          />
        ))}
      </ScrollView>

      <View style={styles.statusRow}>
        <StatusBadge status="Placeholder" label="Sample Preview" />
      </View>

      <BannerMessage
        variant="info"
        message="Marketplace discovery API, price range filters, sorting, and pagination will connect here in an upcoming phase."
      />

      {showSkeletonPreview ? (
        <View style={layout === 'grid' ? styles.grid : styles.list}>
          {[1, 2, 3, 4].map((key) => (
            <View key={key} style={layout === 'grid' ? styles.gridItem : undefined}>
              <ProductCardSkeleton layout={layout} />
            </View>
          ))}
        </View>
      ) : filteredListings.length === 0 ? (
        <EmptyState
          icon="search-outline"
          title="No sample items match"
          description="Try clearing your search term or switching back to All categories."
          actionLabel="Reset Filters"
          onActionPress={resetFilters}
        />
      ) : (
        <View style={layout === 'grid' ? styles.grid : styles.list}>
          {filteredListings.map((item) => (
            <View key={item._id} style={layout === 'grid' ? styles.gridItem : undefined}>
              <ProductCard
                item={item}
                layout={layout}
                isSaved={savedIds.includes(item._id)}
                onToggleSave={handleToggleSave}
                onPress={(selected) =>
                  router.push({
                    pathname: '/(app)/listings/[id]',
                    params: { id: selected._id },
                  })
                }
              />
            </View>
          ))}
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrapper: {
    marginBottom: Spacing.md,
  },
  chipsScroll: {
    marginBottom: Spacing.md,
  },
  chipsRow: {
    gap: Spacing.sm,
    paddingRight: Spacing.sm,
  },
  statusRow: {
    marginBottom: Spacing.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  gridItem: {
    width: '48%',
  },
  list: {
    gap: Spacing.md,
  },
});
