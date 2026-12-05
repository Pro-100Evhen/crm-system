import { History } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import ActivityLogDetailModal from '@/features/admin/components/activityLogs/ActivityLogDetailModal';
import ActivityLogsFilters from '@/features/admin/components/activityLogs/ActivityLogsFilters';
import ActivityLogsTable from '@/features/admin/components/activityLogs/ActivityLogsTable';
import { useActivityLogsPage } from '@/features/admin/hooks/useActivityLogsPage';
import Pagination from '@/components/ui/Pagination';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { card, pageSubtitle, pageTitle } from '@/styles/theme';

export default function ActivityLogsPage() {
  const { t } = useTranslation();
  const logsPage = useActivityLogsPage();

  const systemActorLabel = t('Admin.logsSystemActor');
  const title = t('Admin.name7');
  const subtitle = t('Admin.desc7');

  const pagination = logsPage.pagination;
  const rangeLabel =
    pagination?.from != null && pagination?.to != null && pagination.total != null
      ? t('ActivityLogs.paginationRange', {
          from: pagination.from,
          to: pagination.to,
          total: pagination.total,
        })
      : undefined;

  const showTableSkeleton =
    logsPage.isInitialLoading || (logsPage.isLoading && logsPage.logs.length === 0);

  return (
    <div className='space-y-6 pb-10'>
      <div>
        <h2 className={`flex items-center gap-2 ${pageTitle}`}>
          <History className='text-blue-600 dark:text-blue-400' />
          {title}
        </h2>
        <p className={pageSubtitle}>{subtitle}</p>
      </div>

      {logsPage.isInitialLoading ? (
        <SkeletonLayout variant='admin-table' />
      ) : (
        <>
          <ActivityLogsFilters
            search={logsPage.searchInput}
            onSearchChange={logsPage.setSearchInput}
            eventFilter={logsPage.eventFilter}
            onEventFilterChange={logsPage.setEventFilter}
            eventOptions={logsPage.eventFilterOptions}
            subjectFilter={logsPage.subjectFilter}
            onSubjectFilterChange={logsPage.setSubjectFilter}
            subjectOptions={logsPage.subjectFilterOptions}
            resultCount={logsPage.resultCount}
            hasActiveFilters={logsPage.hasActiveFilters}
            onClearFilters={logsPage.clearFilters}
          />

          <div className={`${card} overflow-hidden`}>
            {showTableSkeleton ? (
              <SkeletonLayout variant='admin-table' />
            ) : (
              <ActivityLogsTable
                logs={logsPage.logs}
                systemActorLabel={systemActorLabel}
                onSelect={logsPage.setSelectedLog}
                isEmptyFiltered={logsPage.hasActiveFilters}
              />
            )}

            {pagination && !showTableSkeleton ? (
              <Pagination
                page={logsPage.page}
                lastPage={pagination.last_page}
                total={pagination.total}
                loading={logsPage.isLoading}
                onPageChange={(nextPage) => {
                  logsPage.setPage(nextPage);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                totalLabel={t('ActivityLogs.paginationTotal')}
                rangeLabel={rangeLabel}
                pageLabel={t('ActivityLogs.pageOf', {
                  page: logsPage.page,
                  lastPage: pagination.last_page,
                })}
                showWhenSinglePage
              />
            ) : null}
          </div>
        </>
      )}

      {logsPage.selectedLog ? (
        <ActivityLogDetailModal
          log={logsPage.selectedLog}
          systemActorLabel={systemActorLabel}
          onClose={() => logsPage.setSelectedLog(null)}
        />
      ) : null}
    </div>
  );
}
