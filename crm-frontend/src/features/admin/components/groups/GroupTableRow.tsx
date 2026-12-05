import { ChevronDown, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import GroupRowActionsBar from '@/features/admin/components/groups/GroupRowActionsBar';
import type { GroupRowActions } from '@/features/admin/components/groups/groupRowActions';
import { groupStatusClassName, groupStatusLabel } from '@/features/admin/lib/adminFormatters';
import type { AdminGroup } from '@/types/admin';
import { muted, textPrimary, textSecondary } from '@/styles/theme';

interface GroupTableRowProps {
  group: AdminGroup;
  rowActions: GroupRowActions;
  expanded?: boolean;
  onToggleExpand?: () => void;
}

export default function GroupTableRow(props: GroupTableRowProps) {
  const { group, rowActions, expanded = false, onToggleExpand } = props;
  const { t } = useTranslation();

  return (
    <tr className='group/row transition-colors hover:bg-[var(--color-hover-surface)]'>
      <td className='px-6 py-4'>
        <div className='flex items-start gap-2'>
          {onToggleExpand ? (
            <button
              type='button'
              onClick={onToggleExpand}
              className='mt-0.5 rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              aria-expanded={expanded}
              aria-label={t('GroupsTab.management.toggleGroupDetails')}
            >
              {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
          ) : null}
          <div>
            <button
              type='button'
              onClick={onToggleExpand}
              className={`text-left font-bold ${textPrimary} transition-colors group-hover/row:text-blue-600 dark:group-hover/row:text-blue-400`}
            >
              {group.name}
            </button>
            {group.teacher ? null : (
              <p className='mt-1 text-[11px] font-medium text-amber-600 dark:text-amber-400'>
                {t('GroupsTab.unassignedTeacher')}
              </p>
            )}
          </div>
        </div>
      </td>
      <td className={`px-4 py-4 font-medium ${textSecondary}`}>{group.teacher?.name ?? '—'}</td>
      <td className={`px-4 py-4 tabular-nums ${textSecondary}`}>
        {t('GroupsTab.studentsCount', { count: group.students_count ?? 0 })}
        {group.max_students ? <span className={muted}> / {group.max_students}</span> : null}
      </td>
      <td className='px-4 py-4'>
        <span
          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${groupStatusClassName(group.status)}`}
        >
          {groupStatusLabel(group.status, t)}
        </span>
      </td>
      <td className='px-6 py-4 text-right'>
        <GroupRowActionsBar group={group} rowActions={rowActions} />
      </td>
    </tr>
  );
}
