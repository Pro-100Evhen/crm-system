import { useMemo } from 'react';

import ProfitStatCard from '@/features/admin/components/profit/ProfitStatCard';
import type { ProfitBreakdownLabels } from '@/features/admin/lib/profitPageLabels';
import Select from '@/components/ui/Select';
import type { ProfitGroupBreakdown } from '@/types/profitAnalytics';
import { formatUah } from '@/utils/workloadPeriod';
import { cardPadding, textPrimary } from '@/styles/theme';

interface ProfitGroupBreakdownProps {
  groups: ProfitGroupBreakdown[];
  selectedGroupId: number | '';
  onGroupChange: (groupId: number | '') => void;
  allGroupsLabel: string;
  labels: ProfitBreakdownLabels;
}

export default function ProfitGroupBreakdownSection({
  groups,
  selectedGroupId,
  onGroupChange,
  allGroupsLabel,
  labels,
}: ProfitGroupBreakdownProps) {
  const selected =
    selectedGroupId === '' ? null : groups.find((group) => group.group_id === selectedGroupId);

  const groupOptions = useMemo(
    () => groups.map((group) => ({ value: group.group_id, label: group.group_name })),
    [groups],
  );

  return (
    <section className={`${cardPadding} space-y-4`}>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
        <h4 className={`text-sm font-bold uppercase tracking-wide ${textPrimary}`}>
          {labels.title}
        </h4>
        <Select
          label={labels.groupColumn}
          value={selectedGroupId}
          onChange={onGroupChange}
          options={groupOptions}
          placeholder={allGroupsLabel}
          clearable
          fullWidth={false}
          align='right'
          className='w-full sm:w-64'
        />
      </div>

      {groups.length === 0 ? (
        <p className='text-sm text-slate-500'>{labels.noGroups}</p>
      ) : selectedGroupId === '' ? (
        <div className='overflow-x-auto'>
          <table className='min-w-full text-left text-sm'>
            <thead>
              <tr className='border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500'>
                <th className='py-2 pr-4'>{labels.groupColumn}</th>
                <th className='py-2 pr-4'>{labels.revenue}</th>
                <th className='py-2 pr-4'>{labels.salary}</th>
                <th className='py-2 pr-4'>{labels.profit}</th>
                <th className='py-2'>{labels.lessons}</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <tr key={group.group_id} className='border-b border-slate-100'>
                  <td className='py-3 pr-4 font-medium text-slate-800'>{group.group_name}</td>
                  <td className='py-3 pr-4 tabular-nums'>{formatUah(group.revenue)}</td>
                  <td className='py-3 pr-4 tabular-nums text-rose-600'>
                    {formatUah(group.teacher_salary)}
                  </td>
                  <td className='py-3 pr-4 tabular-nums text-emerald-700'>
                    {formatUah(group.profit)}
                  </td>
                  <td className='py-3 tabular-nums'>{group.completed_lessons}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : selected ? (
        <GroupDetail group={selected} labels={labels} />
      ) : null}
    </section>
  );
}

function GroupDetail({
  group,
  labels,
}: {
  group: ProfitGroupBreakdown;
  labels: ProfitGroupBreakdownProps['labels'];
}) {
  return (
    <div className='space-y-4'>
      <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
        <ProfitStatCard compact label={labels.revenue} value={formatUah(group.revenue)} />
        <ProfitStatCard
          compact
          label={labels.salary}
          value={formatUah(group.teacher_salary)}
          valueClass='text-rose-600'
        />
        <ProfitStatCard
          compact
          label={labels.profit}
          value={formatUah(group.profit)}
          valueClass='text-emerald-700'
        />
        <ProfitStatCard compact label={labels.lessons} value={String(group.completed_lessons)} />
      </div>

      {group.teacher_name ? (
        <p className='text-sm text-slate-600'>
          {labels.teacher}: <span className='font-medium text-slate-800'>{group.teacher_name}</span>
        </p>
      ) : null}

      <div className='grid gap-4 lg:grid-cols-2'>
        <StudentList
          title={labels.paid}
          hint={labels.paidHint}
          empty={labels.noPaid}
          emptyHint={labels.noPaidHint}
          rows={group.students_paid.map((row) => ({
            id: row.student_id,
            name: row.student_name,
            detail: formatUah(row.expected_amount),
          }))}
        />
        <StudentList
          title={labels.debtors}
          empty={labels.noDebtors}
          rows={group.students_debtors.map((row) => ({
            id: row.student_id,
            name: row.student_name,
            detail: formatUah(row.debt_amount),
          }))}
          accent='text-rose-600'
        />
      </div>
    </div>
  );
}

function StudentList({
  title,
  hint,
  empty,
  emptyHint,
  rows,
  accent,
}: {
  title: string;
  hint?: string;
  empty: string;
  emptyHint?: string;
  rows: Array<{ id: number; name: string; detail: string }>;
  accent?: string;
}) {
  return (
    <div className='rounded-lg border border-slate-200 p-4'>
      <p className='text-xs font-semibold uppercase tracking-wide text-slate-500'>{title}</p>
      {hint ? <p className='mt-1 text-xs text-slate-500'>{hint}</p> : null}
      {rows.length === 0 ? (
        <div className='mt-2 text-sm text-slate-500'>
          <p>{empty}</p>
          {emptyHint ? <p className='mt-1 text-xs'>{emptyHint}</p> : null}
        </div>
      ) : (
        <ul className='mt-3 max-h-56 space-y-2 overflow-y-auto'>
          {rows.map((row) => (
            <li key={row.id} className='flex items-center justify-between gap-2 text-sm'>
              <span className='truncate font-medium text-slate-800'>{row.name}</span>
              <span className={`shrink-0 tabular-nums ${accent ?? 'text-slate-600'}`}>
                {row.detail}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
