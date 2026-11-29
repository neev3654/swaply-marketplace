import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AppButton,
  ListingForm,
  ScreenContainer,
  ScreenHeader,
  type ListingFormInitialValues,
  type ListingFormValues,
} from '@/components';
import { BorderRadius, Colors, Shadows, Spacing, Typography } from '@/constants';
import { listingService } from '@/services';
import { parseApiError } from '@/utils';
import { triggerSuccessHaptic } from '@/utils/haptics';
import { localStore, type ListingDraftData } from '@/utils/localStore';

export default function SellTabScreen() {
  const router = useRouter();
  const [formKey, setFormKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [savedDraft, setSavedDraft] = useState<ListingDraftData | null>(null);
  const [restoredValues, setRestoredValues] = useState<
    ListingFormInitialValues | undefined
  >(undefined);

  useEffect(() => {
    let active = true;
    void localStore.getListingDraft().then((draft) => {
      if (active && draft) {
        setSavedDraft(draft);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleResumeDraft = () => {
    if (!savedDraft) return;
    setRestoredValues({
      title: savedDraft.title,
      description: savedDraft.description,
      category: savedDraft.category,
      condition: savedDraft.condition,
      listingType: savedDraft.listingType,
      pricePaise: savedDraft.pricePaise,
      exchangePreference: savedDraft.exchangePreference,
    });
    setSavedDraft(null);
    setFormKey((prev) => prev + 1);
  };

  const handleDiscardDraft = () => {
    setSavedDraft(null);
    void localStore.clearListingDraft();
  };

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

      void triggerSuccessHaptic();
      await localStore.clearListingDraft();
      setRestoredValues(undefined);
      setSavedDraft(null);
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
      {savedDraft ? (
        <View style={styles.draftCard}>
          <Text style={styles.draftTitle}>Resume Unfinished Draft?</Text>
          <Text style={styles.draftSub} numberOfLines={1}>
            {savedDraft.title || 'Untitled draft'} · Saved{' '}
            {new Date(savedDraft.savedAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
          <View style={styles.draftActions}>
            <AppButton
              title="Resume Draft"
              size="sm"
              onPress={handleResumeDraft}
              style={styles.draftBtn}
            />
            <AppButton
              title="Discard"
              variant="outline"
              size="sm"
              onPress={handleDiscardDraft}
              style={styles.draftBtn}
            />
          </View>
        </View>
      ) : null}

      <View style={styles.card}>
        <ListingForm
          key={formKey}
          mode="create"
          initialValues={restoredValues}
          isSubmitting={isSubmitting}
          submitError={submitError}
          onSubmit={handleCreateListing}
          onDraftChange={(draft) => {
            void localStore.saveListingDraft(draft);
          }}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  draftCard: {
    backgroundColor: Colors.primaryFaded,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    padding: Spacing.md,
    gap: Spacing.xs + 2,
    marginBottom: Spacing.md,
  },
  draftTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.primaryDark,
  },
  draftSub: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  draftActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  draftBtn: {
    flex: 1,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    ...Shadows.sm,
  },
});
