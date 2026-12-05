import { describe, expect, it } from 'vitest';

import { sortTopTeachers, topTeacherMetricValue } from '@/features/admin/lib/topTeachersSort';
import type { DashboardTopTeacher } from '@/types/admin';

const teachers: DashboardTopTeacher[] = [
  {
    id: 1,
    name: 'Anna',
    specialization: 'English',
    groupsCount: 2,
    weeklyHours: 6,
    monthlyHours: 20,
  },
  {
    id: 2,
    name: 'Bob',
    specialization: 'Math',
    groupsCount: 4,
    weeklyHours: 10,
    monthlyHours: 30,
  },
  {
    id: 3,
    name: 'Carl',
    specialization: null,
    groupsCount: 1,
    weeklyHours: 12,
    monthlyHours: 15,
  },
];

describe('topTeachersSort', () => {
  it('sorts by groups count and keeps top 3', () => {
    expect(sortTopTeachers(teachers, 'groups').map((teacher) => teacher.id)).toEqual([2, 1, 3]);
  });

  it('sorts by weekly hours', () => {
    expect(sortTopTeachers(teachers, 'weekly_hours').map((teacher) => teacher.id)).toEqual([
      3, 2, 1,
    ]);
  });

  it('sorts by monthly hours', () => {
    expect(sortTopTeachers(teachers, 'monthly_hours').map((teacher) => teacher.id)).toEqual([
      2, 1, 3,
    ]);
  });

  it('returns metric value for selected sort', () => {
    expect(topTeacherMetricValue(teachers[1], 'groups')).toBe(4);
    expect(topTeacherMetricValue(teachers[1], 'weekly_hours')).toBe(10);
    expect(topTeacherMetricValue(teachers[1], 'monthly_hours')).toBe(30);
  });
});
