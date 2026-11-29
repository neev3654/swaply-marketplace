import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  PlaceholderFeatureCard,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';
import { BorderRadius, Colors, Shadows, Spacing, Typography } from '@/constants';

export default function DashboardScreen() {
  const router = useRouter();

  return (
    <ScreenContainer
      scrollable
      header={
        <ScreenHeader
          title="Seller Dashboard"
          subtitle="Marketplace activity overview"
          showBack
          rightAction={<StatusBadge status="Placeholder" />}
        />
      }
    >
      <View style={styles.statsRow}>
        <StatTile label="Active" value="—" color={Colors.available} />
        <StatTile label="Reserved" value="—" color={Colors.reserved} />
        <StatTile label="Sold" value="—" color={Colors.sold} />
      </View>

      <PlaceholderFeatureCard
        icon="stats-chart-outline"
        title="Dashboard Analytics Coming Soon"
        description="Track your listings, pending enquiries, and offer responses in one place."
        plannedItems={[
          'Live counts for active, reserved, and sold listings',
          'Quick status toggles and listing management shortcuts',
          'Pending offers and received enquiries summary',
        ]}
        primaryActionLabel="View Enquiries"
        onPrimaryAction={() => router.push('/(app)/enquiries')}
        secondaryActionLabel="Open Sell Tab"
        onSecondaryAction={() => router.replace('/(app)/(tabs)/sell')}
      />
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
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  statTile: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    alignItems: 'center',
    ...Shadows.sm,
  },
  statValue: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
  },
  statLabel: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.semibold,
    marginTop: 2,
  },
});
