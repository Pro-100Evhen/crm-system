import type { GroupStatus } from '@/types/admin';
import type { User } from '@/types/auth';

export interface StudentHomeCoursePreview {
  name: string;
  status?: GroupStatus;
  progress?: number;
  lessonsCompleted?: number;
  lessonsTotal?: number;
}

export interface StudentHomeGroupPreview {
  id: number;
  name: string;
  status?: GroupStatus;
  studentsCount: number;
  maxStudents?: number;
  progress?: number;
}

export interface StudentHomeSectionProps {
  user: User;
  onOpenChats?: () => void;
  onOpenFriends?: () => void;
  chatsUnreadCount?: number;
  friendsPendingCount?: number;
}

export type StudentAttendanceRow = {
  lesson_id: number;
  lesson_title?: string | null;
  start_time?: string | null;
  status: string;
  grade?: number | null;
};
