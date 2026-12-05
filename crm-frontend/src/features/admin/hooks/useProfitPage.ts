import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { computeChartYMax, mapProfitSeriesToChart } from '@/features/admin/lib/profitChartData';
import {
  buildProfitBreakdownLabels,
  buildProfitCustomRangeLabels,
  buildProfitPeriodLabels,
  buildProfitSummaryLabels,
} from '@/features/admin/lib/profitPageLabels';
import { getApiErrorMessage } from '@/errors';
import { useProfitAnalytics } from '@/hooks/queries/useProfitAnalytics';
import { createLogger } from '@/lib/logger';
import type { ProfitPeriod } from '@/types/profitAnalytics';
import {
  buildProfitQueryParams,
  defaultCustomRange,
  formatChangePercent,
  formatProfitPeriodLabel,
  profitAnchorForPeriod,
  shiftProfitAnchor,
} from '@/utils/profitPeriod';
import { formatUah } from '@/utils/workloadPeriod';

const profitLog = createLogger('Profit');

export function useProfitPage() {
  const { t } = useTranslation();
  const [period, setPeriod] = useState<ProfitPeriod>('month');
  const [anchor, setAnchor] = useState(() => profitAnchorForPeriod('month', new Date()));
  const [customRange, setCustomRange] = useState(() => defaultCustomRange(new Date()));
  const [selectedGroupId, setSelectedGroupId] = useState<number | ''>('');

  const queryParams = useMemo(
    () => buildProfitQueryParams(period, anchor, period === 'custom' ? customRange : undefined),
    [period, anchor, customRange],
  );

  const { data, isLoading, isFetching, isError, error } = useProfitAnalytics(queryParams);

  useEffect(() => {
    if (isError && error) {
      profitLog.error('failed to load profit analytics', { error });
    }
  }, [isError, error]);

  const periodLabel = useMemo(() => {
    if (!data) {
      return '';
    }
    return formatProfitPeriodLabel(data.period, data.from, data.to);
  }, [data]);

  const chartPoints = useMemo(() => mapProfitSeriesToChart(data?.series ?? []), [data?.series]);
  const chartYMax = useMemo(() => {
    const values = chartPoints.flatMap((point) => [point.revenue, point.expenses]);
    return computeChartYMax(values);
  }, [chartPoints]);

  const summary = data?.summary;
  const revenueLabel = summary ? formatUah(summary.revenue) : '—';
  const expensesLabel = summary ? formatUah(summary.expenses) : '—';
  const profitLabel = summary ? formatUah(summary.profit) : '—';
  const profitChangeLabel = summary ? formatChangePercent(summary.profit_change_percent) : '—';
  const profitChangePositive = (summary?.profit_change_percent ?? 0) >= 0;

  const shiftAnchor = (direction: -1 | 1) => {
    setSelectedGroupId('');
    setAnchor((current) => shiftProfitAnchor(period, current, direction));
  };

  const handlePeriodChange = (nextPeriod: ProfitPeriod) => {
    setSelectedGroupId('');
    setPeriod(nextPeriod);
  };

  const resetAnchorToToday = () => {
    const today = new Date();
    setSelectedGroupId('');
    setAnchor(profitAnchorForPeriod(period, today));
    if (period === 'custom') {
      setCustomRange(defaultCustomRange(today));
    }
  };

  const groups = data?.breakdown.groups ?? [];
  const periodLabels = useMemo(() => buildProfitPeriodLabels(t), [t]);
  const customRangeLabels = useMemo(() => buildProfitCustomRangeLabels(t), [t]);
  const breakdownLabels = useMemo(() => buildProfitBreakdownLabels(t), [t]);
  const summaryLabels = useMemo(() => buildProfitSummaryLabels(t), [t]);

  return {
    t,
    period,
    setPeriod: handlePeriodChange,
    anchor,
    customRange,
    setCustomRange,
    shiftAnchor,
    resetAnchorToToday,
    periodLabel,
    data,
    isSimulated: data?.mode === 'simulated',
    periodLabels,
    customRangeLabels,
    breakdownLabels,
    summaryLabels,
    isLoading,
    isFetching,
    isError,
    errorMessage: isError
      ? getApiErrorMessage(error, t('Profit.loadError', 'Не вдалося завантажити дані'))
      : null,
    revenueLabel,
    expensesLabel,
    profitLabel,
    profitChangeLabel,
    profitChangePositive,
    chartPoints,
    chartYMax,
    groups,
    selectedGroupId,
    setSelectedGroupId,
  };
}

export type UseProfitPageReturn = ReturnType<typeof useProfitPage>;
