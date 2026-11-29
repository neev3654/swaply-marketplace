import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  BannerMessage,
  PlaceholderFeatureCard,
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
import { SAMPLE_LISTINGS } from '@/data/mockMarketplace';
import { formatListingPrice, TextStyles } from '@/utils';

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const sampleItem = SAMPLE_LISTINGS.find((item) => item._id === id);

  return (
    <ScreenContainer
      scrollable
      header={
        <ScreenHeader
          title="Listing Details"
          subtitle={sampleItem ? sampleItem.category : `Item #${id || 'preview'}`}
          showBack
          rightAction={<StatusBadge status="Placeholder" label="Preview" />}
        />
      }
    >
      {sampleItem ? (
        <View style={styles.previewCard}>
          <View style={styles.badgeRow}>
            <StatusBadge status={sampleItem.status} />
            <StatusBadge status={sampleItem.listingType} />
          </View>

          <Text style={[TextStyles.h2, styles.title]}>{sampleItem.title}</Text>
          <Text style={[TextStyles.price, styles.price]}>
            {formatListingPrice(sampleItem.price, sampleItem.listingType)}
          </Text>
          <Text style={styles.meta}>
            Condition: {sampleItem.condition} · {sampleItem.college}
          </Text>
          <Text style={[TextStyles.body, styles.description]}>
            {sampleItem.description}
          </Text>

          <TouchableOpacity
            style={styles.sellerRow}
            onPress={() =>
              router.push({
                pathname: '/(app)/sellers/[id]',
                params: { id: sampleItem.sellerId },
              })
            }
            activeOpacity={0.75}
          >
            <View style={styles.sellerAvatar}>
              <Ionicons name="person-outline" size={IconSizes.md} color={Colors.primary} />
            </View>
            <View style={styles.sellerInfo}>
              <Text style={styles.sellerName}>{sampleItem.sellerName}</Text>
              <Text style={styles.sellerCollege}>{sampleItem.sellerCollege}</Text>
            </View>
            <Ionicons name="chevron-forward" size={IconSizes.md - 2} color={Colors.textTertiary} />
          </TouchableOpacity>
        </View>
      ) : (
        <BannerMessage
          variant="info"
          message={`Viewing placeholder route for listing ID: ${id || 'unknown'}.`}
        />
      )}

      <PlaceholderFeatureCard
        icon="cube-outline"
        title="Full Listing Details Coming Soon"
        description="This route scaffold is ready for full listing integration."
        plannedItems={[
          'Multi-image swipeable gallery',
          'Structured enquiry and price/exchange offer submission',
          'Similar listings carousel and bookmarking',
          'Owner edit/status actions when viewing your own listing',
        ]}
        primaryActionLabel="Preview Edit Listing Route"
        onPrimaryAction={() =>
          router.push({
            pathname: '/(app)/listings/edit/[id]',
            params: { id: String(id || 'sample-1') },
          })
        }
        secondaryActionLabel="Back to Explore"
        onSecondaryAction={() => router.replace('/(app)/(tabs)/explore')}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  previewCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    marginBottom: Spacing.lg,
    ...Shadows.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  title: {
    marginBottom: Spacing.xs,
  },
  price: {
    marginBottom: Spacing.xs,
  },
  meta: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  description: {
    marginBottom: Spacing.lg,
  },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surfaceMuted,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  sellerAvatar: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerInfo: {
    flex: 1,
  },
  sellerName: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  sellerCollege: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.textSecondary,
  },
});
