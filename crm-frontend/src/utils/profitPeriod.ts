import {
  addMonths,
  addQuarters,
  addYears,
  endOfMonth,
  format,
  startOfMonth,
  startOfQuarter,
  startOfYear,
} from 'date-fns';
import { uk } from 'date-fns/locale';

import type { ProfitAnalyticsQueryParams, ProfitPeriod } from '@/types/profitAnalytics';

export const PROFIT_PERIODS: ProfitPeriod[] = ['month', 'quarter', 'year', 'custom'];

/** Локальна дата YYYY-MM-DD без зсуву через UTC (toISOString ламає місяць). */
export function formatLocalDate(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function parseLocalDateInput(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function buildProfitQueryParams(
  period: ProfitPeriod,
  anchor: Date,
  customRange?: { from: Date; to: Date },
): ProfitAnalyticsQueryParams {
  if (period === 'custom' && customRange) {
    return {
      period: 'custom',
      from: formatLocalDate(customRange.from),
      to: formatLocalDate(customRange.to),
    };
  }

  return {
    period,
    anchor: formatLocalDate(anchor),
  };
}

export function shiftProfitAnchor(period: ProfitPeriod, anchor: Date, direction: -1 | 1): Date {
  const periodStart = profitAnchorForPeriod(period, anchor);
  if (period === 'year') {
    return addYears(periodStart, direction);
  }
  if (period === 'quarter') {
    return addQuarters(periodStart, direction);
  }
  if (period === 'month') {
    return addMonths(periodStart, direction);
  }
  return anchor;
}

export function formatProfitPeriodLabel(
  period: ProfitPeriod,
  fromIso: string,
  toIso: string,
): string {
  const from = new Date(fromIso);
  const to = new Date(toIso);

  if (period === 'month') {
    return format(from, 'LLLL yyyy', { locale: uk });
  }

  if (period === 'year') {
    return format(from, 'yyyy', { locale: uk });
  }

  if (period === 'quarter') {
    const quarter = Math.floor(from.getMonth() / 3) + 1;
    return `Q${quarter} ${format(from, 'yyyy', { locale: uk })}`;
  }

  return `${format(from, 'd MMM', { locale: uk })} – ${format(to, 'd MMM yyyy', { locale: uk })}`;
}

export function profitAnchorForPeriod(period: ProfitPeriod, anchor: Date): Date {
  if (period === 'quarter') {
    return startOfQuarter(anchor);
  }
  if (period === 'year') {
    return startOfYear(anchor);
  }
  if (period === 'month') {
    return startOfMonth(anchor);
  }
  return anchor;
}

export function defaultCustomRange(anchor: Date): { from: Date; to: Date } {
  return {
    from: startOfMonth(anchor),
    to: endOfMonth(anchor),
  };
}

export function formatChangePercent(value: number | null): string {
  if (value == null) {
    return '—';
  }
  const sign = value > 0 ? '+' : '';
  return `${sign}${value}%`;
}
