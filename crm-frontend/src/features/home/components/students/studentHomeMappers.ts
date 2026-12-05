import type { StudentDashboardGroup, StudentDashboardGroupCourse } from '@/api/studentDashboard';
import type {
  StudentHomeCoursePreview,
  StudentHomeGroupPreview,
} from '@/features/home/components/students/studentHomeTypes';

export function mapDashboardGroup(group: StudentDashboardGroup): StudentHomeGroupPreview {
  return {
    id: group.id,
    name: group.name,
    status: group.status,
    maxStudents: group.max_students,
    studentsCount: group.students_count ?? 0,
    progress: group.progress,
  };
}

export function mapDashboardGroupCourse(
  groupCourse: StudentDashboardGroupCourse,
  group?: StudentDashboardGroup | null,
): StudentHomeCoursePreview {
  return {
    name: groupCourse.course?.name ?? '',
    status: group?.status,
    progress: group?.progress,
    lessonsCompleted: groupCourse.lessons_completed_count,
    lessonsTotal: groupCourse.lessons_count,
  };
}
