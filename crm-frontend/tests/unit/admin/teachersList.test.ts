import { describe, expect, it } from 'vitest';

import { sortTeachers } from '@/features/admin/lib/teachersList';
import type { Teacher } from '@/types/admin';

function makeTeacher(id: string, name: string, overrides: Partial<Teacher> = {}): Teacher {
  return {
    id,
    name,
    email: `${id}@test.com`,
    role: 'Викладач',
    weeklyLoad: 0,
    load: '0 год/тиждень',
    groups: [],
    totalStudents: 0,
    hoursThisWeek: 0,
    ...overrides,
  };
}

describe('sortTeachers', () => {
  const teachers = [
    makeTeacher('4', 'Олександр Вчитель', {
      groups: [
        { id: '1', name: 'G1', studentsCount: 6, maxStudents: 15, progress: 0, status: 'active' },
      ],
      totalStudents: 6,
      hoursThisWeek: 0,
    }),
    makeTeacher('5', 'Ігор Демо', {
      groups: [
        { id: '2', name: 'G2', studentsCount: 3, maxStudents: 15, progress: 0, status: 'active' },
      ],
      totalStudents: 3,
      hoursThisWeek: 3,
    }),
    makeTeacher('6', 'Тетяна Морозова'),
    makeTeacher('7', 'Олександр Вчитель 2'),
    makeTeacher('8', 'Олександр Вчитель 3'),
  ];

  it('sorts by name ascending', () => {
    expect(sortTeachers(teachers, 'name').map((teacher) => teacher.name)).toEqual([
      'Ігор Демо',
      'Олександр Вчитель',
      'Олександр Вчитель 2',
      'Олександр Вчитель 3',
      'Тетяна Морозова',
    ]);
  });

  it('sorts by name descending', () => {
    expect(sortTeachers(teachers, 'nameDesc').map((teacher) => teacher.name)).toEqual([
      'Тетяна Морозова',
      'Олександр Вчитель 3',
      'Олександр Вчитель 2',
      'Олександр Вчитель',
      'Ігор Демо',
    ]);
  });

  it('sorts by group count and student count', () => {
    expect(sortTeachers(teachers, 'groupsDesc').map((teacher) => teacher.name)).toEqual([
      'Олександр Вчитель',
      'Ігор Демо',
      'Олександр Вчитель 2',
      'Олександр Вчитель 3',
      'Тетяна Морозова',
    ]);
  });

  it('sorts by actual hours this week', () => {
    expect(sortTeachers(teachers, 'hoursDesc').map((teacher) => teacher.name)).toEqual([
      'Ігор Демо',
      'Олександр Вчитель',
      'Олександр Вчитель 2',
      'Олександр Вчитель 3',
      'Тетяна Морозова',
    ]);
  });

  it('sorts by planned weekly load', () => {
    const withPlannedLoad = [
      makeTeacher('1', 'Анна', { weeklyLoad: 10 }),
      makeTeacher('2', 'Борис', { weeklyLoad: 20 }),
      makeTeacher('3', 'Віктор', { weeklyLoad: 5 }),
    ];

    expect(sortTeachers(withPlannedLoad, 'loadDesc').map((teacher) => teacher.name)).toEqual([
      'Борис',
      'Анна',
      'Віктор',
    ]);
  });
});
