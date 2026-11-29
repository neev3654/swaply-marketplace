import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Image,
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
  BannerMessage,
  EmptyState,
  ErrorState,
  LoadingState,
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
import { useFavorites } from '@/contexts';
import { formatListingPrice } from '@/utils';
import type { FavoriteItem } from '@/types';

function getAvailabilityBadgeLabel(item: FavoriteItem): string {
  switch (item.availabilityState) {
    case 'DELETED':
      return 'Removed';
    case 'INACTIVE':
      return 'Inactive';
    case 'SOLD':
      return 'Sold';
    case 'RESERVED':
      return 'Reserved';
    case 'AVAILABLE':
    default:
      return 'Available';
  }
}

export default function SavedTabScreen() {
  const router = useRouter();
  const { favorites, isLoading, error, removeFavorite, refreshFavorites } =
    useFavorites();
  const [isRefreshing, setIsRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void refreshFavorites();
    }, [refreshFavorites])
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshFavorites();
    setIsRefreshing(false);
  };

  const renderFavoriteItem = ({ item }: { item: FavoriteItem }) => {
    const listing = item.listing;
    const coverUrl = listing
      ? (listing.images.find((img) => img.isPrimary) ?? listing.images[0])?.url
      : undefined;
    const displayTitle = listing ? listing.title : item.snapshot.title;
    const displayCategory = listing ? listing.category : item.snapshot.category;
    const canOpenDetails = Boolean(item.isAvailable && listing);

    return (
      <View style={[styles.card, !item.isAvailable && styles.cardUnavailable]}>
        <Pressable
          style={styles.rowTop}
          disabled={!canOpenDetails}
          onPress={() => {
            if (canOpenDetails) {
              router.push(`/(app)/listings/${item.listingId}`);
            }
          }}
        >
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={styles.thumb} resizeMode="cover" />
          ) : (
            <View style={styles.thumbPlaceholder}>
              <Ionicons
                name={item.isAvailable ? 'image-outline' : 'ban-outline'}
                size={IconSizes.md}
                color={Colors.textTertiary}
              />
            </View>
          )}

          <View style={styles.infoCol}>
            <View style={styles.badgeRow}>
              <StatusBadge
                status={item.availabilityState}
                label={getAvailabilityBadgeLabel(item)}
              />
              <StatusBadge status={displayCategory} label={displayCategory} />
            </View>

            <Text style={styles.title} numberOfLines={2}>
              {displayTitle}
            </Text>

            {listing ? (
              <Text style={styles.price}>
                {formatListingPrice(listing.price, listing.listingType)}
              </Text>
            ) : (
              <Text style={styles.unavailableText}>
                {item.unavailableReason || 'This item is no longer available.'}
              </Text>
            )}

            {listing && !item.isAvailable && item.unavailableReason ? (
              <Text style={styles.unavailableText}>{item.unavailableReason}</Text>
            ) : null}
          </View>
        </Pressable>

        <View style={styles.actionsRow}>
          {canOpenDetails ? (
            <AppButton
              title="View Details"
              variant="outline"
              size="sm"
              iconName="eye-outline"
              onPress={() => router.push(`/(app)/listings/${item.listingId}`)}
              style={styles.actionBtn}
            />
          ) : null}
          <AppButton
            title="Remove"
            variant="danger"
            size="sm"
            iconName="trash-outline"
            onPress={() => void removeFavorite(item.listingId)}
            style={styles.actionBtn}
          />
        </View>
      </View>
    );
  };

  return (
    <ScreenContainer
      padded={false}
      edges={['top']}
      header={
        <ScreenHeader
          title="Saved"
          subtitle={`${favorites.length} ${favorites.length === 1 ? 'item' : 'items'} bookmarked`}
        />
      }
    >
      {error && favorites.length > 0 ? (
        <View style={styles.bannerWrap}>
          <BannerMessage variant="error" message={error} />
        </View>
      ) : null}

      {isLoading && favorites.length === 0 ? (
        <LoadingState message="Loading saved listings..." />
      ) : error && favorites.length === 0 ? (
        <ErrorState message={error} onRetry={() => void refreshFavorites()} />
      ) : (
        <FlatList
          data={favorites}
          keyExtractor={(item) => item.listingId}
          renderItem={renderFavoriteItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void handleRefresh()}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="heart-outline"
              title="No saved listings yet"
              description="Tap the heart icon on any listing to save it here and track availability."
              actionLabel="Explore Marketplace"
              onActionPress={() => router.push('/(app)/(tabs)/explore')}
            />
          }
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  bannerWrap: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    flexGrow: 1,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.md,
    ...Shadows.sm,
  },
  cardUnavailable: {
    opacity: 0.85,
    backgroundColor: Colors.surfaceMuted,
  },
  rowTop: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  thumb: {
    width: 82,
    height: 82,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceMuted,
  },
  thumbPlaceholder: {
    width: 82,
    height: 82,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  title: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  price: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  unavailableText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
  },
});
