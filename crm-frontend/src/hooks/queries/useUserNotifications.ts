import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  fetchUserNotificationUnreadCount,
  fetchUserNotifications,
  markAllUserNotificationsRead,
  markUserNotificationRead,
} from '@/api/userNotifications';

export const userNotificationKeys = {
  all: ['user-notifications'] as const,
  list: (limit: number) => [...userNotificationKeys.all, 'list', limit] as const,
  unread: () => [...userNotificationKeys.all, 'unread-count'] as const,
};

export function useUserNotifications(limit = 20) {
  return useQuery({
    queryKey: userNotificationKeys.list(limit),
    queryFn: async () => {
      const response = await fetchUserNotifications(limit);
      return response.data?.data ?? [];
    },
    refetchInterval: 30_000,
  });
}

export function useUserNotificationUnreadCount() {
  return useQuery({
    queryKey: userNotificationKeys.unread(),
    queryFn: async () => {
      const response = await fetchUserNotificationUnreadCount();
      return response.data?.data?.count ?? 0;
    },
    refetchInterval: 30_000,
  });
}

export function useUserNotificationMutations() {
  const queryClient = useQueryClient();

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: userNotificationKeys.all });
    await queryClient.invalidateQueries({ queryKey: ['chats'] });
  };

  const markRead = useMutation({
    mutationFn: (key: string) => markUserNotificationRead(key),
    onSuccess: invalidate,
  });

  const markAllRead = useMutation({
    mutationFn: () => markAllUserNotificationsRead(),
    onSuccess: invalidate,
  });

  return { markRead, markAllRead };
}
