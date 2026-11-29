import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AppButton,
  ListingForm,
  ScreenContainer,
  ScreenHeader,
  type ListingFormValues,
} from '@/components';
import { BorderRadius, Colors, Shadows, Spacing } from '@/constants';
import { listingService } from '@/services';
import { parseApiError } from '@/utils';

export default function SellTabScreen() {
  const router = useRouter();
  const [formKey, setFormKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleCreateListing = async (values: ListingFormValues) => {
    if (isSubmitting) return;
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await listingService.createListingWithImages(
        {
          title: values.title,
          description: values.description,
          category: values.category,
          condition: values.condition,
          listingType: values.listingType,
          price: values.pricePaise,
          exchangePreference: values.exchangePreference,
        },
        values.images
      );

      // Reset form and navigate to My Listings to display the newly published item
      setFormKey((prev) => prev + 1);
      router.push('/(app)/listings/mine');
    } catch (error) {
      const parsed = parseApiError(error);
      setSubmitError(parsed.message || 'Could not publish listing. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScreenContainer
      scrollable
      keyboardAvoiding
      edges={['top']}
      header={
        <ScreenHeader
          title="Sell an Item"
          subtitle="Publish to campus marketplace"
          rightAction={
            <AppButton
              title="My Listings"
              variant="outline"
              size="sm"
              onPress={() => router.push('/(app)/listings/mine')}
            />
          }
        />
      }
    >
      <View style={styles.card}>
        <ListingForm
          key={formKey}
          mode="create"
          isSubmitting={isSubmitting}
          submitError={submitError}
          onSubmit={handleCreateListing}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    ...Shadows.sm,
  },
});
