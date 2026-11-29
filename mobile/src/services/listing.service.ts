import apiClient from './api';
import type {
  ApiSuccessResponse,
  CreateListingPayload,
  DiscoverListingsQuery,
  Listing,
  ListingResponseData,
  ListingsListResponseData,
  MyListingsQuery,
  PaginationMeta,
  SelectedUploadImage,
  UpdateListingPayload,
  UpdateListingStatusPayload,
  UpdateListingVisibilityPayload,
} from '@/types';
import type { ProductCardItem } from '@/components';

export function listingToCardItem(listing: Listing): ProductCardItem {
  const cover = listing.images.find((img) => img.isPrimary) ?? listing.images[0];
  const sellerCollege =
    typeof listing.seller === 'object' && listing.seller
      ? listing.seller.college
      : undefined;

  return {
    _id: listing._id,
    title: listing.title,
    price: listing.price ?? 0,
    category: listing.category,
    condition: listing.condition,
    listingType: listing.listingType,
    status: listing.status,
    imageUrl: cover?.url,
    college: sellerCollege,
  };
}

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

  async discoverListings(
    query: DiscoverListingsQuery = {}
  ): Promise<{ listings: Listing[]; meta: PaginationMeta }> {
    const params: Record<string, string | number> = {};
    if (query.page !== undefined) params.page = query.page;
    if (query.limit !== undefined) params.limit = query.limit;
    if (query.category) params.category = query.category;
    if (query.condition) params.condition = query.condition;
    if (query.listingType) params.listingType = query.listingType;
    if (query.minPrice !== undefined) params.minPrice = query.minPrice;
    if (query.maxPrice !== undefined) params.maxPrice = query.maxPrice;
    if (query.search?.trim()) params.search = query.search.trim();
    if (query.sort) params.sort = query.sort;

    const response = await apiClient.get<
      ApiSuccessResponse<ListingsListResponseData> & { meta?: PaginationMeta }
    >('/listings', { params });

    return {
      listings: response.data.data.listings,
      meta: response.data.meta ?? {
        page: 1,
        limit: 20,
        total: response.data.data.listings.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  async getMyListings(
    query: MyListingsQuery = {}
  ): Promise<{ listings: Listing[]; meta: PaginationMeta }> {
    const params: Record<string, string | number | boolean> = {};
    if (query.page !== undefined) params.page = query.page;
    if (query.limit !== undefined) params.limit = query.limit;
    if (query.status !== undefined) params.status = query.status;
    if (query.isActive !== undefined) params.isActive = String(query.isActive);

    const response = await apiClient.get<
      ApiSuccessResponse<ListingsListResponseData> & { meta?: PaginationMeta }
    >('/listings/mine', { params });

    return {
      listings: response.data.data.listings,
      meta: response.data.meta ?? {
        page: 1,
        limit: 20,
        total: response.data.data.listings.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  async getListingById(listingId: string): Promise<Listing> {
    const response = await apiClient.get<ApiSuccessResponse<ListingResponseData>>(
      `/listings/${listingId}`
    );
    return response.data.data.listing;
  },

  async getSimilarListings(listingId: string, limit = 6): Promise<Listing[]> {
    const response = await apiClient.get<ApiSuccessResponse<ListingsListResponseData>>(
      `/listings/${listingId}/similar`,
      { params: { limit } }
    );
    return response.data.data.listings;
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

  async updateListingStatus(
    listingId: string,
    payload: UpdateListingStatusPayload
  ): Promise<Listing> {
    const response = await apiClient.patch<ApiSuccessResponse<ListingResponseData>>(
      `/listings/${listingId}/status`,
      payload
    );
    return response.data.data.listing;
  },

  async updateListingVisibility(
    listingId: string,
    payload: UpdateListingVisibilityPayload
  ): Promise<Listing> {
    const response = await apiClient.patch<ApiSuccessResponse<ListingResponseData>>(
      `/listings/${listingId}/visibility`,
      payload
    );
    return response.data.data.listing;
  },

  async deleteListing(listingId: string): Promise<void> {
    await apiClient.delete(`/listings/${listingId}`);
  },
};
