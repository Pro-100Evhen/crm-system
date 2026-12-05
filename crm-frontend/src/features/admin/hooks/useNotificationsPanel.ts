import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  useUserNotificationMutations,
  useUserNotificationUnreadCount,
  useUserNotifications,
} from '@/hooks/queries/useUserNotifications';
import { createLogger } from '@/lib/logger';
import type { UserNotification } from '@/types/userNotifications';

const notificationsLog = createLogger('Notifications');

export type NotificationsSurface = 'home' | 'dashboard';

const SURFACE_COPY: Record<NotificationsSurface, { titleKey: string; hintKey: string }> = {
  home: {
    titleKey: 'Home.notificationsTitle',
    hintKey: 'Home.notificationsHint',
  },
  dashboard: {
    titleKey: 'Admin.dashboard.notificationsTitle',
    hintKey: 'Admin.dashboard.notificationsHint',
  },
};

const DEFAULT_FETCH_LIMIT = 15;
const DEFAULT_PREVIEW_LIMIT = 5;

export function useNotificationsPanel(
  surface: NotificationsSurface,
  previewLimit = DEFAULT_PREVIEW_LIMIT,
  fetchLimit = DEFAULT_FETCH_LIMIT,
  onNavigate?: () => void,
) {
  const navigate = useNavigate();
  const copy = SURFACE_COPY[surface];

  const { data: notifications = [], isLoading, isError } = useUserNotifications(fetchLimit);
  const { data: unreadCount = 0 } = useUserNotificationUnreadCount();
  const { markRead, markAllRead } = useUserNotificationMutations();

  const preview = useMemo(
    () => notifications.slice(0, previewLimit),
    [notifications, previewLimit],
  );

  const hasNotes = notifications.some(
    (item) => item.type === 'note' || item.type === 'student_note',
  );
  const hasChats = notifications.some(
    (item) => item.type === 'chat' || item.type === 'friend_request',
  );

  const openNotification = async (item: UserNotification) => {
    notificationsLog.info('open notification', {
      surface,
      key: item.key,
      type: item.type,
      href: item.href,
    });

    if (!item.read && item.type !== 'friend_request') {
      await markRead.mutateAsync(item.key);
    }

    onNavigate?.();
    navigate(item.href);
  };

  return {
    ...copy,
    notifications,
    preview,
    unreadCount,
    isLoading,
    isError,
    hasNotes,
    hasChats,
    openNotification,
    markAllRead,
    logMarkAllRead: () => {
      notificationsLog.info('mark all notifications read', { surface, unreadCount });
    },
  };
}
