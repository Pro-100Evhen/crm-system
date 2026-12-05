import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { PROFIT_CHART_COLORS, type ProfitChartPoint } from '@/features/admin/lib/profitChartData';
import { formatUah } from '@/utils/workloadPeriod';
import { card, emptyState, textPrimary } from '@/styles/theme';

interface ProfitRevenueChartProps {
  data: ProfitChartPoint[];
  yMax: number;
  emptyLabel: string;
  revenueLabel: string;
  expensesLabel: string;
}

function ChartTooltip({
  active,
  payload,
  revenueLabel,
  expensesLabel,
}: {
  active?: boolean;
  payload?: Array<{ payload: ProfitChartPoint; dataKey: string; value: number }>;
  revenueLabel: string;
  expensesLabel: string;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const point = payload[0].payload;
  return (
    <div
      className={`rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-2 text-sm shadow-md`}
    >
      <p className={`font-medium ${textPrimary}`}>{point.label}</p>
      <p className='tabular-nums text-amber-700'>
        {revenueLabel}: {formatUah(point.revenue)}
      </p>
      <p className='tabular-nums text-rose-600'>
        {expensesLabel}: {formatUah(point.expenses)}
      </p>
      <p className='tabular-nums text-emerald-700'>{formatUah(point.profit)}</p>
    </div>
  );
}

export default function ProfitRevenueChart({
  data,
  yMax,
  emptyLabel,
  revenueLabel,
  expensesLabel,
}: ProfitRevenueChartProps) {
  if (data.length === 0) {
    return <div className={`${emptyState} h-72 text-sm`}>{emptyLabel}</div>;
  }

  return (
    <div className={`${card} h-80 w-full p-4`}>
      <ResponsiveContainer width='100%' height='100%'>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray='3 3' vertical={false} stroke={PROFIT_CHART_COLORS.grid} />
          <XAxis
            dataKey='label'
            tick={{ fontSize: 11, fill: PROFIT_CHART_COLORS.tick }}
            axisLine={false}
            tickLine={false}
            interval='preserveStartEnd'
          />
          <YAxis
            tick={{ fontSize: 11, fill: PROFIT_CHART_COLORS.tick }}
            axisLine={false}
            tickLine={false}
            width={72}
            domain={[0, yMax]}
            tickFormatter={(value: number) => formatUah(value).replace(/\s?₴/, '')}
          />
          <Tooltip
            content={<ChartTooltip revenueLabel={revenueLabel} expensesLabel={expensesLabel} />}
            cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar
            name={revenueLabel}
            dataKey='revenue'
            fill={PROFIT_CHART_COLORS.revenue}
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
          />
          <Bar
            name={expensesLabel}
            dataKey='expenses'
            fill={PROFIT_CHART_COLORS.expenses}
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
