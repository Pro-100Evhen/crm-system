import { endOfMonth, endOfWeek, startOfMonth, startOfWeek } from 'date-fns';

export type WorkloadPeriod = 'week' | 'month';

export function workloadPeriodBounds(
  period: WorkloadPeriod,
  anchor: Date,
): { from: string; to: string } {
  if (period === 'month') {
    const from = startOfMonth(anchor);
    const to = endOfMonth(anchor);
    return { from: from.toISOString(), to: to.toISOString() };
  }

  const from = startOfWeek(anchor, { weekStartsOn: 1 });
  const to = endOfWeek(anchor, { weekStartsOn: 1 });
  return { from: from.toISOString(), to: to.toISOString() };
}

export function formatUah(amount: number): string {
  return new Intl.NumberFormat('uk-UA', {
    style: 'currency',
    currency: 'UAH',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}
