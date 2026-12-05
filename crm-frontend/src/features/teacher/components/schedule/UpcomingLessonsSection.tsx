import { Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import ScheduleLessonCard from '@/features/teacher/components/schedule/ScheduleLessonCard';
import TodayBadge from '@/features/teacher/components/schedule/TodayBadge';
import { dayHasTodayLesson } from '@/features/teacher/lib/teacherScheduleUtils';
import type { Lesson } from '@/types/schedule';

interface UpcomingLessonsSectionProps {
  groupedLessons: [string, Lesson[]][];
  onOpenJournal: (lesson: Lesson) => void;
}

export default function UpcomingLessonsSection({
  groupedLessons,
  onOpenJournal,
}: UpcomingLessonsSectionProps) {
  const { t } = useTranslation();

  if (groupedLessons.length === 0) {
    return null;
  }

  return (
    <>
      <h2 className='mb-6 flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400'>
        <Clock size={14} /> {t('TeacherSchedule.upcoming')}
      </h2>
      <div className='mb-10 space-y-10'>
        {groupedLessons.map(([day, dayLessons]) => (
          <section key={day}>
            <h3 className='mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400'>
              {day}
              {dayHasTodayLesson(dayLessons) ? <TodayBadge normalCase /> : null}
            </h3>
            <div className='relative ml-3 space-y-4 border-l-2 border-blue-200 pl-8 dark:border-blue-800'>
              {dayLessons.map((lesson) => (
                <ScheduleLessonCard
                  key={lesson.id}
                  lesson={lesson}
                  onOpenJournal={onOpenJournal}
                  variant='timeline'
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
