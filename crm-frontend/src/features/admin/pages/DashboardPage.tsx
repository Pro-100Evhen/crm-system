import Cards from '@/features/admin/components/dashboard/Cards';
import DashboardActivitySnapshot from '@/features/admin/components/dashboard/DashboardActivitySnapshot';
import DashboardChartPanel from '@/features/admin/components/dashboard/DashboardChartPanel';
import DashboardErrorState from '@/features/admin/components/dashboard/DashboardErrorState';
import DashboardFinanceStrip from '@/features/admin/components/dashboard/DashboardFinanceStrip';
import NotificationsPanel from '@/features/admin/components/notifications/NotificationsPanel';
import DashboardPinnedNotes from '@/features/admin/components/dashboard/DashboardPinnedNotes';
import DashboardQuickActions from '@/features/admin/components/dashboard/DashboardQuickActions';
import DashboardRecentLogs from '@/features/admin/components/dashboard/DashboardRecentLogs';
import DashboardTopTeachers from '@/features/admin/components/dashboard/DashboardTopTeachers';
import PeriodSelect from '@/features/admin/components/dashboard/PeriodSelect';
import { useDashboardPage } from '@/features/admin/hooks/useDashboardPage';
import LoadingCrossfade from '@/components/ui/LoadingCrossfade';
import { SkeletonLayout } from '@/components/ui/Skeleton';
import type { LoadingShellState } from '@/hooks/useFirstVisitSkeleton';
import { useAuth } from '@/context/AuthContext';
import { userCanViewAccounting } from '@/lib/roleAccess';

interface DashboardPageProps {
  shell: LoadingShellState;
}

export default function DashboardPage({ shell }: DashboardPageProps) {
  const dashboard = useDashboardPage();
  const { user } = useAuth();
  const canViewAccounting = userCanViewAccounting(user);
  const { showSkeleton, skeletonVisible, mountContent, contentVisible } = shell;

  return (
    <LoadingCrossfade
      showSkeleton={showSkeleton}
      skeletonVisible={skeletonVisible}
      mountContent={mountContent}
      contentVisible={contentVisible}
      skeleton={<SkeletonLayout variant='admin-dashboard' />}
    >
      <div className='w-full space-y-6'>
        {dashboard.stats !== null ? (
          <div className='flex justify-end'>
            <PeriodSelect
              options={dashboard.chartLabels}
              selectedMonths={dashboard.selectedMonths}
              onChange={dashboard.setSelectedMonths}
            />
          </div>
        ) : null}

        <Cards
          displayData={dashboard.displayData}
          activeTab={dashboard.activeTab}
          setActiveTab={dashboard.setActiveTab}
        />

        {dashboard.stats === null ? (
          <DashboardErrorState
            title={dashboard.statErrorTitle}
            hint={dashboard.statErrorHint || undefined}
          />
        ) : (
          <DashboardChartPanel
            activeInfo={dashboard.activeInfo}
            analyticsTitle={dashboard.analyticsTitle}
            filteredChart={dashboard.filteredChart}
            filteredChartLabels={dashboard.filteredChartLabels}
            filteredChartFullLabels={dashboard.filteredChartFullLabels}
            chartScale={dashboard.chartScale}
            getBarVisualScaleY={dashboard.getBarVisualScaleY}
            chartTickFraction={dashboard.chartTickFraction}
            formatChartTickLabel={dashboard.formatChartTickLabel}
            chartTickCount={dashboard.chartTickCount}
          />
        )}

        {dashboard.stats !== null ? (
          <>
            {canViewAccounting && dashboard.financeSummary ? (
              <DashboardFinanceStrip
                finance={dashboard.financeSummary}
                profitTrend={dashboard.financeSummary.profitTrend}
              />
            ) : null}

            <DashboardPinnedNotes />

            <NotificationsPanel surface='dashboard' />

            <div className='grid gap-6 xl:grid-cols-3'>
              <DashboardTopTeachers teachers={dashboard.topTeachers} />
              {dashboard.recentActivity ? (
                <DashboardActivitySnapshot activity={dashboard.recentActivity} />
              ) : null}
              <div className={dashboard.recentActivity ? 'xl:col-span-1' : 'xl:col-span-2'}>
                <DashboardRecentLogs />
              </div>
            </div>

            <DashboardQuickActions />
          </>
        ) : null}
      </div>
    </LoadingCrossfade>
  );
}
