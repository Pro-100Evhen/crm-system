import type { ReactNode } from 'react';

import AdminPageHeader from '@/features/admin/components/shared/AdminPageHeader';
import AdminQueryErrorBanner from '@/features/admin/components/shared/AdminQueryErrorBanner';
import AttendanceAlertsSection from '@/features/admin/components/attendance/AttendanceAlertsSection';
import AttendanceGroupBreakdownSection from '@/features/admin/components/attendance/AttendanceGroupBreakdownSection';
import AttendanceJournalsSection from '@/features/admin/components/attendance/AttendanceJournalsSection';
import AttendanceRateChart from '@/features/admin/components/attendance/AttendanceRateChart';
import AttendanceScopeFilters from '@/features/admin/components/attendance/AttendanceScopeFilters';
import AttendanceSummaryCards from '@/features/admin/components/attendance/AttendanceSummaryCards';
import ProfitPeriodFilter from '@/features/admin/components/profit/ProfitPeriodFilter';
import { useAttendancePage } from '@/features/admin/hooks/useAttendancePage';
import AttendanceJournalModal from '@/features/schedule/components/AttendanceJournalModal';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { formatLocalDate, parseLocalDateInput } from '@/utils/profitPeriod';

function buildAttendanceContentSections(page: ReturnType<typeof useAttendancePage>) {
  const sections: { key: string; node: ReactNode }[] = [
    { key: 'summary', node: <AttendanceSummaryCards summary={page.analytics.summary} /> },
    { key: 'chart', node: <AttendanceRateChart chart={page.analytics.chart} /> },
    { key: 'alerts', node: <AttendanceAlertsSection alerts={page.analytics.alerts} /> },
    {
      key: 'breakdown',
      node: (
        <AttendanceGroupBreakdownSection
          breakdown={{
            groups: page.analytics.breakdown.groups,
            labels: page.analytics.breakdown.labels,
            activeGroupId: page.scope.values.groupId,
            onGroupClick: (groupId) =>
              page.scope.applyGroupFilter(page.scope.values.groupId === groupId ? '' : groupId),
          }}
        />
      ),
    },
    {
      key: 'journals',
      node: (
        <AttendanceJournalsSection
          journals={{
            filters: page.journals.filters,
            labels: page.journals.labels,
            onViewLesson: page.journals.setLesson,
          }}
        />
      ),
    },
  ];

  return sections;
}

export default function AttendancePage() {
  const page = useAttendancePage();
  const contentSections = buildAttendanceContentSections(page);

  return (
    <div className='space-y-6'>
      <AdminPageHeader
        title={page.t('Attendance.title', 'Відвідуваність')}
        subtitle={page.t(
          'Attendance.subtitle',
          'Аналітика відвідуваності, алерти та журнали за обраний період',
        )}
      />

      <ProfitPeriodFilter
        period={page.period.value}
        onPeriodChange={page.period.setPeriod}
        customFrom={formatLocalDate(page.period.customRange.from)}
        customTo={formatLocalDate(page.period.customRange.to)}
        onCustomFromChange={(value) =>
          page.period.setCustomRange((current) => ({
            ...current,
            from: parseLocalDateInput(value),
          }))
        }
        onCustomToChange={(value) =>
          page.period.setCustomRange((current) => ({
            ...current,
            to: parseLocalDateInput(value),
          }))
        }
        onShift={page.period.shiftAnchor}
        onResetPeriod={page.period.resetAnchorToToday}
        periodLabel={page.period.periodLabel}
        labels={page.period.periodLabels}
        customRangeLabels={page.period.customRangeLabels}
        currentPeriodLabel={page.t('Attendance.currentPeriod', 'Поточний період')}
      />

      <AttendanceScopeFilters scope={page.scope} />

      {page.analytics.errorMessage ? (
        <AdminQueryErrorBanner message={page.analytics.errorMessage} />
      ) : null}

      {page.analytics.isLoading && !page.analytics.data ? (
        <SkeletonLayout variant='admin-dashboard' />
      ) : (
        <div
          className={
            page.analytics.isFetching ? 'space-y-6 opacity-70 transition-opacity' : 'space-y-6'
          }
        >
          {contentSections.map((section) => (
            <div key={section.key}>{section.node}</div>
          ))}
        </div>
      )}

      <AttendanceJournalModal
        open={page.journals.lesson != null}
        lesson={page.journals.lesson}
        viewOnly
        adminView
        onClose={() => page.journals.setLesson(null)}
        onSave={async () => {}}
      />
    </div>
  );
}
