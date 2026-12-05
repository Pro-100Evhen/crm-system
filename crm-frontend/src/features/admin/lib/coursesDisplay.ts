import { COURSE_COLOR_OPTIONS } from '@/features/admin/config/coursesPageConfig';
import { activeGroupCourses } from '@/features/admin/lib/coursesList';
import type { AdminCourse } from '@/types/courses';

export function resolveCourseColor(course: AdminCourse): string {
  if (course.color) {
    return course.color;
  }

  const index = course.id % COURSE_COLOR_OPTIONS.length;

  return COURSE_COLOR_OPTIONS[index]?.value ?? '#3B82F6';
}

export function courseGroups(course: AdminCourse) {
  return activeGroupCourses(course).map((row) => ({
    id: row.group?.id ?? row.group_id,
    name: row.group?.name ?? `Група #${row.group_id}`,
    lessons_count: row.lessons_count ?? 0,
    group_course_id: row.id,
    completion_status: row.completion_status,
    is_ready_for_archive: row.is_ready_for_archive,
    has_cancelled_lessons: row.has_cancelled_lessons,
  }));
}
