import { useTranslation } from 'react-i18next';

import {
  attendanceStatusClassName,
  attendanceStatusLabel,
} from '@/features/admin/lib/groupRosterDisplay';
import ListPagination from '@/components/ui/ListPagination';
import type { ClientPaginationResult } from '@/hooks/useClientPagination';
import { motionRow } from '@/styles/motion';
import { muted } from '@/styles/theme';
import type { StudentAttendanceRow } from './studentHomeTypes';

export interface StudentAttendanceSectionProps {
  isLoading: boolean;
  attendanceHistory: StudentAttendanceRow[];
  attendancePagination: ClientPaginationResult<StudentAttendanceRow>;
}

export default function StudentAttendanceSection({
  isLoading,
  attendanceHistory,
  attendancePagination,
}: StudentAttendanceSectionProps) {
  const { t } = useTranslation();

  const historyRowClass = 'flex-col items-start sm:flex-row sm:items-center sm:justify-between';

  return (
    <section>
      <div className='mb-3'>
        <h2 className='text-sm font-semibold uppercase tracking-wide text-[var(--color-text-muted)]'>
          {t('Home.studentDashboard.attendanceTitle')}
        </h2>
        <p className='mt-1 text-sm text-[var(--color-text-muted)]'>
          {t('Home.studentDashboard.attendanceHint')}
        </p>
      </div>
      {isLoading ? (
        <p className={`text-sm ${muted}`}>{t('Home.studentDashboard.loading')}</p>
      ) : attendanceHistory.length === 0 ? (
        <p className={`text-sm ${muted}`}>{t('GroupsTab.management.emptyHistory')}</p>
      ) : (
        <>
          <ul className='space-y-2'>
            {attendancePagination.items.map((row) => (
              <li
                key={`${row.lesson_id}-${row.start_time}`}
                className={`${motionRow} flex min-w-0 items-center justify-between gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/70 px-3 py-2 text-sm hover:border-[var(--color-border)] ${historyRowClass}`}
              >
                <div className='min-w-0'>
                  <p className='break-words'>{row.lesson_title ?? `#${row.lesson_id}`}</p>
                  <p className={`text-xs ${muted}`}>{row.start_time?.slice(0, 10) ?? '—'}</p>
                </div>
                <span
                  className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${attendanceStatusClassName(row.status)}`}
                >
                  {attendanceStatusLabel(row.status, t)}
                </span>
              </li>
            ))}
          </ul>
          <ListPagination
            page={attendancePagination.page}
            lastPage={attendancePagination.lastPage}
            total={attendancePagination.total}
            from={attendancePagination.from}
            to={attendancePagination.to}
            onPageChange={attendancePagination.setPage}
          />
        </>
      )}
    </section>
  );
}
