import { api } from '@/lib/http/client';
import type { ApiSuccessResponse } from '@/types/auth';
import type { UserNotification } from '@/types/userNotifications';

export async function fetchUserNotifications(limit = 20) {
  return api.get<ApiSuccessResponse<UserNotification[]>>('/api/notifications', {
    params: { limit },
  });
}

export async function fetchUserNotificationUnreadCount() {
  return api.get<ApiSuccessResponse<{ count: number }>>('/api/notifications/unread-count');
}

export async function markUserNotificationRead(key: string) {
  return api.post<ApiSuccessResponse<null>>('/api/notifications/read', { key });
}

export async function markAllUserNotificationsRead() {
  return api.post<ApiSuccessResponse<{ updated: number }>>('/api/notifications/read-all');
}
