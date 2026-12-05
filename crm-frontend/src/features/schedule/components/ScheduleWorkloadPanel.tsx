import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Calculator, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useScheduleCalendarCulture } from '@/features/schedule/hooks/useScheduleCalendarCulture';
import { useTeacherWorkload } from '@/hooks/queries/useTeacherWorkload';
import type { WorkloadPeriod } from '@/types/teacherWorkload';
import { workloadPeriodBounds } from '@/utils/workloadPeriod';
import SalaryCalculatorModal from './SalaryCalculatorModal';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { card, panelInset, textMutedSm, textPrimary, textSecondary } from '@/styles/theme';

interface TeacherOption {
  id: number;
  name: string;
}

interface ScheduleWorkloadPanelProps {
  anchorDate: Date;
  teachers: TeacherOption[];
  selectedTeacherId: number | '';
  selectedTeacherName: string | null;
  onTeacherChange: (id: number | '') => void;
}

export default function ScheduleWorkloadPanel({
  anchorDate,
  teachers,
  selectedTeacherId,
  selectedTeacherName,
  onTeacherChange,
}: ScheduleWorkloadPanelProps) {
  const { t } = useTranslation();
  const { locale } = useScheduleCalendarCulture();
  const [period, setPeriod] = useState<WorkloadPeriod>('week');
  const [collapsed, setCollapsed] = useState(false);
  const [salaryOpen, setSalaryOpen] = useState(false);

  const anchorFrom = useMemo(
    () => workloadPeriodBounds(period, anchorDate).from,
    [period, anchorDate],
  );

  const teacherFilterId = selectedTeacherId === '' ? undefined : selectedTeacherId;

  const { data, isLoading, isError } = useTeacherWorkload(period, anchorFrom, teacherFilterId);

  const periodLabel = useMemo(() => {
    const { from, to } = workloadPeriodBounds(period, anchorDate);
    const fromD = new Date(from);
    const toD = new Date(to);
    if (period === 'month') {
      return format(fromD, 'LLLL yyyy', { locale });
    }
    return `${format(fromD, 'd MMM', { locale })} – ${format(toD, 'd MMM yyyy', { locale })}`;
  }, [period, anchorDate, locale]);

  const selectedCount =
    data?.selected_teacher?.lessons_count ??
    (teacherFilterId != null
      ? data?.teachers.find((t) => t.teacher_id === teacherFilterId)?.lessons_count
      : undefined);

  const showInitialSkeleton = isLoading && data == null;

  return (
    <>
      <aside className={`overflow-hidden rounded-2xl ${card} lg:sticky lg:top-4 lg:self-start`}>
        <div className='flex items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] p-4'>
          <div>
            <p className={`text-xs font-semibold uppercase tracking-wide ${textMutedSm}`}>
              {t('Schedule.workload.title')}
            </p>
            <p className={`mt-0.5 text-sm font-medium ${textSecondary}`}>{periodLabel}</p>
          </div>
          <button
            type='button'
            onClick={() => setCollapsed((v) => !v)}
            className='rounded-lg p-2 text-[var(--color-text-muted)] hover:bg-[var(--color-hover-surface)] lg:hidden'
            aria-expanded={!collapsed}
            aria-label={collapsed ? t('common.expand') : t('common.collapse')}
          >
            {collapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
          </button>
        </div>

        <div className={`${collapsed ? 'hidden lg:block' : 'block'} space-y-4 p-4`}>
          <div className={`flex rounded-lg border border-[var(--color-border)] ${panelInset} p-1`}>
            {(['week', 'month'] as const).map((p) => (
              <button
                key={p}
                type='button'
                onClick={() => setPeriod(p)}
                className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors ${
                  period === p
                    ? 'border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-blue-700 dark:text-blue-300 shadow-sm'
                    : `${textMutedSm} hover:text-[var(--color-text-primary)]`
                }`}
              >
                {p === 'week' ? t('Schedule.workload.week') : t('Schedule.workload.month')}
              </button>
            ))}
          </div>

          {selectedTeacherId !== '' && selectedTeacherName ? (
            <div className='flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 dark:border-blue-400/25 dark:bg-blue-500/10'>
              <div className='min-w-0 flex-1'>
                <p className='text-[10px] font-semibold uppercase tracking-wide text-blue-600/80 dark:text-blue-400/80'>
                  {t('Schedule.workload.teacherFilter')}
                </p>
                <p className='truncate text-sm font-medium text-blue-900 dark:text-blue-200'>
                  {selectedTeacherName}
                </p>
              </div>
              <button
                type='button'
                onClick={() => onTeacherChange('')}
                className='shrink-0 rounded-md p-1 text-blue-600 transition-colors hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-900/60'
                aria-label={t('Schedule.workload.clearTeacherFilter')}
              >
                <X size={16} />
              </button>
            </div>
          ) : (
            <p
              className={`rounded-lg border border-dashed border-[var(--color-border)] ${panelInset} px-3 py-2 text-xs ${textMutedSm}`}
            >
              {t('Schedule.workload.selectTeacherHint')}
            </p>
          )}

          {showInitialSkeleton ? (
            <SkeletonLayout variant='workload-panel' />
          ) : isError ? (
            <p className='text-xs text-red-600 dark:text-red-400'>
              {t('Schedule.workload.loadError')}
            </p>
          ) : (
            <>
              <div className='grid grid-cols-2 gap-3'>
                <div className={`rounded-lg border border-[var(--color-border)] ${panelInset} p-3`}>
                  <p className={`text-xs font-medium uppercase tracking-wide ${textMutedSm}`}>
                    {t('Schedule.workload.totalLessons')}
                  </p>
                  <p className={`mt-1 text-2xl font-bold tabular-nums ${textPrimary}`}>
                    {data?.total_lessons ?? 0}
                  </p>
                </div>
                <div
                  className={`rounded-lg border p-3 transition-colors ${
                    teacherFilterId != null
                      ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-400/25 dark:bg-emerald-500/10'
                      : 'border-[var(--color-border)] bg-[var(--color-border-subtle)]'
                  }`}
                >
                  <p
                    className={`text-xs font-medium uppercase tracking-wide ${
                      teacherFilterId != null
                        ? 'text-emerald-700/80 dark:text-emerald-300/80'
                        : 'text-[var(--color-text-muted)]'
                    }`}
                  >
                    {t('Schedule.workload.selected')}
                  </p>
                  <p
                    className={`mt-1 text-2xl font-bold tabular-nums ${
                      teacherFilterId != null
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : 'text-[var(--color-text-muted)]'
                    }`}
                  >
                    {teacherFilterId != null ? (selectedCount ?? 0) : '—'}
                  </p>
                </div>
              </div>

              {(data?.unassigned_lessons ?? 0) > 0 ? (
                <p className='rounded-lg border border-amber-100 bg-amber-50 px-2 py-1.5 text-xs text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-300'>
                  {t('Schedule.workload.unassigned', { count: data?.unassigned_lessons })}
                </p>
              ) : null}

              <div className='schedule-modal-scroll max-h-[220px] min-h-[220px] space-y-1 overflow-y-auto'>
                {(data?.teachers ?? []).length === 0 ? (
                  <p className={`py-2 text-xs ${textMutedSm}`}>
                    {t('Schedule.workload.noLessons')}
                  </p>
                ) : (
                  data?.teachers.map((row) => {
                    const active = teacherFilterId === row.teacher_id;
                    return (
                      <button
                        key={row.teacher_id}
                        type='button'
                        onClick={() => onTeacherChange(row.teacher_id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                          active
                            ? 'border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-400/25 dark:bg-blue-500/10 dark:text-blue-200'
                            : `border-transparent ${textSecondary} hover:bg-[var(--color-hover-surface)]`
                        }`}
                      >
                        <span className='truncate font-medium'>{row.teacher_name}</span>
                        <span className='shrink-0 font-semibold tabular-nums text-blue-600 dark:text-blue-400'>
                          {row.lessons_count}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </>
          )}

          <button
            type='button'
            onClick={() => setSalaryOpen(true)}
            className='inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700'
          >
            <Calculator size={16} /> {t('Schedule.workload.salaryCalc')}
          </button>
        </div>
      </aside>

      {salaryOpen ? (
        <SalaryCalculatorModal
          key={`${teacherFilterId}-${period}-${anchorDate.toISOString()}`}
          onClose={() => setSalaryOpen(false)}
          teachers={teachers}
          period={period}
          anchorDate={anchorDate}
          initialTeacherId={teacherFilterId}
        />
      ) : null}
    </>
  );
}
