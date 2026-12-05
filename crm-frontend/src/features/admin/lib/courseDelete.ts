import type { AdminCourse, AdminGroupCourse } from '@/types/courses';

function groupCourseBlocksDelete(row: AdminGroupCourse): boolean {
  const count = row.lessons_count ?? 0;
  if (count === 0) {
    return false;
  }

  if (row.completion_status === 'has_cancelled_lessons' && row.has_cancelled_lessons) {
    return false;
  }

  return true;
}

export function courseCanDelete(course: AdminCourse): boolean {
  const groupCourses = course.group_courses;
  if (groupCourses != null) {
    return !groupCourses.filter((row) => row.archived_at == null).some(groupCourseBlocksDelete);
  }

  if (typeof course.can_delete === 'boolean') {
    return course.can_delete;
  }

  return true;
}
