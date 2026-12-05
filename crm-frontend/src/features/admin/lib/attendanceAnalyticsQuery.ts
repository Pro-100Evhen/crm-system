import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import type { AttendanceAnalyticsQueryParams } from '@/types/attendanceAnalytics';

export function buildAttendanceAnalyticsQueryKey(params: AttendanceAnalyticsQueryParams) {
  return adminKeys.attendance({
    period: params.period,
    from: params.from,
    to: params.to,
    anchor: params.anchor,
    group_id: params.group_id,
    teacher_id: params.teacher_id,
    course_id: params.course_id,
  });
}
