import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';
import { BorderRadius, Colors, IconSizes, Shadows, Spacing, Typography } from '@/constants';
import { TextStyles } from '@/utils';

export default function SellTabScreen() {
  const router = useRouter();

  return (
    <ScreenContainer
      scrollable
      edges={['top']}
      header={
        <ScreenHeader
          title="Sell an Item"
          subtitle="Create a student listing"
          rightAction={<StatusBadge status="Placeholder" />}
        />
      }
    >
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="pricetag-outline" size={IconSizes.xl} color={Colors.primary} />
        </View>

        <Text style={[TextStyles.h3, styles.title]}>Listing Creation Coming Soon</Text>
        <Text style={[TextStyles.bodySmall, styles.description]}>
          This screen is a development placeholder for publishing campus listings. Upcoming work will add:
        </Text>

        <View style={styles.featureList}>
          <FeatureLine text="Multiple photo selection and compression" />
          <FeatureLine text="Categories (Books, Electronics, Furniture, Stationery, Other)" />
          <FeatureLine text="Listing types (For Sale, Free, Exchange) and item condition" />
          <FeatureLine text="Draft & active status management from your Dashboard" />
        </View>

        <View style={styles.actions}>
          <AppButton
            title="Open Seller Dashboard"
            iconName="stats-chart-outline"
            onPress={() => router.push('/(app)/dashboard')}
          />
          <AppButton
            title="Browse Sample Listings"
            variant="outline"
            iconName="search-outline"
            onPress={() => router.push('/(app)/(tabs)/explore')}
          />
        </View>
      </View>
    </ScreenContainer>
  );
}

function FeatureLine({ text }: { text: string }) {
  return (
    <View style={styles.featureRow}>
      <Ionicons name="checkmark-circle-outline" size={IconSizes.sm + 2} color={Colors.primary} />
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.sm,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  title: {
    textAlign: 'center',
    marginBottom: Spacing.xs + 2,
  },
  description: {
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  featureList: {
    width: '100%',
    gap: Spacing.md,
    backgroundColor: Colors.surfaceMuted,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.xl,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm + 2,
  },
  featureText: {
    flex: 1,
    fontSize: Typography.sizes.sm,
    color: Colors.textPrimary,
    lineHeight: 19,
  },
  actions: {
    width: '100%',
    gap: Spacing.md,
  },
});
