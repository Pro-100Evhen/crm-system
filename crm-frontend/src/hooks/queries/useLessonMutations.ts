import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  createLesson,
  createLessonsBulk,
  deleteLesson,
  markAttendance,
  updateLesson,
} from '@/api/schedule';
import type {
  AttendanceRecordInput,
  StoreLessonPayload,
  StoreLessonsBulkPayload,
} from '@/types/schedule';
import { adminKeys } from './adminQueryKeys';
import { scheduleKeys } from './scheduleQueryKeys';

function useInvalidateSchedule() {
  const queryClient = useQueryClient();

  return () => {
    void queryClient.invalidateQueries({ queryKey: scheduleKeys.all });
    void queryClient.invalidateQueries({ queryKey: adminKeys.all });
  };
}

export function useLessonMutations() {
  const invalidateSchedule = useInvalidateSchedule();

  const createMutation = useMutation({
    mutationFn: (payload: StoreLessonPayload) => createLesson(payload),
    onSuccess: invalidateSchedule,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: Partial<StoreLessonPayload> }) =>
      updateLesson(id, payload),
    onSuccess: invalidateSchedule,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteLesson(id),
    onSuccess: invalidateSchedule,
  });

  const bulkMutation = useMutation({
    mutationFn: (payload: StoreLessonsBulkPayload) => createLessonsBulk(payload),
    onSuccess: invalidateSchedule,
  });

  const isSubmitting =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending ||
    bulkMutation.isPending;

  return {
    createMutation,
    updateMutation,
    deleteMutation,
    bulkMutation,
    isSubmitting,
    invalidateSchedule,
  };
}

export function useMarkAttendanceMutation() {
  const invalidateSchedule = useInvalidateSchedule();

  return useMutation({
    mutationFn: ({ lessonId, records }: { lessonId: number; records: AttendanceRecordInput[] }) =>
      markAttendance(lessonId, records),
    onSuccess: invalidateSchedule,
  });
}
