import { useQuery } from '@tanstack/react-query';

import { fetchStudentDashboard } from '@/api/studentDashboard';

export const studentDashboardKeys = {
  all: ['student-dashboard'] as const,
  detail: (studentId: number) => [...studentDashboardKeys.all, studentId] as const,
};

export function useStudentDashboard(studentId: number | null | undefined) {
  return useQuery({
    queryKey: studentDashboardKeys.detail(studentId ?? 0),
    queryFn: () => fetchStudentDashboard(studentId as number),
    enabled: studentId != null && studentId > 0,
  });
}
