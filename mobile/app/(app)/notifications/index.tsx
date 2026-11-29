import React from 'react';
import { useRouter } from 'expo-router';
import {
  PlaceholderFeatureCard,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';

export default function NotificationsScreen() {
  const router = useRouter();

  return (
    <ScreenContainer
      scrollable
      header={
        <ScreenHeader
          title="Notifications"
          subtitle="Marketplace activity alerts"
          showBack
          rightAction={<StatusBadge status="Placeholder" />}
        />
      }
    >
      <PlaceholderFeatureCard
        icon="notifications-outline"
        title="Activity Notifications Coming Soon"
        description="Receive updates when sellers respond to your enquiries or new offers arrive."
        plannedItems={[
          'Seller accepted or rejected offer alerts',
          'New enquiry alerts on your active listings',
          'Reservation status change updates',
        ]}
        primaryActionLabel="Back to Home"
        onPrimaryAction={() => router.replace('/(app)/(tabs)')}
      />
    </ScreenContainer>
  );
}
