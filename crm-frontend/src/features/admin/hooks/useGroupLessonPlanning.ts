import { useCallback, useMemo, useState } from 'react';

import type {
  LessonFormLockedContext,
  LessonFormModalProps,
  LessonFormSubmitPayload,
} from '@/features/schedule/components/LessonFormModal';
import type { AdminGroup } from '@/types/admin';
import type { ScheduleGroupRef } from '@/types/schedule';
import { useAllLessonsForConflicts, useScheduleMeta } from '@/hooks/queries/useLessons';
import { useLessonMutations } from '@/hooks/queries/useLessonMutations';
import { getApiErrorMessage, logError } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';
import { notify } from '@/utils/notify';
import { createLogger } from '@/lib/logger';

const groupsLog = createLogger('Groups');

export function useGroupLessonPlanning() {
  const [group, setGroup] = useState<AdminGroup | null>(null);
  const isOpen = group !== null;

  const { data: meta } = useScheduleMeta();
  const { data: allLessonsData } = useAllLessonsForConflicts();
  const { createMutation, bulkMutation, isSubmitting } = useLessonMutations();

  const open = useCallback((target: AdminGroup) => {
    groupsLog.info('open lesson planning modal', {
      groupId: target.id,
      groupName: target.name,
      status: target.status,
      progress: target.progress,
    });
    setGroup(target);
  }, []);

  const close = useCallback(() => {
    setGroup(null);
  }, []);

  const lockedContext = useMemo<LessonFormLockedContext | null>(() => {
    if (!group) {
      return null;
    }

    const teacherId = group.teacher_id ?? group.teacher?.id ?? null;

    return {
      groupId: group.id,
      groupName: group.name,
      teacherId,
      teacherName: group.teacher?.name ?? null,
    };
  }, [group]);

  const groups = useMemo<ScheduleGroupRef[]>(() => {
    if (!lockedContext) {
      return meta?.groups ?? [];
    }

    return [
      {
        id: lockedContext.groupId,
        name: lockedContext.groupName,
        teacher_id: lockedContext.teacherId ?? undefined,
      },
    ];
  }, [lockedContext, meta?.groups]);

  const handleSubmit = useCallback(
    async (payload: LessonFormSubmitPayload) => {
      try {
        groupsLog.info('submit lesson plan', {
          groupId: payload.group_id,
          courseId: payload.course_id,
          repeating: payload.repeating,
        });
        if (payload.repeating && payload.repeat) {
          const created = await bulkMutation.mutateAsync({
            group_id: payload.group_id,
            course_id: payload.course_id,
            teacher_id: payload.teacher_id,
            start_time: payload.start_time,
            end_time: payload.end_time,
            cancelled: payload.cancelled,
            repeat: payload.repeat,
          });
          notify(`Створено ${created.length} занять`, 'success', 3000);
        } else {
          await createMutation.mutateAsync(payload);
          notify('Заняття створено', 'success', 3000);
        }
        close();
      } catch (error) {
        logError('Groups', ERROR_MESSAGES.schedule.saveFailed, error);
        notify(getApiErrorMessage(error, ERROR_MESSAGES.schedule.saveFailed), 'error');
      }
    },
    [bulkMutation, close, createMutation],
  );

  const lessonModalProps: LessonFormModalProps = {
    open: isOpen,
    mode: 'create',
    lockedContext,
    groups,
    courses: meta?.courses ?? [],
    groupCourses:
      group != null ? (meta?.groupCourses?.filter((row) => row.group_id === group.id) ?? []) : [],
    teachers: meta?.teachers ?? [],
    existingLessons: allLessonsData?.lessons ?? [],
    submitting: isSubmitting,
    onClose: close,
    onSubmit: handleSubmit,
  };

  return {
    lessonModalProps,
    open,
  };
}
