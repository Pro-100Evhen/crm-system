import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useActivityLogs } from '@/hooks/queries/useActivityLogs';
import { formatActivityLogDate, getCauserName } from '@/features/admin/lib/activityLogFormatters';
import type { ActivityLog } from '@/types/activityLog';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { motionRow, motionStaggerItem, staggerStyle } from '@/styles/motion';
import { card } from '@/styles/theme';

function eventStatus(event: string): 'success' | 'warning' | 'info' {
  if (event === 'created') return 'success';
  if (event === 'deleted') return 'warning';
  return 'info';
}

function ActivityPreviewRow({
  log,
  systemActorLabel,
}: {
  log: ActivityLog;
  systemActorLabel: string;
}) {
  const status = eventStatus(log.event);
  const actor = getCauserName(log, systemActorLabel);

  const dotClass =
    status === 'success'
      ? 'bg-emerald-500 shadow-[0_0_6px_rgba(52,211,153,0.5)] dark:bg-emerald-400'
      : status === 'warning'
        ? 'bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.45)] dark:bg-amber-400'
        : 'bg-blue-500 shadow-[0_0_6px_rgba(59,130,246,0.45)] dark:bg-blue-400';

  return (
    <div
      className={`${motionRow} flex items-start gap-3 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] p-3 hover:border-[var(--color-border)]`}
    >
      <div className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${dotClass}`} />
      <div className='min-w-0 flex-1'>
        <p className='truncate text-sm font-medium text-[var(--color-text-secondary)]'>
          {log.description || `${log.event} · ${actor}`}
        </p>
        <p className='mt-0.5 text-xs text-[var(--color-text-muted)]'>
          {formatActivityLogDate(log.created_at)}
        </p>
      </div>
    </div>
  );
}

export default function HomeRecentActivity() {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useActivityLogs({ page: 1 });
  const logs = useMemo(() => (data?.logs ?? []).slice(0, 4), [data?.logs]);
  const systemActorLabel = t('Admin.logsSystemActor');

  return (
    <div
      className={`${card} w-full flex-shrink-0 snap-center space-y-3 p-6 md:w-auto md:flex-shrink`}
    >
      <div className='mb-1 flex items-center justify-between'>
        <h3 className='text-sm font-semibold text-[var(--color-text-primary)]'>
          {t('Home.recentEvents')}
        </h3>
        <Link
          to='/admin/logs'
          className='text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
        >
          {t('Home.viewAllLogs')}
        </Link>
      </div>

      {isLoading ? (
        <SkeletonLayout variant='dashboard-widget-list' />
      ) : isError || logs.length === 0 ? (
        <p className='text-sm text-[var(--color-text-muted)]'>{t('Home.noRecentEvents')}</p>
      ) : (
        logs.map((log: ActivityLog, index: number) => (
          <div key={log.id} className={motionStaggerItem} style={staggerStyle(index)}>
            <ActivityPreviewRow log={log} systemActorLabel={systemActorLabel} />
          </div>
        ))
      )}
    </div>
  );
}
