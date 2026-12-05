import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ADMIN_DASHBOARD_DEFAULT_TAB } from '@/features/admin/config/adminConstants';
import {
  buildDashboardChartLabels,
  pickFilteredLabels,
  syncSelectedMonthsWithLabels,
} from '@/features/admin/lib/dashboardChartLabels';
import {
  chartTickFraction,
  computeDashboardChartScale,
  DASHBOARD_CHART_TICK_COUNT,
  formatChartTickLabel,
  getBarVisualScaleY,
} from '@/features/admin/lib/dashboardChartScale';
import { buildDashboardDisplayData } from '@/features/admin/lib/dashboardDisplayData';
import {
  aggregatePeriodStats,
  getFilteredChartIndices,
} from '@/features/admin/lib/dashboardPeriodStats';
import { useAdminStats } from '@/hooks/queries/useAdminStats';
import { createLogger } from '@/lib/logger';
import type { ChartDataPoint } from '@/types/dashboard';

const dashboardLog = createLogger('Dashboard');

export function useDashboardPage() {
  const { t } = useTranslation();
  const { data } = useAdminStats();
  const stats = data?.dashboard ?? null;
  const topTeachers = data?.topTeachers ?? [];
  const recentActivity = data?.recentActivity ?? null;
  const financeSummary = data?.financeSummary ?? null;

  const [activeTab, setActiveTab] = useState(ADMIN_DASHBOARD_DEFAULT_TAB);
  const { chartLabels, chartFullLabels } = useMemo(() => buildDashboardChartLabels(stats), [stats]);
  const [selectedMonths, setSelectedMonths] = useState<string[]>(chartLabels);

  useEffect(() => {
    setSelectedMonths((previous) => syncSelectedMonthsWithLabels(previous, chartLabels));
  }, [chartLabels]);

  const periodStats = useMemo(() => {
    if (!stats?.chartData?.length) {
      return null;
    }
    return aggregatePeriodStats(stats.chartData, chartLabels, selectedMonths);
  }, [stats?.chartData, chartLabels, selectedMonths]);

  const isFullPeriodSelected = selectedMonths.length === chartLabels.length;

  useEffect(() => {
    dashboardLog.info('tab changed', { tab: activeTab });
  }, [activeTab]);

  useEffect(() => {
    dashboardLog.info('period changed', {
      selectedMonths: selectedMonths.length,
      fullPeriod: isFullPeriodSelected,
    });
  }, [selectedMonths, isFullPeriodSelected]);

  const displayData = useMemo(
    () =>
      buildDashboardDisplayData({
        stats,
        t,
        chartLabels,
        selectedMonths,
        periodStats,
        isFullPeriodSelected,
      }),
    [stats, t, chartLabels, selectedMonths, periodStats, isFullPeriodSelected],
  );

  const activeInfo = useMemo<ChartDataPoint>(() => {
    return displayData.find((item) => item.id === activeTab) ?? displayData[0];
  }, [displayData, activeTab]);

  const filteredChartIndices = useMemo(
    () => getFilteredChartIndices(chartLabels, selectedMonths),
    [chartLabels, selectedMonths],
  );

  const filteredChartLabels = useMemo(
    () => pickFilteredLabels(filteredChartIndices, chartLabels),
    [filteredChartIndices, chartLabels],
  );

  const filteredChartFullLabels = useMemo(
    () => pickFilteredLabels(filteredChartIndices, chartFullLabels),
    [filteredChartIndices, chartFullLabels],
  );

  const chartScale = useMemo(
    () => computeDashboardChartScale(activeInfo.chart, activeInfo.id),
    [activeInfo.chart, activeInfo.id],
  );

  const statErrorText = t('Admin.statError');
  const statErrorDotIndex = statErrorText.indexOf('. ');
  const statErrorTitle =
    statErrorDotIndex >= 0 ? statErrorText.slice(0, statErrorDotIndex + 1) : statErrorText;
  const statErrorHint = statErrorDotIndex >= 0 ? statErrorText.slice(statErrorDotIndex + 2) : '';

  const analyticsTitle = t('Admin.analytics');

  return {
    stats,
    topTeachers,
    recentActivity,
    financeSummary,
    chartLabels,
    selectedMonths,
    setSelectedMonths,
    displayData,
    activeTab,
    setActiveTab,
    activeInfo,
    filteredChart: activeInfo.chart,
    filteredChartLabels,
    filteredChartFullLabels,
    chartScale,
    getBarVisualScaleY,
    chartTickFraction,
    formatChartTickLabel,
    chartTickCount: DASHBOARD_CHART_TICK_COUNT,
    statErrorTitle,
    statErrorHint,
    analyticsTitle,
  };
}

export type UseDashboardPageReturn = ReturnType<typeof useDashboardPage>;
