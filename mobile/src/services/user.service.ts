import apiClient from './api';
import type {
  ApiSuccessResponse,
  Listing,
  ListingsListResponseData,
  PaginationMeta,
  SellerProfileResponseData,
} from '@/types';

export const userService = {
  async getSellerProfile(userId: string): Promise<SellerProfileResponseData> {
    const response = await apiClient.get<ApiSuccessResponse<SellerProfileResponseData>>(
      `/users/${userId}`
    );
    return response.data.data;
  },

  async getSellerListings(
    userId: string,
    page = 1,
    limit = 20
  ): Promise<{ listings: Listing[]; meta: PaginationMeta }> {
    const response = await apiClient.get<
      ApiSuccessResponse<ListingsListResponseData> & { meta?: PaginationMeta }
    >(`/users/${userId}/listings`, { params: { page, limit } });

    return {
      listings: response.data.data.listings,
      meta: response.data.meta ?? {
        page,
        limit,
        total: response.data.data.listings.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },
};
