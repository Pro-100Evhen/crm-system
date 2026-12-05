import type { Teacher, TeachersFilter, TeachersPageStats, TeachersSort } from '@/types/admin';
import type { TeacherWorkloadSummary } from '@/types/teacherWorkload';

export function mergeTeachersWorkload(
  teachers: Teacher[],
  workload: TeacherWorkloadSummary | undefined,
): Teacher[] {
  if (!workload) {
    return teachers;
  }

  const hoursByTeacherId = new Map(
    workload.teachers.map((row) => [row.teacher_id, row.hours ?? 0]),
  );

  return teachers.map((teacher) => ({
    ...teacher,
    hoursThisWeek: hoursByTeacherId.get(Number(teacher.id)) ?? 0,
  }));
}

export function computeTeachersPageStats(
  teachers: Teacher[],
  workload: TeacherWorkloadSummary | undefined,
): TeachersPageStats {
  const activeGroups = teachers.reduce(
    (sum, teacher) => sum + teacher.groups.filter((group) => group.status === 'active').length,
    0,
  );

  return {
    teachersCount: teachers.length,
    activeGroups,
    totalStudents: teachers.reduce((sum, teacher) => sum + teacher.totalStudents, 0),
    hoursThisWeek: workload?.total_hours ?? 0,
    unassignedLessons: workload?.unassigned_lessons ?? 0,
  };
}

export function filterTeachersByGroupPresence(
  teachers: Teacher[],
  filter: TeachersFilter,
): Teacher[] {
  if (filter === 'withGroups') {
    return teachers.filter((teacher) => teacher.groups.length > 0);
  }
  if (filter === 'withoutGroups') {
    return teachers.filter((teacher) => teacher.groups.length === 0);
  }
  return teachers;
}

function compareTeacherNames(left: Teacher, right: Teacher, direction: 'asc' | 'desc'): number {
  const result = left.name.localeCompare(right.name, 'uk');
  return direction === 'asc' ? result : -result;
}

export function sortTeachers(teachers: Teacher[], sort: TeachersSort): Teacher[] {
  const sorted = [...teachers];

  sorted.sort((left, right) => {
    switch (sort) {
      case 'nameDesc':
        return compareTeacherNames(left, right, 'desc');
      case 'groupsDesc':
        return (
          right.groups.length - left.groups.length ||
          right.totalStudents - left.totalStudents ||
          compareTeacherNames(left, right, 'asc')
        );
      case 'loadDesc':
        return (
          Number(right.weeklyLoad) - Number(left.weeklyLoad) ||
          compareTeacherNames(left, right, 'asc')
        );
      case 'hoursDesc':
        return (
          Number(right.hoursThisWeek) - Number(left.hoursThisWeek) ||
          compareTeacherNames(left, right, 'asc')
        );
      case 'name':
      default:
        return compareTeacherNames(left, right, 'asc');
    }
  });

  return sorted;
}
