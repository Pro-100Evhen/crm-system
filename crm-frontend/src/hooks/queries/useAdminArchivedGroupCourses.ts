import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  archiveAdminGroupCourse,
  fetchAdminGroupCourses,
  restoreAdminGroupCourse,
} from '@/api/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';

export function useAdminArchivedGroupCourses(enabled = true) {
  return useQuery({
    queryKey: adminKeys.archivedGroupCourses(),
    queryFn: () => fetchAdminGroupCourses(true),
    enabled,
  });
}

export async function invalidateCoursesQueries(
  queryClient: ReturnType<typeof useQueryClient>,
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: adminKeys.courses() }),
    queryClient.invalidateQueries({ queryKey: adminKeys.archivedGroupCourses() }),
    queryClient.invalidateQueries({ queryKey: adminKeys.coursesStatistics() }),
  ]);
}

export function useArchiveAdminGroupCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (groupCourseId: number) => archiveAdminGroupCourse(groupCourseId),
    onSuccess: async () => {
      await invalidateCoursesQueries(queryClient);
    },
  });
}

export function useRestoreAdminGroupCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (groupCourseId: number) => restoreAdminGroupCourse(groupCourseId),
    onSuccess: async () => {
      await invalidateCoursesQueries(queryClient);
    },
  });
}
