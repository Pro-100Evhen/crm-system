import ListPagination from '@/components/ui/ListPagination';
import { ATTENDANCE_BREAKDOWN_PAGE_SIZE } from '@/features/admin/config/attendancePageConfig';
import {
  ATTENDANCE_BREAKDOWN_COLUMNS,
  getBreakdownRowClass,
} from '@/features/admin/lib/attendanceBreakdownConfig';
import type { AttendanceBreakdownLabels } from '@/features/admin/lib/attendancePageLabels';
import { useClientPagination } from '@/hooks/useClientPagination';
import type { AttendanceGroupBreakdown } from '@/types/attendanceAnalytics';
import { cardPadding, textPrimary } from '@/styles/theme';

export interface AttendanceGroupBreakdownSectionModel {
  groups: AttendanceGroupBreakdown[];
  activeGroupId: number | '';
  labels: AttendanceBreakdownLabels;
  onGroupClick: (groupId: number) => void;
}

interface AttendanceGroupBreakdownSectionProps {
  breakdown: AttendanceGroupBreakdownSectionModel;
}

export default function AttendanceGroupBreakdownSection({
  breakdown,
}: AttendanceGroupBreakdownSectionProps) {
  const { groups, onGroupClick, activeGroupId, labels } = breakdown;
  const pagination = useClientPagination(groups, ATTENDANCE_BREAKDOWN_PAGE_SIZE, groups.length);

  if (groups.length === 0) {
    return (
      <section className={`${cardPadding} space-y-4`}>
        <h4 className={`text-sm font-bold uppercase tracking-wide ${textPrimary}`}>
          {labels.title}
        </h4>
        <p className='text-sm text-[var(--color-text-muted)]'>{labels.noGroups}</p>
      </section>
    );
  }

  return (
    <section className={`${cardPadding} space-y-4`}>
      <h4 className={`text-sm font-bold uppercase tracking-wide ${textPrimary}`}>{labels.title}</h4>

      <div className='overflow-x-auto'>
        <table className='min-w-full text-left text-sm'>
          <thead>
            <tr className='border-b border-[var(--color-border)] text-xs uppercase tracking-wide text-[var(--color-text-muted)]'>
              <th className='py-2 pr-4'>{labels.groupColumn}</th>
              {ATTENDANCE_BREAKDOWN_COLUMNS.map((column) => (
                <th key={column.key} className='py-2 pr-4'>
                  {column.label(labels)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pagination.items.map((group) => {
              const isActive = activeGroupId === group.group_id;

              return (
                <tr key={group.group_id} className={getBreakdownRowClass(isActive)}>
                  <td className='py-3 pr-4'>
                    <button
                      type='button'
                      onClick={() => onGroupClick(group.group_id)}
                      className='font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400'
                    >
                      {group.group_name}
                    </button>
                    {group.teacher_name ? (
                      <p className='text-xs text-[var(--color-text-muted)]'>{group.teacher_name}</p>
                    ) : null}
                  </td>
                  {ATTENDANCE_BREAKDOWN_COLUMNS.map((column) => (
                    <td key={column.key} className={`py-3 pr-4 ${column.className ?? ''}`}>
                      {column.value(group)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ListPagination
        page={pagination.page}
        lastPage={pagination.lastPage}
        total={pagination.total}
        from={pagination.from}
        to={pagination.to}
        onPageChange={pagination.setPage}
      />
    </section>
  );
}
