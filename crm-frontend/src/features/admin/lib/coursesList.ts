import type {
  AdminCourse,
  AdminGroupCourse,
  CoursesSort,
  CoursesStatusFilter,
} from '@/types/courses';

export function courseGroupCourses(course: AdminCourse): AdminGroupCourse[] {
  return course.group_courses ?? [];
}

export function activeGroupCourses(course: AdminCourse): AdminGroupCourse[] {
  return courseGroupCourses(course).filter((row) => row.archived_at == null);
}

export function archivedGroupCourses(course: AdminCourse): AdminGroupCourse[] {
  return courseGroupCourses(course).filter((row) => row.archived_at != null);
}

export function activeGroupsCount(course: AdminCourse): number {
  return activeGroupCourses(course).length;
}

export function isCourseWithoutGroups(course: AdminCourse): boolean {
  return activeGroupsCount(course) === 0 && archivedGroupCourses(course).length === 0;
}

export function isCourseActive(course: AdminCourse): boolean {
  return activeGroupsCount(course) > 0 || isCourseWithoutGroups(course);
}

export function isCourseInactive(course: AdminCourse): boolean {
  return activeGroupsCount(course) === 0 && archivedGroupCourses(course).length > 0;
}

export function filterCoursesByStatus(
  courses: AdminCourse[],
  statusFilter: CoursesStatusFilter,
): AdminCourse[] {
  switch (statusFilter) {
    case 'active':
      return courses.filter(isCourseActive);
    case 'inactive':
      return courses.filter(isCourseInactive);
    case 'withoutGroup':
      return courses.filter(isCourseWithoutGroups);
    case 'all':
    default:
      return courses;
  }
}

export function sortCourses(courses: AdminCourse[], sort: CoursesSort): AdminCourse[] {
  const sorted = [...courses];

  sorted.sort((left, right) => {
    switch (sort) {
      case 'nameDesc':
        return right.name.localeCompare(left.name, 'uk');
      case 'groupsDesc':
        return (
          activeGroupsCount(right) - activeGroupsCount(left) ||
          left.name.localeCompare(right.name, 'uk')
        );
      case 'groupsAsc':
        return (
          activeGroupsCount(left) - activeGroupsCount(right) ||
          left.name.localeCompare(right.name, 'uk')
        );
      case 'nameAsc':
      default:
        return left.name.localeCompare(right.name, 'uk');
    }
  });

  return sorted;
}

export function hasCoursesListFilters(params: {
  searchQuery: string;
  statusFilter: CoursesStatusFilter;
}): boolean {
  return params.searchQuery.trim().length > 0 || params.statusFilter !== 'all';
}
