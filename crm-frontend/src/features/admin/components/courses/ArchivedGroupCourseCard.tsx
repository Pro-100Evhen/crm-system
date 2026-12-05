import { format, parseISO, type Locale } from 'date-fns';
import { useTranslation } from 'react-i18next';

import { GROUP_COURSE_STATUS_STYLES } from '@/features/admin/lib/groupCourseDisplay';
import type { AdminGroupCourse } from '@/types/courses';
import { btnSecondary, card, muted, textPrimary } from '@/styles/theme';

interface ArchivedGroupCourseCardProps {
  groupCourse: AdminGroupCourse;
  locale?: Locale;
  onRestore: (groupCourseId: number, label: string) => void;
  restoreDisabled?: boolean;
}

export default function ArchivedGroupCourseCard({
  groupCourse,
  locale,
  onRestore,
  restoreDisabled = false,
}: ArchivedGroupCourseCardProps) {
  const { t } = useTranslation();
  const statusStyle = GROUP_COURSE_STATUS_STYLES.archived;
  const courseName = groupCourse.course?.name ?? t('CoursesTab.groupCourse.unknownCourse');
  const groupName = groupCourse.group?.name ?? `#${groupCourse.group_id}`;
  const label = `${courseName} — ${groupName}`;

  return (
    <article className={`${card} p-4`}>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between'>
        <div className='min-w-0'>
          <h4 className={`truncate font-semibold ${textPrimary}`}>{label}</h4>
          <p className={`mt-1 text-xs ${muted}`}>
            {t('CoursesTab.card.lessons', { count: groupCourse.lessons_count ?? 0 })}
          </p>
          {groupCourse.archived_at ? (
            <p className={`mt-1 text-xs ${muted}`}>
              {t('CoursesTab.archive.archivedAt', {
                date: format(parseISO(groupCourse.archived_at), 'd MMM yyyy', { locale }),
              })}
            </p>
          ) : null}
          <span
            className={`mt-2 inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${statusStyle.badge}`}
          >
            {t(statusStyle.labelKey)}
          </span>
        </div>

        <button
          type='button'
          className={`${btnSecondary} shrink-0 text-xs`}
          disabled={restoreDisabled}
          onClick={() => onRestore(groupCourse.id, label)}
        >
          {t('CoursesTab.archive.restore')}
        </button>
      </div>
    </article>
  );
}
