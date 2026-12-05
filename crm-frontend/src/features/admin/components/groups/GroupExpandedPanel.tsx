import { useState } from 'react';
import { ChevronDown, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import Collapsible from '@/components/ui/Collapsible';
import GroupRosterManagement from '@/features/admin/components/groups/GroupRosterManagement';
import { motionChevron, motionChevronOpen } from '@/styles/motion';
import type { GroupRowActions } from '@/features/admin/components/groups/groupRowActions';
import { useGroupManagement } from '@/hooks/queries/useGroupManagement';
import type { AdminGroup } from '@/types/admin';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { btnSecondary, card, muted, textPrimary, textSecondary } from '@/styles/theme';

interface GroupExpandedPanelProps {
  group: AdminGroup;
  rowActions: GroupRowActions;
  showGroupActions?: boolean;
}

export default function GroupExpandedPanel({
  group,
  rowActions,
  showGroupActions = true,
}: GroupExpandedPanelProps) {
  const { t } = useTranslation();
  const { data, isLoading, isError, refetch } = useGroupManagement(group.id, true);
  const [studentsOpen, setStudentsOpen] = useState(true);

  if (isLoading) {
    return (
      <div className='px-3 py-6 sm:px-6'>
        <SkeletonLayout variant='admin-panel' />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className='space-y-3 px-3 py-8 text-center sm:px-6'>
        <p className='text-sm text-red-600'>{t('GroupsTab.management.loadError')}</p>
        <button type='button' onClick={() => void refetch()} className={btnSecondary}>
          {t('GroupsTab.refresh')}
        </button>
      </div>
    );
  }

  const summary = data.summary;
  const canOpenSchedule = group.status === 'active';

  return (
    <div className='min-w-0 space-y-4 overflow-hidden border-t border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/40 px-3 py-4 sm:px-6 sm:py-5'>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div className='grid w-full min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
          <div className={`${card} px-4 py-3`}>
            <p className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>
              {t('GroupsTab.management.totalLessons')}
            </p>
            <p className={`mt-1 text-xl font-bold tabular-nums ${textPrimary}`}>
              {summary.total_lessons}
            </p>
          </div>
          <div className={`${card} px-4 py-3`}>
            <p className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>
              {t('GroupsTab.management.completedLessons')}
            </p>
            <p className={`mt-1 text-xl font-bold tabular-nums ${textPrimary}`}>
              {summary.completed_lessons}
            </p>
          </div>
          <button
            type='button'
            onClick={() => setStudentsOpen((open) => !open)}
            className={`${card} px-4 py-3 text-left transition-colors hover:border-blue-300 dark:hover:border-blue-400/40`}
          >
            <div className='flex items-center justify-between gap-2'>
              <p className={`text-[11px] font-semibold uppercase tracking-wide ${muted}`}>
                {t('GroupsTab.management.studentsToggle')}
              </p>
              <ChevronDown
                size={16}
                className={`${motionChevron} ${studentsOpen ? motionChevronOpen : ''}`}
              />
            </div>
            <p
              className={`mt-1 flex items-center gap-2 text-xl font-bold tabular-nums ${textPrimary}`}
            >
              <Users size={18} className='text-blue-600 dark:text-blue-400' />
              {summary.active_students}
              {group.max_students ? (
                <span className={`text-sm font-medium ${textSecondary}`}>
                  / {group.max_students}
                </span>
              ) : null}
            </p>
          </button>
        </div>

        {showGroupActions ? (
          <div className='flex flex-wrap items-center gap-2'>
            <button
              type='button'
              onClick={() => rowActions.onPlanLessons(group)}
              disabled={!canOpenSchedule}
              className={`${btnSecondary} text-xs disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {t('GroupsTab.openSchedule')}
            </button>
            <button
              type='button'
              onClick={() => rowActions.onEdit(group)}
              className={`${btnSecondary} text-xs`}
            >
              {t('GroupsTab.editGroup.action')}
            </button>
          </div>
        ) : null}
      </div>

      <Collapsible open={studentsOpen} lazy>
        <GroupRosterManagement
          groupId={group.id}
          maxStudents={group.max_students}
          enabled={studentsOpen}
        />
      </Collapsible>
    </div>
  );
}
