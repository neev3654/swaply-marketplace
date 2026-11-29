import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  PlaceholderFeatureCard,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';
import { SAMPLE_LISTINGS } from '@/data/mockMarketplace';
import { useAuth } from '@/hooks';

export default function SellerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();

  const isCurrentUser = user && id === user._id;
  const sampleSeller = SAMPLE_LISTINGS.find((item) => item.sellerId === id);
  const displayName = isCurrentUser
    ? user.name
    : sampleSeller?.sellerName || 'Student Seller';
  const displayCollege = isCurrentUser
    ? user.college
    : sampleSeller?.sellerCollege || 'Campus Member';

  return (
    <ScreenContainer
      scrollable
      header={
        <ScreenHeader
          title="Seller Profile"
          subtitle={`${displayName} · ${displayCollege}`}
          showBack
          rightAction={<StatusBadge status="Placeholder" />}
        />
      }
    >
      <PlaceholderFeatureCard
        icon="person-outline"
        title={`${displayName} (${displayCollege})`}
        description="Public seller profiles will display bio, privacy-controlled contact options, and all active listings by this student."
        plannedItems={[
          'Seller bio, college, and member-since badge',
          'Contact options strictly respecting contactPreferences',
          'Grid of the seller’s active campus listings',
        ]}
        primaryActionLabel="Back to Marketplace"
        onPrimaryAction={() => router.replace('/(app)/(tabs)/explore')}
      />
    </ScreenContainer>
  );
}
