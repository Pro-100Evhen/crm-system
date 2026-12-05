import { Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import ScheduleLessonCard from '@/features/teacher/components/schedule/ScheduleLessonCard';
import { isLessonToday } from '@/features/teacher/lib/teacherScheduleUtils';
import type { Lesson } from '@/types/schedule';

const NEAREST_LESSON_COUNT = 3;

interface NearestLessonsWidgetProps {
  lessons: Lesson[];
  onOpenJournal: (lesson: Lesson) => void;
}

export default function NearestLessonsWidget({
  lessons,
  onOpenJournal,
}: NearestLessonsWidgetProps) {
  const { t } = useTranslation();
  const nearest = lessons.slice(0, NEAREST_LESSON_COUNT);

  if (nearest.length === 0) {
    return (
      <div className='mb-10 rounded-xl border border-dashed border-slate-200 bg-white p-8 text-center text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'>
        {t('TeacherSchedule.noUpcoming')}
      </div>
    );
  }

  return (
    <section className='mb-10' aria-label={t('TeacherSchedule.nearestThree')}>
      <h2 className='mb-4 flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400'>
        <Clock size={14} /> {t('TeacherSchedule.nearestThree')}
      </h2>
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        {nearest.map((lesson) => (
          <ScheduleLessonCard
            key={lesson.id}
            lesson={lesson}
            onOpenJournal={onOpenJournal}
            variant='compact'
            showTodayBadge={isLessonToday(lesson)}
          />
        ))}
      </div>
    </section>
  );
}
