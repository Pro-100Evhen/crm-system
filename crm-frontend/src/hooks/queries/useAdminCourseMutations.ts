import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createAdminCourse, deleteAdminCourse, updateAdminCourse } from '@/api/admin';
import { adminKeys } from '@/hooks/queries/adminQueryKeys';
import { invalidateCoursesQueries } from '@/hooks/queries/useAdminArchivedGroupCourses';
import { scheduleKeys } from '@/hooks/queries/scheduleQueryKeys';
import type { AdminCourseFormPayload } from '@/types/courses';

export function useCreateAdminCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: AdminCourseFormPayload) => createAdminCourse(payload),
    onSuccess: async () => {
      await invalidateCoursesQueries(queryClient);
    },
  });
}

export function useUpdateAdminCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      courseId,
      payload,
    }: {
      courseId: number;
      payload: Partial<AdminCourseFormPayload>;
    }) => updateAdminCourse(courseId, payload),
    onSuccess: async (_updated, variables) => {
      await invalidateCoursesQueries(queryClient);
      await queryClient.invalidateQueries({
        queryKey: adminKeys.courseDetail(variables.courseId),
      });
      await queryClient.invalidateQueries({ queryKey: scheduleKeys.all });
    },
  });
}

export function useDeleteAdminCourse() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (courseId: number) => deleteAdminCourse(courseId),
    onSuccess: async () => {
      await invalidateCoursesQueries(queryClient);
      await queryClient.invalidateQueries({ queryKey: scheduleKeys.all });
    },
  });
}
