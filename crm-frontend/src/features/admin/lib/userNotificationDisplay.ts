import { createElement } from 'react';
import { Briefcase, MessageSquare, StickyNote, UserCheck, UserPlus } from 'lucide-react';
import type { TFunction } from 'i18next';

import { resolveAdminNoteColor } from '@/features/admin/lib/adminNoteDisplay';
import type { AdminNoteType } from '@/types/adminNotes';
import type { UserNotification, UserNotificationType } from '@/types/userNotifications';

export function NotificationTypeIcon({ type, size }: { type: UserNotificationType; size: number }) {
  switch (type) {
    case 'chat':
      return createElement(MessageSquare, { size });
    case 'friend_request':
      return createElement(UserPlus, { size });
    case 'registration_request':
      return createElement(UserCheck, { size });
    case 'job_application':
      return createElement(Briefcase, { size });
    default:
      return createElement(StickyNote, { size });
  }
}

export function notificationAccent(
  type: UserNotificationType,
  meta: Record<string, unknown>,
): string {
  if (type === 'note' && typeof meta.note_color === 'string') {
    const noteType = (meta.note_type as AdminNoteType | undefined) ?? 'info';
    return resolveAdminNoteColor(meta.note_color, noteType);
  }

  if (type === 'student_note' && typeof meta.note_color === 'string') {
    const noteType = (meta.note_type as AdminNoteType | undefined) ?? 'info';
    return resolveAdminNoteColor(meta.note_color, noteType);
  }

  if (type === 'chat') {
    return '#3b82f6';
  }

  if (type === 'friend_request') {
    return '#10b981';
  }

  if (type === 'registration_request') {
    return '#f59e0b';
  }

  if (type === 'job_application') {
    return '#8b5cf6';
  }

  return '#6366f1';
}

export function notificationSubtitle(item: UserNotification, t: TFunction): string | null {
  if (item.subtitle) {
    return item.subtitle;
  }

  if (item.type === 'friend_request') {
    return t('Notifications.friendRequestHint');
  }

  if (item.type === 'chat' && typeof item.meta.unread_count === 'number') {
    return t('Notifications.unreadMessages', { count: item.meta.unread_count as number });
  }

  return null;
}
