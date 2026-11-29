import apiClient from './api';
import type {
  ApiSuccessResponse,
  FavoriteItem,
  FavoritesListResponseData,
  PaginationMeta,
  SaveFavoriteResponseData,
} from '@/types';

export const favoriteService = {
  async getFavorites(
    page = 1,
    limit = 50
  ): Promise<{ favorites: FavoriteItem[]; meta: PaginationMeta }> {
    const response = await apiClient.get<
      ApiSuccessResponse<FavoritesListResponseData> & { meta?: PaginationMeta }
    >('/favorites', { params: { page, limit } });

    return {
      favorites: response.data.data.favorites,
      meta: response.data.meta ?? {
        page,
        limit,
        total: response.data.data.favorites.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  async saveFavorite(listingId: string): Promise<FavoriteItem> {
    const response = await apiClient.post<
      ApiSuccessResponse<SaveFavoriteResponseData>
    >(`/favorites/${listingId}`);
    return response.data.data.favorite;
  },

  async removeFavorite(listingId: string): Promise<void> {
    await apiClient.delete(`/favorites/${listingId}`);
  },
};
