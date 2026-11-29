import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  BannerMessage,
  EmptyState,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';
import { Spacing } from '@/constants';

export default function SavedTabScreen() {
  const router = useRouter();

  return (
    <ScreenContainer
      scrollable
      edges={['top']}
      header={
        <ScreenHeader
          title="Saved"
          subtitle="Bookmarked campus items"
          rightAction={<StatusBadge status="Placeholder" />}
        />
      }
    >
      <View style={styles.bannerWrap}>
        <BannerMessage
          variant="info"
          message="Saved favorites persistence and status handling for sold, reserved, and inactive items will be implemented in an upcoming phase."
        />
      </View>

      <EmptyState
        icon="heart-outline"
        title="No saved listings yet"
        description="Bookmark items while browsing to compare prices or send enquiries later."
        actionLabel="Explore Marketplace"
        onActionPress={() => router.push('/(app)/(tabs)/explore')}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  bannerWrap: {
    marginBottom: Spacing.md,
  },
});
