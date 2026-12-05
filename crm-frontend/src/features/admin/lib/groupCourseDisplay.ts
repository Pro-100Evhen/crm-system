import type { GroupCourseCompletionStatus } from '@/types/courses';

export const GROUP_COURSE_STATUS_STYLES: Record<
  GroupCourseCompletionStatus,
  { badge: string; labelKey: string }
> = {
  in_progress: {
    badge:
      'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-400/15 dark:text-blue-300 dark:border-blue-400/30',
    labelKey: 'CoursesTab.groupCourse.status.inProgress',
  },
  ready_for_archive: {
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-400/15 dark:text-emerald-300 dark:border-emerald-400/30',
    labelKey: 'CoursesTab.groupCourse.status.readyForArchive',
  },
  has_cancelled_lessons: {
    badge:
      'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-400/15 dark:text-amber-300 dark:border-amber-400/30',
    labelKey: 'CoursesTab.groupCourse.status.hasCancelled',
  },
  archived: {
    badge:
      'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/6 dark:text-slate-300 dark:border-white/10',
    labelKey: 'CoursesTab.groupCourse.status.archived',
  },
};

export function groupCourseLabel(groupCourse: {
  group?: { name: string };
  course?: { name: string };
}): string {
  const group = groupCourse.group?.name ?? 'Група';
  const course = groupCourse.course?.name ?? 'Курс';

  return `${course} — ${group}`;
}
