import apiClient from './api';
import type {
  ApiSuccessResponse,
  CreateListingPayload,
  Listing,
  ListingResponseData,
  SelectedUploadImage,
  UpdateListingPayload,
} from '@/types';

function appendImageFilesToFormData(
  formData: FormData,
  images: SelectedUploadImage[]
): void {
  const newImages = images.filter((img) => !img.isExisting);
  for (const image of newImages) {
    formData.append('images', {
      uri: image.uri,
      name: image.fileName,
      type: image.mimeType || 'image/jpeg',
    } as unknown as Blob);
  }
}

export const listingService = {
  async createListingWithImages(
    payload: CreateListingPayload,
    images: SelectedUploadImage[] = []
  ): Promise<Listing> {
    const formData = new FormData();
    formData.append('title', payload.title);
    formData.append('description', payload.description);
    formData.append('category', payload.category);
    formData.append('condition', payload.condition);
    formData.append('listingType', payload.listingType);

    if (payload.listingType === 'SALE' && typeof payload.price === 'number') {
      formData.append('price', String(payload.price));
    }

    if (payload.listingType === 'EXCHANGE' && payload.exchangePreference) {
      formData.append('exchangePreference', payload.exchangePreference);
    }

    const primaryIndex = images.findIndex((img) => img.isPrimary);
    if (primaryIndex >= 0) {
      formData.append('primaryImageIndex', String(primaryIndex));
    }

    appendImageFilesToFormData(formData, images);

    const response = await apiClient.post<ApiSuccessResponse<ListingResponseData>>(
      '/listings',
      formData,
      { timeout: 45000 }
    );
    return response.data.data.listing;
  },

  async updateListingWithImages(
    listingId: string,
    payload: UpdateListingPayload,
    images: SelectedUploadImage[] = [],
    removeImagePublicIds: string[] = []
  ): Promise<Listing> {
    const formData = new FormData();

    if (payload.title !== undefined) formData.append('title', payload.title);
    if (payload.description !== undefined) formData.append('description', payload.description);
    if (payload.category !== undefined) formData.append('category', payload.category);
    if (payload.condition !== undefined) formData.append('condition', payload.condition);
    if (payload.listingType !== undefined) formData.append('listingType', payload.listingType);
    if (payload.price !== undefined && payload.price !== null) {
      formData.append('price', String(payload.price));
    }
    if (payload.exchangePreference !== undefined) {
      formData.append('exchangePreference', payload.exchangePreference);
    }
    if (removeImagePublicIds.length > 0) {
      formData.append('removeImagePublicIds', JSON.stringify(removeImagePublicIds));
    }

    const primaryImage = images.find((img) => img.isPrimary);
    if (primaryImage?.isExisting && primaryImage.publicId) {
      formData.append('primaryImagePublicId', primaryImage.publicId);
    } else {
      const primaryIndex = images.findIndex((img) => img.isPrimary);
      if (primaryIndex >= 0) {
        formData.append('primaryImageIndex', String(primaryIndex));
      }
    }

    appendImageFilesToFormData(formData, images);

    const response = await apiClient.patch<ApiSuccessResponse<ListingResponseData>>(
      `/listings/${listingId}`,
      formData,
      { timeout: 45000 }
    );
    return response.data.data.listing;
  },
};
