import type { DashboardTopTeacher, TopTeachersSortBy } from '@/types/admin';

export const TOP_TEACHERS_LIMIT = 3;

export function sortTopTeachers(
  teachers: DashboardTopTeacher[],
  sortBy: TopTeachersSortBy,
): DashboardTopTeacher[] {
  const metricKey: Record<TopTeachersSortBy, keyof DashboardTopTeacher> = {
    groups: 'groupsCount',
    weekly_hours: 'weeklyHours',
    monthly_hours: 'monthlyHours',
  };

  const key = metricKey[sortBy];

  return [...teachers]
    .sort((left, right) => {
      const diff = Number(right[key]) - Number(left[key]);
      if (diff !== 0) {
        return diff;
      }

      return left.name.localeCompare(right.name, 'uk');
    })
    .slice(0, TOP_TEACHERS_LIMIT);
}

export function topTeacherMetricValue(
  teacher: DashboardTopTeacher,
  sortBy: TopTeachersSortBy,
): number {
  if (sortBy === 'groups') {
    return teacher.groupsCount;
  }

  if (sortBy === 'monthly_hours') {
    return teacher.monthlyHours;
  }

  return teacher.weeklyHours;
}
