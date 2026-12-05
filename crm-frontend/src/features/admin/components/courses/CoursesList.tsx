import CourseCard from '@/features/admin/components/courses/CourseCard';
import type { AdminCourse, AdminGroupCourse } from '@/types/courses';

interface CoursesListProps {
  courses: AdminCourse[];
  expandedCourseId: number | null;
  onToggleCourse: (courseId: number) => void;
  onEditCourse: (course: AdminCourse) => void;
  onDeleteCourse: (course: AdminCourse) => void;
  onArchiveGroupCourse: (groupCourse: AdminGroupCourse) => void;
}

export default function CoursesList({
  courses,
  expandedCourseId,
  onToggleCourse,
  onEditCourse,
  onDeleteCourse,
  onArchiveGroupCourse,
}: CoursesListProps) {
  return (
    <div className='space-y-4'>
      {courses.map((course) => (
        <CourseCard
          key={course.id}
          course={course}
          isOpen={expandedCourseId === course.id}
          onToggle={() => onToggleCourse(course.id)}
          onEdit={() => onEditCourse(course)}
          onDelete={() => onDeleteCourse(course)}
          onArchiveGroupCourse={onArchiveGroupCourse}
        />
      ))}
    </div>
  );
}
