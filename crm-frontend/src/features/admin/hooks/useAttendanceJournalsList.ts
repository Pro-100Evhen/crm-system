import { useEffect, useMemo, useState } from 'react';

import { ATTENDANCE_JOURNALS_PAGE_SIZE } from '@/features/admin/config/attendancePageConfig';
import { useLessons } from '@/hooks/queries/useLessons';
import type { Lesson, LessonFilters, LessonsListPagination } from '@/types/schedule';

interface JournalsListState {
  lessons: Lesson[];
  page: number;
  lastPage: number;
  total: number;
  from: number;
  to: number;
  onPageChange: (page: number) => void;
}

function buildFiltersResetKey(filters: LessonFilters): string {
  return [filters.from, filters.to, filters.group_id, filters.teacher_id, filters.course_id].join(
    ':',
  );
}

function buildServerPaginationState(
  lessons: Lesson[],
  serverPage: number,
  apiPagination: LessonsListPagination | undefined,
  pageSize: number,
  setServerPage: (page: number) => void,
): JournalsListState {
  const total = apiPagination?.total ?? 0;
  const lastPage = apiPagination?.last_page ?? 1;
  const page = apiPagination?.current_page ?? serverPage;
  const perPage = apiPagination?.per_page ?? pageSize;
  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  return {
    lessons,
    page,
    lastPage,
    total,
    from,
    to,
    onPageChange: setServerPage,
  };
}

export function useAttendanceJournalsList(filters: LessonFilters) {
  const [serverPage, setServerPage] = useState(1);
  const enabled = Boolean(filters.from && filters.to);
  const filtersResetKey = buildFiltersResetKey(filters);

  useEffect(() => {
    setServerPage(1);
  }, [filtersResetKey]);

  const queryFilters = useMemo(
    () => ({
      ...filters,
      page: serverPage,
      per_page: ATTENDANCE_JOURNALS_PAGE_SIZE,
    }),
    [filters, serverPage],
  );

  const { data, isLoading, isFetching, refetch } = useLessons(queryFilters, enabled);

  const list = useMemo(
    (): JournalsListState =>
      buildServerPaginationState(
        data?.lessons ?? [],
        serverPage,
        data?.pagination,
        ATTENDANCE_JOURNALS_PAGE_SIZE,
        setServerPage,
      ),
    [data?.lessons, data?.pagination, serverPage],
  );

  return {
    ...list,
    isLoading,
    isFetching,
    refetch,
  };
}
