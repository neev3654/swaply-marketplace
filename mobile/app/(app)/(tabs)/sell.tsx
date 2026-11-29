import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AppButton,
  AppInput,
  BannerMessage,
  ImageUploader,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';
import { BorderRadius, Colors, Shadows, Spacing, Typography } from '@/constants';
import { listingService } from '@/services';
import { TextStyles } from '@/utils';
import type { AppApiError, Listing, SelectedUploadImage } from '@/types';

export default function SellTabScreen() {
  const router = useRouter();
  const [title, setTitle] = useState('Campus Textbook Upload Test');
  const [description, setDescription] = useState(
    'Testing camera/gallery optimization and Cloudinary upload.'
  );
  const [images, setImages] = useState<SelectedUploadImage[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedListing, setUploadedListing] = useState<Listing | null>(null);

  const handleTestUpload = async () => {
    setUploadError(null);
    setUploadedListing(null);

    if (title.trim().length < 3) {
      setUploadError('Title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setUploadError('Description must be at least 10 characters.');
      return;
    }
    if (images.length === 0) {
      setUploadError('Select or capture at least one photo to test image upload.');
      return;
    }

    setIsUploading(true);
    try {
      const created = await listingService.createListingWithImages(
        {
          title: title.trim(),
          description: description.trim(),
          category: 'Books',
          condition: 'Like New',
          listingType: 'FREE',
        },
        images
      );
      setUploadedListing(created);
      setImages([]);
    } catch (error) {
      const apiErr = error as AppApiError;
      setUploadError(apiErr?.message || 'Image upload failed. Please try again.');
    } finally {
      setIsUploading(false);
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
          subtitle="Image Upload Test Interface"
          rightAction={<StatusBadge status="Phase 07 Test" />}
        />
      }
    >
      <View style={styles.card}>
        <BannerMessage
          variant="info"
          message="Temporary Phase 07 testing interface for camera/gallery selection, compression, and Cloudinary uploads. Full listing creation arrives in the next phase."
        />

        <AppInput
          label="Test Listing Title"
          value={title}
          onChangeText={setTitle}
          placeholder="Enter item title"
          editable={!isUploading}
        />

        <AppInput
          label="Test Description"
          value={description}
          onChangeText={setDescription}
          placeholder="Describe your item"
          multiline
          editable={!isUploading}
        />

        <ImageUploader
          images={images}
          onChange={setImages}
          maxImages={5}
          isUploading={isUploading}
          error={uploadError}
        />

        <AppButton
          title={isUploading ? 'Uploading to Cloudinary...' : 'Upload Test Listing'}
          iconName="cloud-upload-outline"
          loading={isUploading}
          disabled={isUploading}
          onPress={() => void handleTestUpload()}
        />

        {uploadedListing ? (
          <View style={styles.resultBox}>
            <Text style={[TextStyles.h3, styles.resultTitle]}>
              Uploaded Successfully ({uploadedListing.images.length} images)
            </Text>
            <Text style={styles.resultMeta}>Listing ID: {uploadedListing._id}</Text>
            {uploadedListing.images.map((img, idx) => (
              <View key={img.publicId || idx} style={styles.uploadedRow}>
                <Image source={{ uri: img.url }} style={styles.uploadedThumb} />
                <View style={styles.uploadedInfo}>
                  <Text style={styles.uploadedLabel}>
                    {img.isPrimary ? 'Cover Image' : `Photo ${idx + 1}`}
                  </Text>
                  <Text style={styles.uploadedUrl} numberOfLines={2}>
                    {img.url}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : null}

        <AppButton
          title="Open Seller Dashboard"
          variant="outline"
          iconName="stats-chart-outline"
          onPress={() => router.push('/(app)/dashboard')}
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
    gap: Spacing.lg,
    ...Shadows.sm,
  },
  resultBox: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  resultTitle: {
    color: Colors.success,
  },
  resultMeta: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  uploadedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.surface,
    padding: Spacing.xs + 2,
    borderRadius: BorderRadius.md,
  },
  uploadedThumb: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.surfaceMuted,
  },
  uploadedInfo: {
    flex: 1,
    gap: 2,
  },
  uploadedLabel: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  uploadedUrl: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
});
