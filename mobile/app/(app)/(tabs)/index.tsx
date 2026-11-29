import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  BannerMessage,
  BrandLogo,
  CategoryCard,
  ProductCard,
  ScreenContainer,
  SearchBar,
  SectionHeader,
  StatusBadge,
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
import { SAMPLE_LISTINGS } from '@/data/mockMarketplace';
import { useAuth } from '@/hooks';
import { TextStyles } from '@/utils';

export default function HomeTabScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [savedIds, setSavedIds] = useState<string[]>(['sample-2']);

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Student';

  const handleToggleSave = (item: ProductCardItem) => {
    setSavedIds((prev) =>
      prev.includes(item._id)
        ? prev.filter((id) => id !== item._id)
        : [...prev, item._id]
    );
  };

  return (
    <ScreenContainer scrollable edges={['top']}>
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
          onPress={() => router.push('/(app)/dashboard')}
          activeOpacity={0.8}
        >
          <View style={styles.quickIcon}>
            <Ionicons name="stats-chart-outline" size={IconSizes.md} color={Colors.primary} />
          </View>
          <View style={styles.quickText}>
            <Text style={styles.quickTitle}>Dashboard</Text>
            <Text style={styles.quickSub}>Listings & stats</Text>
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
            <Text style={styles.quickSub}>Offers & replies</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Categories Strip */}
      <View style={styles.section}>
        <SectionHeader
          title="Browse Categories"
          actionLabel="Explore"
          onActionPress={() => router.push('/(app)/(tabs)/explore')}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryList}
        >
          {CATEGORIES.map((category) => (
            <CategoryCard
              key={category}
              label={category}
              variant="tile"
              onPress={() =>
                router.push({
                  pathname: '/(app)/(tabs)/explore',
                  params: { category },
                })
              }
            />
          ))}
        </ScrollView>
      </View>

      {/* Sample Listings Preview */}
      <View style={styles.section}>
        <View style={styles.previewHeader}>
          <SectionHeader
            title="Campus Feed Preview"
            subtitle="Sample items showcasing card design"
            actionLabel="See all"
            onActionPress={() => router.push('/(app)/(tabs)/explore')}
          />
        </View>

        <BannerMessage
          variant="info"
          message="These listings use local development sample data to preview the UI. Live listings API integration will be added next."
        />

        <View style={styles.grid}>
          {SAMPLE_LISTINGS.map((item) => (
            <View key={item._id} style={styles.gridItem}>
              <ProductCard
                item={item}
                layout="grid"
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

        <View style={styles.devFooter}>
          <StatusBadge status="Placeholder" label="UI & Navigation Preview" />
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
    gap: Spacing.md,
  },
  brandRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  greetingBlock: {
    flex: 1,
  },
  collegeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: 2,
  },
  collegeText: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.primary,
    fontWeight: Typography.weights.medium,
    flex: 1,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.sm,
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
    width: 38,
    height: 38,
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
    fontWeight: Typography.weights.bold,
    color: Colors.textPrimary,
  },
  quickSub: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  categoryList: {
    gap: Spacing.sm + 2,
    paddingRight: Spacing.sm,
  },
  previewHeader: {
    marginBottom: 0,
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
  devFooter: {
    marginTop: Spacing.lg,
    alignItems: 'center',
  },
});
