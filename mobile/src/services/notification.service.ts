import apiClient from './api';
import type {
  ApiSuccessResponse,
  NotificationRecord,
  NotificationsListResponseData,
  PaginationMeta,
  UnreadCountResponseData,
} from '@/types';

export const notificationService = {
  async getNotifications(
    page = 1,
    limit = 30
  ): Promise<{ notifications: NotificationRecord[]; meta: PaginationMeta }> {
    const response = await apiClient.get<
      ApiSuccessResponse<NotificationsListResponseData> & { meta?: PaginationMeta }
    >('/notifications', { params: { page, limit } });

    return {
      notifications: response.data.data.notifications,
      meta: response.data.meta ?? {
        page,
        limit,
        total: response.data.data.notifications.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  async getUnreadCount(): Promise<number> {
    const response = await apiClient.get<
      ApiSuccessResponse<UnreadCountResponseData>
    >('/notifications/unread-count');
    return response.data.data.unreadCount;
  },

  async markAsRead(notificationId: string): Promise<NotificationRecord> {
    const response = await apiClient.patch<
      ApiSuccessResponse<{ notification: NotificationRecord }>
    >(`/notifications/${notificationId}/read`);
    return response.data.data.notification;
  },

  async markAllAsRead(): Promise<number> {
    const response = await apiClient.patch<
      ApiSuccessResponse<{ updatedCount: number }>
    >('/notifications/read-all');
    return response.data.data.updatedCount;
  },
};
