import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  getAdminScheduleGroups,
  getAdminTeachers,
  getCourses,
  getGroupCourses,
  getLesson,
  getLessons,
  getTeacherGroups,
} from '@/api/schedule';
import type { LessonFilters, TeacherJournalFilters } from '@/types/schedule';
import { scheduleKeys } from './scheduleQueryKeys';

export function useScheduleMeta() {
  return useQuery({
    queryKey: scheduleKeys.meta(),
    queryFn: async () => {
      const [groups, courses, teachers, groupCourses] = await Promise.all([
        getAdminScheduleGroups(),
        getCourses(),
        getAdminTeachers(),
        getGroupCourses(),
      ]);
      return { groups, courses, teachers, groupCourses };
    },
  });
}

export function useLessons(filters: LessonFilters, enabled = true) {
  return useQuery({
    queryKey: scheduleKeys.lessons(filters),
    queryFn: () => getLessons(filters),
    enabled,
    placeholderData: keepPreviousData,
  });
}

/** Усі заняття для перевірки конфліктів у формі (без фільтра по діапазону). */
export function useAllLessonsForConflicts(enabled = true) {
  return useQuery({
    queryKey: scheduleKeys.lessonsAll(),
    queryFn: () => getLessons({ per_page: 500 }),
    enabled,
  });
}

/** Розклад викладача (майбутні заняття). */
export function useTeacherLessons() {
  return useQuery({
    queryKey: scheduleKeys.teacherLessons(),
    queryFn: () =>
      getLessons({
        per_page: 100,
        sort: 'asc',
        from: new Date().toISOString(),
      }),
  });
}

export function useTeacherGroups() {
  return useQuery({
    queryKey: scheduleKeys.teacherGroups(),
    queryFn: getTeacherGroups,
  });
}

/** Журнали викладача (минулі заняття, offset-пагінація). */
export function useTeacherJournalLessons(filters: TeacherJournalFilters) {
  return useQuery({
    queryKey: scheduleKeys.teacherJournals(filters),
    queryFn: () =>
      getLessons({
        per_page: filters.per_page ?? 3,
        offset: filters.offset,
        sort: 'desc',
        only_past: true,
        group_id: filters.group_id,
        lesson_date: filters.lesson_date,
      }),
  });
}

export function useLessonDetail(lessonId: number | null) {
  return useQuery({
    queryKey: scheduleKeys.lessonDetail(lessonId ?? 0),
    queryFn: () => getLesson(lessonId!),
    enabled: lessonId != null,
  });
}
