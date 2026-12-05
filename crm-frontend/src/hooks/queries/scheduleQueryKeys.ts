import type { LessonFilters, TeacherJournalFilters } from '@/types/schedule';
import type { WorkloadPeriod } from '@/types/teacherWorkload';

export const scheduleKeys = {
  all: ['schedule'] as const,
  meta: () => [...scheduleKeys.all, 'meta'] as const,
  lessons: (filters: LessonFilters) => [...scheduleKeys.all, 'lessons', filters] as const,
  lessonsAll: () => [...scheduleKeys.all, 'lessons', 'all'] as const,
  teacherLessons: () => [...scheduleKeys.all, 'teacher', 'lessons'] as const,
  teacherJournals: (filters: TeacherJournalFilters) =>
    [...scheduleKeys.all, 'teacher', 'journals', filters] as const,
  teacherGroups: () => [...scheduleKeys.all, 'teacher', 'groups'] as const,
  lessonDetail: (id: number) => [...scheduleKeys.all, 'lesson', id] as const,
  workload: (period: WorkloadPeriod, anchorFrom: string, teacherId?: number) =>
    [...scheduleKeys.all, 'workload', period, anchorFrom, teacherId ?? 'all'] as const,
};
