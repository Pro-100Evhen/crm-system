export type UserNotificationType =
  | 'note'
  | 'student_note'
  | 'chat'
  | 'friend_request'
  | 'registration_request'
  | 'job_application';

export interface UserNotification {
  key: string;
  type: UserNotificationType;
  title: string;
  subtitle: string | null;
  created_at: string | null;
  read: boolean;
  href: string;
  meta: Record<string, unknown>;
}
