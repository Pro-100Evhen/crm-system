import CoursesList from '@/features/admin/components/courses/CoursesList';
import type { AdminCourse, AdminGroupCourse } from '@/types/courses';

export interface CoursesTableProps {
  courses: AdminCourse[];
  expandedCourseId?: number | null;
  onToggleCourse?: (courseId: number) => void;
  onEditCourse?: (course: AdminCourse) => void;
  onDeleteCourse?: (course: AdminCourse) => void;
  onArchiveGroupCourse?: (groupCourse: AdminGroupCourse) => void;
}

/** @deprecated Use CoursesList directly. Kept for backward compatibility. */
export default function CoursesTable({
  courses,
  expandedCourseId = null,
  onToggleCourse = () => undefined,
  onEditCourse = () => undefined,
  onDeleteCourse = () => undefined,
  onArchiveGroupCourse = () => undefined,
}: CoursesTableProps) {
  return (
    <CoursesList
      courses={courses}
      expandedCourseId={expandedCourseId}
      onToggleCourse={onToggleCourse}
      onEditCourse={onEditCourse}
      onDeleteCourse={onDeleteCourse}
      onArchiveGroupCourse={onArchiveGroupCourse}
    />
  );
}
