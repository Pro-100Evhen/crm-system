import { CalendarDays, ChevronDown, Pencil, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import Collapsible from '@/components/ui/Collapsible';
import GroupExpandedPanel from '@/features/admin/components/groups/GroupExpandedPanel';
import { GroupArchiveButton } from '@/features/admin/components/groups/GroupArchiveConfirmModal';
import { GroupDeleteButton } from '@/features/admin/components/groups/GroupDeleteConfirmModal';
import type { GroupRowActions } from '@/features/admin/components/groups/groupRowActions';
import {
  groupStatusClassName,
  groupStatusLabel,
  initialsFromName,
  resolveGroupAccentColor,
} from '@/features/admin/lib/adminFormatters';
import type { AdminGroup } from '@/types/admin';
import { motionChevron, motionChevronOpen, motionExpanded } from '@/styles/motion';
import {
  btnSecondary,
  cardInteractive,
  muted,
  panelInset,
  textPrimary,
  textSecondary,
} from '@/styles/theme';

interface GroupListCardProps {
  group: AdminGroup;
  rowActions: GroupRowActions;
  expanded: boolean;
  onToggleExpand: () => void;
  showGroupActions?: boolean;
}

export default function GroupListCard({
  group,
  rowActions,
  expanded,
  onToggleExpand,
  showGroupActions = true,
}: GroupListCardProps) {
  const { onPlanLessons, onEdit, onArchive, onDelete, actionsDisabled } = rowActions;
  const { t } = useTranslation();
  const accentColor = resolveGroupAccentColor(group.status);
  const canOpenSchedule = group.status === 'active';

  return (
    <article
      className={`flex overflow-hidden rounded-2xl border ${cardInteractive} ${
        expanded ? motionExpanded : 'border-[var(--color-border)]'
      }`}
    >
      <div
        className='w-1.5 shrink-0 self-stretch'
        style={{ backgroundColor: accentColor }}
        aria-hidden
      />

      <div className='min-w-0 flex-1'>
        <div className='flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between'>
          <button
            type='button'
            onClick={onToggleExpand}
            aria-expanded={expanded}
            className='flex min-w-0 flex-1 items-start gap-4 text-left'
          >
            <div
              className='mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-white shadow-sm'
              style={{ backgroundColor: accentColor }}
            >
              {initialsFromName(group.name)}
            </div>

            <div className='min-w-0 flex-1'>
              <div className='flex flex-wrap items-center gap-2'>
                <h4 className={`truncate text-lg font-bold ${textPrimary}`}>{group.name}</h4>
                <span
                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${groupStatusClassName(group.status)}`}
                >
                  {groupStatusLabel(group.status, t)}
                </span>
              </div>

              {!group.teacher ? (
                <p className='mt-1 text-[11px] font-medium text-amber-600 dark:text-amber-400'>
                  {t('GroupsTab.unassignedTeacher')}
                </p>
              ) : (
                <p className={`mt-1 text-xs ${muted}`}>{group.teacher.name}</p>
              )}

              <div className='mt-3 flex flex-wrap gap-2'>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] ${panelInset} px-2.5 py-1 text-[11px] font-semibold ${textSecondary}`}
                >
                  <Users size={12} />
                  {t('GroupsTab.studentsCount', { count: group.students_count ?? 0 })}
                  {group.max_students ? (
                    <span className={muted}> / {group.max_students}</span>
                  ) : null}
                </span>
                {group.teacher ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border border-[var(--color-border)] ${panelInset} px-2.5 py-1 text-[11px] font-semibold ${textSecondary}`}
                  >
                    {t('GroupsTab.thTeacher')}: {group.teacher.name}
                  </span>
                ) : null}
              </div>
            </div>
          </button>

          <div className='flex shrink-0 flex-wrap items-center gap-2'>
            {showGroupActions ? (
              <>
                <button
                  type='button'
                  onClick={() => onEdit(group)}
                  className={`${btnSecondary} text-xs`}
                  title={t('GroupsTab.editGroup.action')}
                >
                  <Pencil size={14} />
                </button>
                <button
                  type='button'
                  onClick={() => onPlanLessons(group)}
                  className={`${btnSecondary} text-xs disabled:cursor-not-allowed disabled:opacity-50`}
                  disabled={!canOpenSchedule}
                  title={
                    canOpenSchedule
                      ? t('GroupsTab.openSchedule')
                      : t('GroupsTab.scheduleDisabledHint')
                  }
                >
                  <CalendarDays size={14} />
                </button>
                <GroupArchiveButton
                  onClick={() => onArchive(group)}
                  disabled={actionsDisabled}
                  iconOnly
                />
                <GroupDeleteButton
                  onClick={() => onDelete(group)}
                  disabled={actionsDisabled}
                  iconOnly
                />
              </>
            ) : null}
            <button
              type='button'
              onClick={onToggleExpand}
              aria-expanded={expanded}
              className={`${motionChevron} rounded-full p-2 transition-colors ${
                expanded
                  ? `${motionChevronOpen} bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400`
                  : 'bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]'
              }`}
              title={t('GroupsTab.management.toggleGroupDetails')}
            >
              <ChevronDown size={18} />
            </button>
          </div>
        </div>

        <Collapsible open={expanded} lazy>
          <div className='border-t border-[var(--color-border-subtle)] bg-[var(--color-border-subtle)]'>
            <GroupExpandedPanel
              group={group}
              rowActions={rowActions}
              showGroupActions={showGroupActions}
            />
          </div>
        </Collapsible>
      </div>
    </article>
  );
}
