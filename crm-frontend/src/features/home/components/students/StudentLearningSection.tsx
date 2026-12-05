import { useTranslation } from 'react-i18next';

import EmptyLearningCard from './EmptyLearningCard';
import StudentActiveCourseCard from './StudentActiveCourseCard';
import StudentActiveGroupCard from './StudentActiveGroupCard';
import type { StudentHomeCoursePreview, StudentHomeGroupPreview } from './studentHomeTypes';

interface StudentLearningSectionProps {
  isLoading: boolean;
  activeCourse: StudentHomeCoursePreview | null;
  activeGroup: StudentHomeGroupPreview | null;
  notAssigned: string;
  onOpenSchedule: (group: StudentHomeGroupPreview) => void;
}

export default function StudentLearningSection({
  isLoading,
  activeCourse,
  activeGroup,
  notAssigned,
  onOpenSchedule,
}: StudentLearningSectionProps) {
  const { t } = useTranslation();

  return (
    <section>
      <div className='mb-3'>
        <h2 className='text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)]'>
          {t('Home.studentDashboard.learningTitle')}
        </h2>
        <p className='mt-1 text-sm text-[var(--color-text-muted)]'>
          {t('Home.studentDashboard.learningHint')}
        </p>
      </div>

      <div className='grid gap-4 lg:grid-cols-2'>
        {isLoading ? (
          <div className='col-span-full rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-500 dark:border-[var(--color-border)] dark:bg-[var(--color-surface-elevated)] dark:text-[var(--color-text-muted)]'>
            {t('Home.studentDashboard.loading')}
          </div>
        ) : (
          <>
            {activeCourse ? (
              <StudentActiveCourseCard course={activeCourse} />
            ) : (
              <EmptyLearningCard
                title={notAssigned}
                hint={t('Home.studentDashboard.noActiveCourseHint')}
              />
            )}

            {activeGroup ? (
              <StudentActiveGroupCard group={activeGroup} onOpenSchedule={onOpenSchedule} />
            ) : (
              <EmptyLearningCard
                title={notAssigned}
                hint={t('Home.studentDashboard.noActiveGroupHint')}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
