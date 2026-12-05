import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import {
  ATTENDANCE_CHART_COLORS,
  type AttendanceChartPoint,
} from '@/features/admin/lib/attendanceChartData';
import { card, emptyState, textPrimary } from '@/styles/theme';

interface AttendanceRateChartProps {
  chart: {
    points: AttendanceChartPoint[];
    emptyLabel: string;
    rateLabel: string;
  };
}

function ChartTooltip({
  active,
  payload,
  rateLabel,
}: {
  active?: boolean;
  payload?: Array<{ payload: AttendanceChartPoint }>;
  rateLabel: string;
}) {
  if (!active || !payload?.length) {
    return null;
  }

  const point = payload[0].payload;
  return (
    <div className='rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-2 text-sm shadow-md'>
      <p className={`font-medium ${textPrimary}`}>{point.label}</p>
      <p className='tabular-nums text-blue-600'>
        {rateLabel}: {point.rate}%
      </p>
      <p className='tabular-nums text-[var(--color-text-secondary)]'>
        {point.attended} / {point.total}
      </p>
    </div>
  );
}

export default function AttendanceRateChart({ chart }: AttendanceRateChartProps) {
  if (chart.points.length === 0) {
    return <div className={`${emptyState} h-72 text-sm`}>{chart.emptyLabel}</div>;
  }

  return (
    <div className={`${card} h-80 w-full p-4`}>
      <ResponsiveContainer width='100%' height='100%'>
        <LineChart data={chart.points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid
            strokeDasharray='3 3'
            vertical={false}
            stroke={ATTENDANCE_CHART_COLORS.grid}
          />
          <XAxis
            dataKey='label'
            tick={{ fontSize: 11, fill: ATTENDANCE_CHART_COLORS.tick }}
            axisLine={false}
            tickLine={false}
            interval='preserveStartEnd'
          />
          <YAxis
            tick={{ fontSize: 11, fill: ATTENDANCE_CHART_COLORS.tick }}
            axisLine={false}
            tickLine={false}
            width={40}
            domain={[0, 100]}
            tickFormatter={(value: number) => `${value}%`}
          />
          <Tooltip content={<ChartTooltip rateLabel={chart.rateLabel} />} />
          <Line
            type='monotone'
            dataKey='rate'
            name={chart.rateLabel}
            stroke={ATTENDANCE_CHART_COLORS.rate}
            strokeWidth={2}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
