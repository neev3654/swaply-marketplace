import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../ui/AppButton';
import { BannerMessage } from '../ui/BannerMessage';
import { BorderRadius, Colors, IconSizes, Shadows, Spacing, Typography } from '@/constants';
import { optimizeListingImage } from '@/utils/imageProcessor';
import type { SelectedUploadImage } from '@/types';

const DEFAULT_MAX_IMAGES = 5;

export interface ImageUploaderProps {
  images: SelectedUploadImage[];
  onChange: (images: SelectedUploadImage[]) => void;
  maxImages?: number;
  isUploading?: boolean;
  error?: string | null;
  disabled?: boolean;
}

export function ImageUploader({
  images,
  onChange,
  maxImages = DEFAULT_MAX_IMAGES,
  isUploading = false,
  error = null,
  disabled = false,
}: ImageUploaderProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const remainingSlots = Math.max(0, maxImages - images.length);
  const isBusy = isUploading || isProcessing || disabled;

  const showPermissionAlert = (sourceName: string) => {
    Alert.alert(
      `${sourceName} Permission Needed`,
      `Swaply needs ${sourceName.toLowerCase()} access so you can attach photos to your listing.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => void Linking.openSettings() },
      ]
    );
  };

  const appendOptimizedAssets = async (assets: ImagePicker.ImagePickerAsset[]) => {
    if (assets.length === 0) return;

    setIsProcessing(true);
    setLocalError(null);

    try {
      const sliced = assets.slice(0, remainingSlots);
      const hasPrimaryAlready = images.some((img) => img.isPrimary);

      const optimized = await Promise.all(
        sliced.map((asset, index) =>
          optimizeListingImage(asset, !hasPrimaryAlready && index === 0)
        )
      );

      onChange([...images, ...optimized]);
    } catch {
      setLocalError('Could not process one or more selected images. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTakePhoto = async () => {
    if (remainingSlots <= 0 || isBusy) return;

    setLocalError(null);
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showPermissionAlert('Camera');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.9,
      allowsEditing: false,
    });

    if (result.canceled || !result.assets?.length) {
      return;
    }

    await appendOptimizedAssets(result.assets);
  };

  const handlePickFromGallery = async () => {
    if (remainingSlots <= 0 || isBusy) return;

    setLocalError(null);
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showPermissionAlert('Photo Library');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remainingSlots,
      quality: 0.9,
    });

    if (result.canceled || !result.assets?.length) {
      return;
    }

    await appendOptimizedAssets(result.assets);
  };

  const handleRemoveImage = (targetId: string) => {
    if (isBusy) return;
    const filtered = images.filter((img) => img.id !== targetId);
    if (filtered.length > 0 && !filtered.some((img) => img.isPrimary)) {
      filtered[0] = { ...filtered[0], isPrimary: true };
    }
    onChange(filtered);
  };

  const handleSetPrimary = (targetId: string) => {
    if (isBusy) return;
    onChange(
      images.map((img) => ({
        ...img,
        isPrimary: img.id === targetId,
      }))
    );
  };

  const handleMoveImage = (index: number, direction: -1 | 1) => {
    if (isBusy) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const reordered = [...images];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    onChange(reordered);
  };

  const displayedError = error || localError;

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Product Photos</Text>
        <Text style={styles.counter}>
          {images.length}/{maxImages} selected
        </Text>
      </View>

      {displayedError ? (
        <BannerMessage variant="error" message={displayedError} />
      ) : null}

      <View style={styles.buttonRow}>
        <AppButton
          title="Camera"
          variant="outline"
          size="sm"
          iconName="camera-outline"
          onPress={() => void handleTakePhoto()}
          disabled={isBusy || remainingSlots === 0}
          style={styles.actionButton}
        />
        <AppButton
          title="Gallery"
          variant="outline"
          size="sm"
          iconName="images-outline"
          onPress={() => void handlePickFromGallery()}
          disabled={isBusy || remainingSlots === 0}
          style={styles.actionButton}
        />
      </View>

      {isProcessing ? (
        <View style={styles.statusRow}>
          <ActivityIndicator size="small" color={Colors.primary} />
          <Text style={styles.statusText}>Optimizing images for upload...</Text>
        </View>
      ) : null}

      {images.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="image-outline" size={IconSizes.lg} color={Colors.textTertiary} />
          <Text style={styles.emptyText}>
            Add up to {maxImages} clear photos. Tap a photo to mark it as the cover image.
          </Text>
        </View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.previewList}
        >
          {images.map((item, index) => (
            <View key={item.id} style={styles.previewCard}>
              <Pressable
                onPress={() => handleSetPrimary(item.id)}
                disabled={isBusy}
                accessibilityRole="button"
                accessibilityLabel={`Set photo ${index + 1} as primary`}
                style={styles.imageWrapper}
              >
                <Image source={{ uri: item.uri }} style={styles.previewImage} resizeMode="cover" />

                {item.isPrimary ? (
                  <View style={styles.primaryBadge}>
                    <Ionicons name="star" size={11} color={Colors.textInverse} />
                    <Text style={styles.primaryBadgeText}>Cover</Text>
                  </View>
                ) : null}

                {isUploading ? (
                  <View style={styles.uploadingOverlay}>
                    <ActivityIndicator size="small" color={Colors.textInverse} />
                  </View>
                ) : null}
              </Pressable>

              <Pressable
                onPress={() => handleRemoveImage(item.id)}
                disabled={isBusy}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Remove photo ${index + 1}`}
                style={styles.removeButton}
              >
                <Ionicons name="close" size={14} color={Colors.textInverse} />
              </Pressable>

              <View style={styles.reorderRow}>
                <Pressable
                  onPress={() => handleMoveImage(index, -1)}
                  disabled={isBusy || index === 0}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Move photo ${index + 1} left`}
                  style={[styles.reorderBtn, index === 0 && styles.reorderBtnDisabled]}
                >
                  <Ionicons
                    name="chevron-back"
                    size={15}
                    color={index === 0 ? Colors.textTertiary : Colors.textPrimary}
                  />
                </Pressable>

                <Pressable
                  onPress={() => handleSetPrimary(item.id)}
                  disabled={isBusy}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="Toggle primary photo"
                  style={styles.reorderBtn}
                >
                  <Ionicons
                    name={item.isPrimary ? 'star' : 'star-outline'}
                    size={14}
                    color={item.isPrimary ? Colors.primary : Colors.textSecondary}
                  />
                </Pressable>

                <Pressable
                  onPress={() => handleMoveImage(index, 1)}
                  disabled={isBusy || index === images.length - 1}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Move photo ${index + 1} right`}
                  style={[
                    styles.reorderBtn,
                    index === images.length - 1 && styles.reorderBtnDisabled,
                  ]}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={15}
                    color={index === images.length - 1 ? Colors.textTertiary : Colors.textPrimary}
                  />
                </Pressable>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  counter: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  statusText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  emptyBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surfaceMuted,
    padding: Spacing.lg,
    alignItems: 'center',
    gap: Spacing.xs + 2,
  },
  emptyText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  previewList: {
    gap: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  previewCard: {
    width: 112,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'visible',
    ...Shadows.sm,
  },
  imageWrapper: {
    width: '100%',
    height: 100,
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceMuted,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  primaryBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  primaryBadgeText: {
    fontSize: 10,
    fontWeight: Typography.weights.bold,
    color: Colors.textInverse,
  },
  uploadingOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButton: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reorderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.xs,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  reorderBtn: {
    padding: 4,
  },
  reorderBtnDisabled: {
    opacity: 0.4,
  },
});
