import { useCallback, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { format, parseISO } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useScheduleCalendarCulture } from '@/features/schedule/hooks/useScheduleCalendarCulture';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Filter,
  Search,
  X,
} from 'lucide-react';
import type { Lesson, ScheduleGroupRef, TeacherJournalFilters } from '@/types/schedule';
import {
  formatLessonRange,
  lessonStatusClasses,
  lessonStatusLabel,
  lessonNumberWithPrefix,
  lessonTitle,
} from '@/utils/scheduleDisplay';
import LessonNumberBadge from './LessonNumberBadge';
import { useTeacherJournalLessons, useTeacherGroups } from '@/hooks/queries/useLessons';
import { scheduleKeys } from '@/hooks/queries/scheduleQueryKeys';
import Select from '@/components/ui/Select';
import { SkeletonCard } from '@/components/ui/Skeleton';
import {
  btnPrimary,
  btnSecondary,
  cardPadding,
  emptyState,
  input,
  muted,
  textPrimary,
  textSecondary,
} from '@/styles/theme';

const JOURNAL_PAGE_SIZE = 3;
const NAV_STEPS = [1, 3, 10, 100] as const;

interface TeacherJournalSectionProps {
  onOpenJournal: (lesson: Lesson) => void;
}

export default function TeacherJournalSection({ onOpenJournal }: TeacherJournalSectionProps) {
  const { t } = useTranslation();
  const { locale } = useScheduleCalendarCulture();
  const queryClient = useQueryClient();
  const [offset, setOffset] = useState(0);
  const [groupFilter, setGroupFilter] = useState<number | ''>('');
  const [lessonDate, setLessonDate] = useState('');

  const filters = useMemo<TeacherJournalFilters>(
    () => ({
      offset,
      per_page: JOURNAL_PAGE_SIZE,
      ...(groupFilter !== '' ? { group_id: groupFilter } : {}),
      ...(lessonDate ? { lesson_date: lessonDate } : {}),
    }),
    [offset, groupFilter, lessonDate],
  );

  const { data: groups = [], isLoading: groupsLoading } = useTeacherGroups();
  const { data, isLoading, isFetching } = useTeacherJournalLessons(filters);

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: [...scheduleKeys.all, 'teacher', 'journals'],
    });
  }, [queryClient]);

  const lessons = data?.lessons ?? [];
  const pagination = data?.pagination;
  const total = pagination?.total ?? 0;
  const hasOlder = pagination?.has_more_older ?? false;
  const hasNewer = pagination?.has_more_newer ?? false;

  const groupOptions = useMemo(
    () => (groups as ScheduleGroupRef[]).map((g) => ({ value: g.id, label: g.name })),
    [groups],
  );

  const rangeLabel = useMemo(() => {
    if (total === 0) {
      return t('Schedule.journal.none');
    }
    const from = offset + 1;
    const to = Math.min(offset + JOURNAL_PAGE_SIZE, total);
    return t('Schedule.journal.shownRange', { from, to, total });
  }, [offset, t, total]);

  const goOlder = (step: number) => {
    setOffset((prev) => Math.min(prev + step, Math.max(0, total - 1)));
  };

  const goNewer = (step: number) => {
    setOffset((prev) => Math.max(0, prev - step));
  };

  const resetFilters = () => {
    setGroupFilter('');
    setLessonDate('');
    setOffset(0);
  };

  const hasActiveFilters = groupFilter !== '' || lessonDate !== '';

  return (
    <section className={`mb-12 ${cardPadding}`}>
      <div className='flex flex-col gap-4 mb-6'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <div className='flex items-center gap-2 mb-1'>
              <BookOpen className='text-blue-500' size={18} />
              <span className='text-[10px] uppercase tracking-[0.3em] font-bold text-blue-500/80'>
                {t('Schedule.journal.title')}
              </span>
            </div>
            <h2 className={`text-xl font-bold italic ${textPrimary}`}>
              {t('Schedule.journal.subtitle')}
            </h2>
            <p className={`mt-1 text-xs ${muted}`}>{rangeLabel}</p>
          </div>
          <button
            type='button'
            onClick={refresh}
            disabled={isLoading}
            className={`text-[10px] font-bold uppercase tracking-widest ${muted} hover:text-[var(--color-text-secondary)] disabled:opacity-50`}
          >
            {isFetching ? t('common.updating') : t('common.refresh')}
          </button>
        </div>

        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3'>
          <div className='sm:col-span-1'>
            <Select
              id='journal-group-filter'
              label={t('common.group')}
              placeholder={t('common.allGroups')}
              value={groupFilter}
              onChange={(v) => {
                setGroupFilter(v);
                setOffset(0);
              }}
              options={groupOptions}
              disabled={groupsLoading}
            />
          </div>
          <div>
            <label
              htmlFor='journal-lesson-date'
              className={`mb-1.5 block text-[10px] font-bold uppercase tracking-widest ${muted}`}
            >
              {t('Schedule.journal.lessonDate')}
            </label>
            <div className='relative'>
              <Search
                size={14}
                className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 ${muted}`}
              />
              <input
                id='journal-lesson-date'
                type='date'
                value={lessonDate}
                onChange={(e) => {
                  setLessonDate(e.target.value);
                  setOffset(0);
                }}
                className={`${input} pl-9 [color-scheme:dark]`}
              />
            </div>
          </div>
          <div className='flex items-end'>
            {hasActiveFilters ? (
              <button
                type='button'
                onClick={resetFilters}
                className={`${btnSecondary} w-full justify-center sm:w-auto`}
              >
                <X size={14} /> {t('common.resetFilters')}
              </button>
            ) : (
              <p className={`flex items-center gap-1.5 pb-2.5 text-xs ${textSecondary}`}>
                <Filter size={14} /> {t('Schedule.journal.filterHint')}
              </p>
            )}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className='grid gap-4 md:grid-cols-3'>
          {[0, 1, 2].map((i) => (
            <SkeletonCard key={i} className='h-36' />
          ))}
        </div>
      ) : lessons.length === 0 ? (
        <div className={emptyState}>
          <p className={`text-sm ${muted}`}>
            {hasActiveFilters ? t('Schedule.journal.noResults') : t('Schedule.journal.noLessons')}
          </p>
        </div>
      ) : (
        <div className='grid gap-4 md:grid-cols-3'>
          {lessons.map((lesson) => {
            const recordsCount = lesson.attendance_records?.length ?? 0;
            const filled = recordsCount > 0;

            return (
              <article
                key={lesson.id}
                className='rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-5 flex flex-col gap-3 transition-colors hover:border-blue-300 dark:hover:border-blue-400/30'
              >
                <div className='min-w-0 flex-1'>
                  <div className='flex min-w-0 items-center gap-2'>
                    <LessonNumberBadge lesson={lesson} />
                    <h3 className={`truncate font-bold ${textPrimary}`}>{lessonTitle(lesson)}</h3>
                  </div>
                  {lessonNumberWithPrefix(lesson) ? (
                    <p className={`mt-1 text-[11px] font-semibold ${textSecondary}`}>
                      {lessonNumberWithPrefix(lesson)}
                    </p>
                  ) : null}
                  <p className={`mt-1 text-xs ${muted}`}>
                    {format(parseISO(lesson.start_time), 'd MMMM yyyy, HH:mm', { locale })}
                  </p>
                  <p className={`mt-0.5 text-[10px] ${textSecondary}`}>
                    {formatLessonRange(lesson.start_time, lesson.end_time)}
                  </p>
                  <span
                    className={`inline-block mt-2 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full border ${lessonStatusClasses(lesson)}`}
                  >
                    {lessonStatusLabel(lesson, 'teacher')}
                  </span>
                  <p className={`mt-2 text-[10px] ${muted}`}>
                    {filled
                      ? t('Schedule.journal.filled', { count: recordsCount })
                      : t('Schedule.journal.notFilled')}
                  </p>
                </div>
                <button
                  type='button'
                  onClick={() => onOpenJournal(lesson)}
                  className={`${btnPrimary} w-full py-2.5`}
                >
                  <ClipboardList size={16} />
                  {t('Schedule.journal.open')}
                </button>
              </article>
            );
          })}
        </div>
      )}

      <div className='mt-8 flex flex-col gap-4'>
        <p
          className={`text-center text-[10px] font-bold uppercase tracking-widest ${textSecondary}`}
        >
          {t('Schedule.journal.navHint')}
        </p>
        <div className='flex flex-wrap justify-center gap-2'>
          {NAV_STEPS.map((step) => (
            <button
              key={`older-${step}`}
              type='button'
              disabled={!hasOlder && offset === 0}
              onClick={() => goOlder(step)}
              className={`${btnSecondary} px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-30`}
              title={t('Schedule.journal.backTitle', { step })}
            >
              <ChevronLeft size={14} />
              {step}
            </button>
          ))}
        </div>
        <div className='flex flex-wrap justify-center gap-2'>
          {NAV_STEPS.map((step) => (
            <button
              key={`newer-${step}`}
              type='button'
              disabled={!hasNewer}
              onClick={() => goNewer(step)}
              className={`${btnSecondary} px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-30`}
              title={t('Schedule.journal.forwardTitle', { step })}
            >
              {step}
              <ChevronRight size={14} />
            </button>
          ))}
        </div>
        <div className='flex justify-center'>
          <button
            type='button'
            disabled={offset === 0}
            onClick={() => setOffset(0)}
            className='text-[10px] font-bold uppercase tracking-widest text-blue-500 hover:text-blue-600 disabled:opacity-30'
          >
            {t('Schedule.journal.toLatest')}
          </button>
        </div>
      </div>
    </section>
  );
}
