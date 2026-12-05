import { Calendar, Database, Eye, Info, Tag, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { ActivityLog } from '@/types/activityLog';
import {
  formatActivityLogDate,
  formatActivityLogDateCompact,
  formatSubjectType,
  getCauserInitials,
  getCauserName,
  getEventColor,
} from '@/features/admin/lib/activityLogFormatters';
import { btnSecondary, muted, tableHead, textPrimary, textSecondary } from '@/styles/theme';

interface ActivityLogsTableProps {
  logs: ActivityLog[];
  systemActorLabel: string;
  onSelect: (log: ActivityLog) => void;
  isEmptyFiltered?: boolean;
}

function LogActor({
  log,
  systemActorLabel,
  compact = false,
}: {
  log: ActivityLog;
  systemActorLabel: string;
  compact?: boolean;
}) {
  return (
    <div className='flex min-w-0 items-center gap-2'>
      <div
        className={`flex shrink-0 items-center justify-center rounded-full bg-blue-600 font-bold uppercase text-white dark:bg-blue-500 ${
          compact ? 'h-7 w-7 text-[9px]' : 'h-8 w-8 text-[10px]'
        }`}
      >
        {getCauserInitials(log, systemActorLabel)}
      </div>
      <span className={`truncate font-medium ${textPrimary}`}>
        {getCauserName(log, systemActorLabel)}
      </span>
    </div>
  );
}

function LogSubject({ log }: { log: ActivityLog }) {
  return (
    <div className='flex min-w-0 flex-col'>
      <span className='truncate text-xs font-semibold text-blue-600 dark:text-blue-400'>
        {formatSubjectType(log.subject_type)}
      </span>
      <span className={`text-[10px] ${muted}`}>ID: {log.subject_id}</span>
    </div>
  );
}

function LogEventBadge({ event }: { event: string }) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${getEventColor(event)}`}
    >
      {event}
    </span>
  );
}

function LogDetailsButton({
  onClick,
  label,
  fullWidth = false,
  responsive = false,
}: {
  onClick: () => void;
  label: string;
  fullWidth?: boolean;
  /** In table: icon-only below xl, label from xl up. */
  responsive?: boolean;
}) {
  return (
    <button
      type='button'
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`${btnSecondary} inline-flex max-w-full items-center justify-center gap-1.5 whitespace-nowrap text-xs ${
        responsive ? 'p-1.5 lg:px-2.5' : 'px-2.5 py-1.5'
      } ${fullWidth ? 'w-full' : ''}`}
    >
      <Eye size={14} className='shrink-0' />
      {responsive ? (
        <span className='hidden truncate lg:inline'>{label}</span>
      ) : (
        <span className='truncate'>{label}</span>
      )}
    </button>
  );
}

function LogCard({
  log,
  systemActorLabel,
  onSelect,
  detailsLabel,
}: {
  log: ActivityLog;
  systemActorLabel: string;
  onSelect: (log: ActivityLog) => void;
  detailsLabel: string;
}) {
  const { t } = useTranslation();

  return (
    <article className='rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-4 transition-colors hover:bg-[var(--color-hover-surface)]'>
      <div className='min-w-0 space-y-1'>
        <p className={`text-xs font-medium ${muted}`}>{formatActivityLogDate(log.created_at)}</p>
        <LogActor log={log} systemActorLabel={systemActorLabel} compact />
      </div>

      <div className='mt-3 flex flex-wrap items-center gap-2'>
        <LogEventBadge event={log.event} />
        <LogSubject log={log} />
      </div>

      {log.description ? (
        <p className={`mt-3 line-clamp-2 text-sm leading-relaxed ${textSecondary}`}>
          {log.description}
        </p>
      ) : (
        <p className={`mt-3 text-sm italic ${muted}`}>{t('ActivityLogs.noDescription')}</p>
      )}

      <div className='mt-3'>
        <LogDetailsButton onClick={() => onSelect(log)} label={detailsLabel} fullWidth />
      </div>
    </article>
  );
}

export default function ActivityLogsTable({
  logs,
  systemActorLabel,
  onSelect,
  isEmptyFiltered = false,
}: ActivityLogsTableProps) {
  const { t } = useTranslation();
  const detailsLabel = t('ActivityLogs.details');

  if (logs.length === 0) {
    return (
      <div className={`px-6 py-16 text-center text-sm ${muted}`}>
        {isEmptyFiltered ? t('ActivityLogs.emptyFiltered') : t('ActivityLogs.empty')}
      </div>
    );
  }

  return (
    <>
      <div className='space-y-3 p-3 md:hidden'>
        {logs.map((log) => (
          <LogCard
            key={log.id}
            log={log}
            systemActorLabel={systemActorLabel}
            onSelect={onSelect}
            detailsLabel={detailsLabel}
          />
        ))}
      </div>

      <div className='hidden min-w-0 md:block'>
        <table className='w-full table-fixed border-collapse text-left'>
          <thead>
            <tr className={`${tableHead} border-b border-[var(--color-border-subtle)]`}>
              <th className='w-[10%] px-2 py-3 font-medium lg:px-3'>
                <span className='hidden lg:inline'>
                  <Calendar size={14} className='mr-1 inline' />
                </span>
                {t('ActivityLogs.date')}
              </th>
              <th className='w-[17%] px-2 py-3 font-medium lg:px-3'>
                <span className='hidden lg:inline'>
                  <User size={14} className='mr-1 inline' />
                </span>
                {t('ActivityLogs.actor')}
              </th>
              <th className='w-[12%] px-2 py-3 font-medium lg:px-3'>
                <span className='hidden lg:inline'>
                  <Database size={14} className='mr-1 inline' />
                </span>
                {t('ActivityLogs.subject')}
              </th>
              <th className='w-[10%] px-2 py-3 font-medium lg:px-3'>
                <span className='hidden lg:inline'>
                  <Tag size={14} className='mr-1 inline' />
                </span>
                {t('ActivityLogs.event')}
              </th>
              <th className='min-w-0 px-2 py-3 font-medium lg:px-3'>
                <span className='hidden lg:inline'>
                  <Info size={14} className='mr-1 inline' />
                </span>
                {t('ActivityLogs.description')}
              </th>
              <th className='w-11 shrink-0 px-1 py-3 text-right font-medium lg:w-[6.75rem] lg:px-2'>
                <span className='sr-only'>{t('ActivityLogs.details')}</span>
                <span className='hidden lg:inline' aria-hidden>
                  {t('ActivityLogs.details')}
                </span>
              </th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr
                key={log.id}
                className='border-b border-[var(--color-border-subtle)] text-sm transition-colors last:border-b-0 hover:bg-[var(--color-hover-surface)]'
              >
                <td className={`truncate px-2 py-3 text-xs lg:px-3 ${textSecondary}`}>
                  <span title={formatActivityLogDate(log.created_at)}>
                    {formatActivityLogDateCompact(log.created_at)}
                  </span>
                </td>
                <td className='truncate px-2 py-3 lg:px-3'>
                  <LogActor log={log} systemActorLabel={systemActorLabel} />
                </td>
                <td className='truncate px-2 py-3 lg:px-3'>
                  <LogSubject log={log} />
                </td>
                <td className='px-2 py-3 lg:px-3'>
                  <LogEventBadge event={log.event} />
                </td>
                <td
                  className={`min-w-0 truncate px-2 py-3 lg:px-3 ${muted}`}
                  title={log.description}
                >
                  {log.description || '—'}
                </td>
                <td className='w-11 shrink-0 overflow-hidden px-1 py-3 text-right lg:w-[6.75rem] lg:px-2'>
                  <div className='flex justify-end'>
                    <LogDetailsButton
                      onClick={() => onSelect(log)}
                      label={detailsLabel}
                      responsive
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
