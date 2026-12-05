import { format, parseISO, type Locale } from 'date-fns';
import { ClipboardList, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import ListPagination from '@/components/ui/ListPagination';
import { useAttendanceJournalsList } from '@/features/admin/hooks/useAttendanceJournalsList';

import {
  ATTENDANCE_JOURNAL_TABLE_COLUMNS,
  buildJournalFillLabel,
  getJournalFillClass,
  getJournalFillState,
} from '@/features/admin/lib/attendanceJournalsConfig';
import type { AttendanceJournalsLabels } from '@/features/admin/lib/attendancePageLabels';
import { useScheduleCalendarCulture } from '@/features/schedule/hooks/useScheduleCalendarCulture';
import type { Lesson, LessonFilters } from '@/types/schedule';
import {
  formatLessonRange,
  lessonStatusClasses,
  lessonStatusLabel,
  lessonTitle,
} from '@/utils/scheduleDisplay';
import LessonNumberBadge from '@/features/schedule/components/LessonNumberBadge';
import {
  btnPrimary,
  cardPadding,
  emptyState,
  muted,
  textPrimary,
  textSecondary,
} from '@/styles/theme';

export interface AttendanceJournalsSectionModel {
  filters: LessonFilters;
  labels: AttendanceJournalsLabels;
  onViewLesson: (lesson: Lesson) => void;
}

interface AttendanceJournalsSectionProps {
  journals: AttendanceJournalsSectionModel;
}

function AttendanceJournalsTableBody({
  lessons,
  labels,
  locale,
  onViewLesson,
}: {
  lessons: Lesson[];
  labels: AttendanceJournalsLabels;
  locale: Locale;
  onViewLesson: (lesson: Lesson) => void;
}) {
  const { t } = useTranslation();

  return (
    <tbody>
      {lessons.map((lesson) => {
        const fillState = getJournalFillState(lesson);
        const fillLabel = buildJournalFillLabel(fillState, labels, t);
        const fillClass = getJournalFillClass(fillState);

        return (
          <tr
            key={lesson.id}
            className='border-b border-[var(--color-border)]/60 hover:bg-[var(--color-hover-surface)]'
          >
            <td className='py-3 pr-4 whitespace-nowrap'>
              <div className='flex items-center gap-2'>
                <LessonNumberBadge lesson={lesson} />
                <div>
                  <p className={`font-medium ${textPrimary}`}>
                    {format(parseISO(lesson.start_time), 'd MMM yyyy, HH:mm', { locale })}
                  </p>
                  <p className={`text-[10px] ${textSecondary}`}>
                    {formatLessonRange(lesson.start_time, lesson.end_time)}
                  </p>
                </div>
              </div>
            </td>
            <td className='py-3 pr-4'>{lessonTitle(lesson)}</td>
            <td className='py-3 pr-4'>{lesson.course?.name ?? '—'}</td>
            <td className='py-3 pr-4'>{lesson.teacher?.name ?? '—'}</td>
            <td className='py-3 pr-4'>
              <span
                className={`inline-block text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border ${lessonStatusClasses(lesson)}`}
              >
                {lessonStatusLabel(lesson, 'admin')}
              </span>
            </td>
            <td className='py-3 pr-4'>
              <span className={`text-xs font-semibold ${fillClass}`}>{fillLabel}</span>
            </td>
            <td className='py-3 pr-4'>
              <button
                type='button'
                onClick={() => onViewLesson(lesson)}
                className={`${btnPrimary} py-2 px-3 text-xs`}
              >
                <ClipboardList size={14} />
                {labels.view}
              </button>
            </td>
          </tr>
        );
      })}
    </tbody>
  );
}

export default function AttendanceJournalsSection({ journals }: AttendanceJournalsSectionProps) {
  const { filters, labels, onViewLesson } = journals;
  const { t } = useTranslation();
  const { locale } = useScheduleCalendarCulture();
  const { lessons, page, lastPage, total, from, to, onPageChange, isLoading, isFetching, refetch } =
    useAttendanceJournalsList(filters);

  let content = (
    <>
      <div className='overflow-x-auto'>
        <table className='min-w-full text-left text-sm'>
          <thead>
            <tr className='border-b border-[var(--color-border)] text-xs uppercase tracking-wide text-[var(--color-text-muted)]'>
              {ATTENDANCE_JOURNAL_TABLE_COLUMNS.map((column) => (
                <th key={column.key} className='py-2 pr-4'>
                  {column.label(t)}
                </th>
              ))}
            </tr>
          </thead>
          <AttendanceJournalsTableBody
            lessons={lessons}
            labels={labels}
            locale={locale}
            onViewLesson={onViewLesson}
          />
        </table>
      </div>
      <ListPagination
        page={page}
        lastPage={lastPage}
        total={total}
        from={from}
        to={to}
        onPageChange={onPageChange}
      />
    </>
  );

  if (isLoading) {
    content = <p className={`text-sm ${muted}`}>{t('common.loading')}</p>;
  } else if (lessons.length === 0) {
    content = (
      <div className={emptyState}>
        <p className={`text-sm ${muted}`}>{labels.empty}</p>
      </div>
    );
  }

  return (
    <section className={`${cardPadding} space-y-4`}>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div>
          <h4 className={`text-sm font-bold uppercase tracking-wide ${textPrimary}`}>
            {labels.title}
          </h4>
          <p className={`mt-1 text-xs ${muted}`}>{labels.subtitle}</p>
        </div>
        <button
          type='button'
          onClick={() => void refetch()}
          disabled={isLoading}
          className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest ${muted} hover:text-[var(--color-text-secondary)] disabled:opacity-50`}
        >
          <RefreshCw size={12} className={isFetching ? 'animate-spin' : ''} />
          {labels.refresh}
        </button>
      </div>

      {content}
    </section>
  );
}
