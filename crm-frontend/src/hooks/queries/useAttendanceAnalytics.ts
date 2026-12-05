import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { fetchAttendanceAnalytics } from '@/api/admin';
import { buildAttendanceAnalyticsQueryKey } from '@/features/admin/lib/attendanceAnalyticsQuery';
import type { AttendanceAnalyticsQueryParams } from '@/types/attendanceAnalytics';

export function useAttendanceAnalytics(params: AttendanceAnalyticsQueryParams, enabled = true) {
  return useQuery({
    queryKey: buildAttendanceAnalyticsQueryKey(params),
    queryFn: () => fetchAttendanceAnalytics(params),
    enabled,
    placeholderData: keepPreviousData,
  });
}
