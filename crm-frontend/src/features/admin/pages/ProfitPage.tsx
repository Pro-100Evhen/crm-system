import AdminPageHeader from '@/features/admin/components/shared/AdminPageHeader';
import AdminQueryErrorBanner from '@/features/admin/components/shared/AdminQueryErrorBanner';
import ProfitGroupBreakdownSection from '@/features/admin/components/profit/ProfitGroupBreakdown';
import ProfitPeriodFilter from '@/features/admin/components/profit/ProfitPeriodFilter';
import ProfitRevenueChart from '@/features/admin/components/profit/ProfitRevenueChart';
import ProfitSummaryCards from '@/features/admin/components/profit/ProfitSummaryCards';
import { useProfitPage } from '@/features/admin/hooks/useProfitPage';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import { formatLocalDate, parseLocalDateInput } from '@/utils/profitPeriod';

export default function ProfitPage() {
  const page = useProfitPage();

  return (
    <div className='space-y-6'>
      <AdminPageHeader
        title={page.t('Profit.title', 'Бухгалтерія')}
        subtitle={page.t('Profit.subtitle', 'Дохід і витрати за обраний період')}
      />

      {page.isSimulated ? (
        <p className='rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900'>
          {page.t(
            'Profit.simulationNote',
            'Режим симуляції: кожне завершене заняття вважається оплаченим студентами; дохід і ЗП рахуються автоматично.',
          )}
        </p>
      ) : null}

      <ProfitPeriodFilter
        period={page.period}
        onPeriodChange={page.setPeriod}
        customFrom={formatLocalDate(page.customRange.from)}
        customTo={formatLocalDate(page.customRange.to)}
        onCustomFromChange={(value) =>
          page.setCustomRange((current) => ({
            ...current,
            from: parseLocalDateInput(value),
          }))
        }
        onCustomToChange={(value) =>
          page.setCustomRange((current) => ({
            ...current,
            to: parseLocalDateInput(value),
          }))
        }
        onShift={page.shiftAnchor}
        onResetPeriod={page.resetAnchorToToday}
        periodLabel={page.periodLabel}
        labels={page.periodLabels}
        customRangeLabels={page.customRangeLabels}
        currentPeriodLabel={page.t('Profit.currentPeriod', 'Поточний період')}
      />

      {page.errorMessage ? <AdminQueryErrorBanner message={page.errorMessage} /> : null}

      {page.isLoading && !page.data ? (
        <SkeletonLayout variant='admin-dashboard' />
      ) : (
        <>
          <ProfitSummaryCards
            revenueLabel={page.revenueLabel}
            expensesLabel={page.expensesLabel}
            profitLabel={page.profitLabel}
            profitChangeLabel={page.profitChangeLabel}
            profitChangePositive={page.profitChangePositive}
            labels={page.summaryLabels}
          />

          <div className={page.isFetching ? 'opacity-70 transition-opacity' : ''}>
            <ProfitRevenueChart
              data={page.chartPoints}
              yMax={page.chartYMax}
              emptyLabel={page.t('Profit.chartEmpty', 'Немає завершених занять у цьому періоді')}
              revenueLabel={page.t('Profit.revenue', 'Дохід')}
              expensesLabel={page.t('Profit.expenses', 'Витрати')}
            />
          </div>

          <ProfitGroupBreakdownSection
            groups={page.groups}
            selectedGroupId={page.selectedGroupId}
            onGroupChange={page.setSelectedGroupId}
            allGroupsLabel={page.t('Profit.allGroups', 'Усі групи')}
            labels={page.breakdownLabels}
          />
        </>
      )}
    </div>
  );
}
