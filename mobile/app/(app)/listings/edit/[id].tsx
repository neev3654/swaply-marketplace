import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  BannerMessage,
  ConfirmDialog,
  ErrorState,
  ListingForm,
  LoadingState,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
  type ListingFormInitialValues,
  type ListingFormValues,
} from '@/components';
import { BorderRadius, Colors, Shadows, Spacing } from '@/constants';
import { AuthContext } from '@/contexts';
import { listingService } from '@/services';
import { parseApiError } from '@/utils';
import type { Listing, SelectedUploadImage } from '@/types';

async function fetchListingForEdit(
  listingId: string | undefined,
  currentUserId: string | undefined
): Promise<{ listing: Listing | null; error: string | null }> {
  if (!listingId) {
    return { listing: null, error: 'Invalid listing ID.' };
  }

  try {
    const data = await listingService.getListingById(listingId);
    const sellerId =
      typeof data.seller === 'string' ? data.seller : data.seller?._id;
    if (currentUserId && sellerId && sellerId !== currentUserId) {
      return {
        listing: null,
        error: 'You do not have permission to edit this listing.',
      };
    }
    return { listing: data, error: null };
  } catch (error) {
    const parsed = parseApiError(error);
    return {
      listing: null,
      error: parsed.message || 'Could not load listing details.',
    };
  }
}

export default function EditListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const auth = useContext(AuthContext);
  const currentUserId = auth?.user?._id;

  const [listing, setListing] = useState<Listing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [discardDialogVisible, setDiscardDialogVisible] = useState(false);
  const allowLeaveRef = useRef(false);

  useEffect(() => {
    let active = true;

    void fetchListingForEdit(id, currentUserId).then((result) => {
      if (!active) return;
      setListing(result.listing);
      setLoadError(result.error);
      setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, [id, currentUserId, reloadNonce]);

  // Intercept Android hardware back press when there are unsaved changes
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (allowLeaveRef.current || !hasUnsavedChanges || isSubmitting) {
        return false;
      }
      setDiscardDialogVisible(true);
      return true;
    });

    return () => sub.remove();
  }, [hasUnsavedChanges, isSubmitting]);

  const handleBackPress = () => {
    if (allowLeaveRef.current || !hasUnsavedChanges || isSubmitting) {
      router.back();
      return;
    }
    setDiscardDialogVisible(true);
  };

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError(null);
    setReloadNonce((n) => n + 1);
  };

  const initialValues = useMemo<ListingFormInitialValues | undefined>(() => {
    if (!listing) return undefined;

    const existingImages: SelectedUploadImage[] = listing.images.map((img, idx) => ({
      id: img.publicId || `existing-${idx}`,
      uri: img.url,
      fileName: `existing-${idx}.jpg`,
      mimeType: 'image/jpeg',
      width: img.width ?? undefined,
      height: img.height ?? undefined,
      publicId: img.publicId,
      isExisting: true,
      isPrimary: img.isPrimary,
    }));

    return {
      title: listing.title,
      description: listing.description,
      category: listing.category,
      condition: listing.condition,
      listingType: listing.listingType,
      pricePaise: listing.price,
      exchangePreference: listing.exchangePreference,
      images: existingImages,
    };
  }, [listing]);

  const handleSaveChanges = async (values: ListingFormValues) => {
    if (!id || isSubmitting) return;
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await listingService.updateListingWithImages(
        id,
        {
          title: values.title,
          description: values.description,
          category: values.category,
          condition: values.condition,
          listingType: values.listingType,
          price: values.pricePaise,
          exchangePreference: values.exchangePreference,
        },
        values.images,
        values.removedImagePublicIds
      );

      allowLeaveRef.current = true;
      router.replace('/(app)/listings/mine');
    } catch (error) {
      const parsed = parseApiError(error);
      setSubmitError(parsed.message || 'Could not update listing. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDiscardConfirm = () => {
    setDiscardDialogVisible(false);
    allowLeaveRef.current = true;
    router.back();
  };

  return (
    <ScreenContainer
      scrollable
      keyboardAvoiding
      header={
        <ScreenHeader
          title="Edit Listing"
          subtitle={listing ? listing.title : 'Update item details'}
          showBack
          onBackPress={handleBackPress}
          rightAction={listing ? <StatusBadge status={listing.status} /> : undefined}
        />
      }
    >
      {isLoading ? (
        <LoadingState message="Loading listing details..." />
      ) : loadError || !listing ? (
        <ErrorState
          message={loadError || 'Listing not found.'}
          onRetry={handleRetry}
        />
      ) : listing.status === 'SOLD' ? (
        <View style={styles.card}>
          <BannerMessage
            variant="warning"
            message="This listing has been marked as Sold and can no longer be edited."
          />
        </View>
      ) : (
        <View style={styles.card}>
          <ListingForm
            mode="edit"
            initialValues={initialValues}
            isSubmitting={isSubmitting}
            submitError={submitError}
            onSubmit={handleSaveChanges}
            onDirtyChange={setHasUnsavedChanges}
          />
        </View>
      )}

      <ConfirmDialog
        visible={discardDialogVisible}
        title="Discard Unsaved Changes?"
        message="You have unsaved edits to this listing. Leaving now will discard your changes."
        confirmLabel="Discard"
        cancelLabel="Keep Editing"
        variant="danger"
        onCancel={() => setDiscardDialogVisible(false)}
        onConfirm={handleDiscardConfirm}
      />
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
