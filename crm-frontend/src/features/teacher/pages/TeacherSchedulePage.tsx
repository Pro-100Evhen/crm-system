import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import type { Lesson } from '@/types/schedule';
import { getApiErrorMessage } from '@/errors';
import { ERROR_MESSAGES } from '@/errors/messages';
import { notify } from '@/utils/notify';
import AttendanceJournalModal from '@/features/schedule/components/AttendanceJournalModal';
import TeacherJournalSection from '@/features/schedule/components/TeacherJournalSection';
import NearestLessonsWidget from '@/features/teacher/components/schedule/NearestLessonsWidget';
import TeacherScheduleHeader from '@/features/teacher/components/schedule/TeacherScheduleHeader';
import UpcomingLessonsSection from '@/features/teacher/components/schedule/UpcomingLessonsSection';
import {
  groupLessonsByDay,
  sortLessonsByStartTime,
} from '@/features/teacher/lib/teacherScheduleUtils';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { useFirstVisitSkeleton } from '@/hooks/useFirstVisitSkeleton';
import TopProgressBar from '@/components/ui/TopProgressBar';
import LoadingCrossfade from '@/components/ui/LoadingCrossfade';
import type { AttendanceRecordInput } from '@/types/schedule';
import { useLessonDetail, useTeacherLessons } from '@/hooks/queries/useLessons';
import { useMarkAttendanceMutation } from '@/hooks/queries/useLessonMutations';
import { scheduleKeys } from '@/hooks/queries/scheduleQueryKeys';
import { useScheduleCalendarCulture } from '@/features/schedule/hooks/useScheduleCalendarCulture';

function resolveModalLesson(
  journalOpen: boolean,
  journalLoading: boolean,
  journalLesson: Lesson | undefined,
): Lesson | null {
  if (!journalOpen || journalLoading) {
    return null;
  }
  return journalLesson ?? null;
}

export default function TeacherSchedulePage() {
  const { t } = useTranslation();
  const { locale } = useScheduleCalendarCulture();
  const queryClient = useQueryClient();
  const [journalLessonId, setJournalLessonId] = useState<number | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);

  const { data: lessonsPayload, isLoading, isFetching, error } = useTeacherLessons();

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: scheduleKeys.teacherLessons() });
  }, [queryClient]);
  const {
    showSkeleton,
    skeletonVisible,
    mountContent,
    contentVisible,
    showProgressBar,
    progressComplete,
  } = useFirstVisitSkeleton('teacher-schedule', isLoading);

  const { data: journalLesson, isLoading: journalLoading } = useLessonDetail(
    journalOpen ? journalLessonId : null,
  );

  const markAttendanceMutation = useMarkAttendanceMutation();
  const loadErrorNotified = useRef(false);

  useEffect(() => {
    if (error && !loadErrorNotified.current) {
      loadErrorNotified.current = true;
      notify(getApiErrorMessage(error, ERROR_MESSAGES.schedule.loadFailed), 'error');
    }
    if (!error) {
      loadErrorNotified.current = false;
    }
  }, [error]);

  const lessons = useMemo(
    () => sortLessonsByStartTime(lessonsPayload?.lessons ?? []),
    [lessonsPayload?.lessons],
  );

  const grouped = useMemo(() => groupLessonsByDay(lessons, t, locale), [lessons, locale, t]);

  const openJournal = (lesson: Lesson) => {
    setJournalLessonId(lesson.id);
    setJournalOpen(true);
  };

  const closeJournal = () => {
    setJournalOpen(false);
    setJournalLessonId(null);
  };

  const handleSaveAttendance = async (lessonId: number, records: AttendanceRecordInput[]) => {
    try {
      await markAttendanceMutation.mutateAsync({ lessonId, records });
      notify(t('Schedule.success.updated'), 'success', 3000);
      closeJournal();
    } catch (e) {
      notify(getApiErrorMessage(e, ERROR_MESSAGES.schedule.journalSaveFailed), 'error');
    }
  };

  const modalLesson = resolveModalLesson(journalOpen, journalLoading, journalLesson);

  return (
    <div className='relative w-full text-slate-700 dark:text-slate-300'>
      <TopProgressBar visible={showProgressBar} complete={progressComplete} fixed />
      <LoadingCrossfade
        showSkeleton={showSkeleton}
        skeletonVisible={skeletonVisible}
        mountContent={mountContent}
        contentVisible={contentVisible}
        skeleton={<SkeletonLayout variant='teacher-schedule' />}
      >
        <div>
          <TeacherScheduleHeader
            isFetching={isFetching}
            isLoading={isLoading}
            onRefresh={refresh}
          />

          <NearestLessonsWidget lessons={lessons} onOpenJournal={openJournal} />
          <UpcomingLessonsSection groupedLessons={grouped} onOpenJournal={openJournal} />
          <TeacherJournalSection onOpenJournal={openJournal} />
        </div>
      </LoadingCrossfade>

      <AttendanceJournalModal
        open={journalOpen}
        lesson={modalLesson}
        submitting={markAttendanceMutation.isPending}
        onClose={closeJournal}
        onSave={handleSaveAttendance}
      />
    </div>
  );
}
