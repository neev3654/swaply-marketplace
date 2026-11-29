import { manipulateAsync, SaveFormat, type Action } from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';
import type { SelectedUploadImage } from '@/types';

const MAX_IMAGE_DIMENSION = 1440;
const JPEG_COMPRESSION_QUALITY = 0.78;

/**
 * Resize (preserving aspect ratio) and compress a picked/captured image before uploading.
 */
export async function optimizeListingImage(
  asset: ImagePickerAsset,
  isPrimary = false
): Promise<SelectedUploadImage> {
  const actions: Action[] = [];

  if (asset.width && asset.height) {
    if (asset.width >= asset.height && asset.width > MAX_IMAGE_DIMENSION) {
      actions.push({ resize: { width: MAX_IMAGE_DIMENSION } });
    } else if (asset.height > asset.width && asset.height > MAX_IMAGE_DIMENSION) {
      actions.push({ resize: { height: MAX_IMAGE_DIMENSION } });
    }
  }

  const processed = await manipulateAsync(asset.uri, actions, {
    compress: JPEG_COMPRESSION_QUALITY,
    format: SaveFormat.JPEG,
  });

  const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id: uniqueId,
    uri: processed.uri,
    fileName: `listing-${uniqueId}.jpg`,
    mimeType: 'image/jpeg',
    width: processed.width,
    height: processed.height,
    isExisting: false,
    isPrimary,
  };
}
