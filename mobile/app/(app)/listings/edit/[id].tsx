import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  PlaceholderFeatureCard,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';

export default function EditListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  return (
    <ScreenContainer
      scrollable
      header={
        <ScreenHeader
          title="Edit Listing"
          subtitle={`Listing #${id || 'draft'}`}
          showBack
          rightAction={<StatusBadge status="Placeholder" />}
        />
      }
    >
      <PlaceholderFeatureCard
        icon="create-outline"
        title="Listing Editor Coming Soon"
        description="Owners will be able to update item details, images, and availability from this screen."
        plannedItems={[
          'Edit title, description, price, condition, and category',
          'Add or remove listing photos via Cloudinary',
          'Update sale status (Available, Reserved, Sold)',
          'Activate or deactivate listing visibility',
        ]}
        primaryActionLabel="Go to Dashboard"
        onPrimaryAction={() => router.replace('/(app)/dashboard')}
      />
    </ScreenContainer>
  );
}
