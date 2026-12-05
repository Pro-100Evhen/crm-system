import type { ActivityLogsQueryParams } from '@/types/activityLog';
import type { AdminNotesQueryParams } from '@/types/adminNotes';

export const adminKeys = {
  all: ['admin'] as const,
  stats: () => [...adminKeys.all, 'stats'] as const,
  users: () => [...adminKeys.all, 'users'] as const,
  groups: (archived: boolean) =>
    [...adminKeys.all, 'groups', archived ? 'archived' : 'active'] as const,
  activeGroups: () => adminKeys.groups(false),
  archivedGroups: () => adminKeys.groups(true),
  groupDetail: (groupId: number) => [...adminKeys.all, 'groups', 'detail', groupId] as const,
  groupManagement: (groupId: number) =>
    [...adminKeys.all, 'groups', 'management', groupId] as const,
  groupStudentProfile: (groupId: number, studentId: number) =>
    [...adminKeys.all, 'groups', 'management', groupId, 'student', studentId] as const,
  logs: (params: ActivityLogsQueryParams) => [...adminKeys.all, 'logs', params] as const,
  students: () => [...adminKeys.all, 'students'] as const,
  courses: () => [...adminKeys.all, 'courses'] as const,
  courseDetail: (courseId: number) => [...adminKeys.all, 'courses', courseId] as const,
  groupCourses: (archived: boolean) =>
    [...adminKeys.all, 'group-courses', archived ? 'archived' : 'active'] as const,
  archivedGroupCourses: () => adminKeys.groupCourses(true),
  coursesStatistics: () => [...adminKeys.all, 'course-statistics'] as const,
  profit: (params: Record<string, string | undefined>) =>
    [...adminKeys.all, 'profit', params] as const,
  attendance: (params: Record<string, string | number | undefined>) =>
    [...adminKeys.all, 'attendance', params] as const,
  notes: (params: AdminNotesQueryParams) => [...adminKeys.all, 'notes', params] as const,
  notesCount: () => [...adminKeys.all, 'notes', 'count'] as const,
  pinnedNotes: (limit: number) => [...adminKeys.all, 'notes', 'pinned', limit] as const,
  registrationRequests: () => [...adminKeys.all, 'registration-requests'] as const,
  jobVacancies: () => [...adminKeys.all, 'job-vacancies'] as const,
  jobApplications: () => [...adminKeys.all, 'job-applications'] as const,
};
