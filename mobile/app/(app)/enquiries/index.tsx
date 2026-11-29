import React from 'react';
import { useRouter } from 'expo-router';
import {
  PlaceholderFeatureCard,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';

export default function EnquiriesScreen() {
  const router = useRouter();

  return (
    <ScreenContainer
      scrollable
      header={
        <ScreenHeader
          title="Enquiries & Offers"
          subtitle="Sent and received requests"
          showBack
          rightAction={<StatusBadge status="Placeholder" />}
        />
      }
    >
      <PlaceholderFeatureCard
        icon="chatbubbles-outline"
        title="Enquiries & Offers Coming Soon"
        description="Manage structured buying enquiries, price offers, and exchange proposals."
        plannedItems={[
          'Switch between Received and Sent enquiry tabs',
          'Accept or reject offers with automatic reservation checks',
          'Track Pending, Accepted, and Rejected statuses',
        ]}
        primaryActionLabel="Browse Listings"
        onPrimaryAction={() => router.replace('/(app)/(tabs)/explore')}
      />
    </ScreenContainer>
  );
}
