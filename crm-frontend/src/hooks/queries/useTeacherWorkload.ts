import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getTeacherWorkload } from '@/api/schedule';
import type { WorkloadPeriod } from '@/types/teacherWorkload';
import { scheduleKeys } from './scheduleQueryKeys';

export function useTeacherWorkload(
  period: WorkloadPeriod,
  anchorFrom: string,
  teacherId?: number,
  enabled = true,
) {
  return useQuery({
    queryKey: scheduleKeys.workload(period, anchorFrom, teacherId),
    queryFn: () =>
      getTeacherWorkload({
        period,
        from: anchorFrom,
        ...(teacherId != null ? { teacher_id: teacherId } : {}),
      }),
    enabled,
    placeholderData: keepPreviousData,
  });
}
