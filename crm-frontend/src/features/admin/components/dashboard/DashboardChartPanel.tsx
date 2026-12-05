import { Link } from 'react-router-dom';
import { TrendingUp } from 'lucide-react';

import { formatMetricValue } from '@/features/admin/lib/dashboardDisplayData';
import type { UseDashboardPageReturn } from '@/features/admin/hooks/useDashboardPage';
import {
  motionBarGrow,
  motionBarLabel,
  motionCard,
  motionFade,
  motionToggle,
  barGrowStyle,
  barLabelStyle,
} from '@/styles/motion';

type DashboardChartPanelProps = Pick<
  UseDashboardPageReturn,
  | 'activeInfo'
  | 'analyticsTitle'
  | 'filteredChart'
  | 'filteredChartLabels'
  | 'filteredChartFullLabels'
  | 'chartScale'
  | 'getBarVisualScaleY'
  | 'chartTickFraction'
  | 'formatChartTickLabel'
  | 'chartTickCount'
>;

export default function DashboardChartPanel({
  activeInfo,
  analyticsTitle,
  filteredChart,
  filteredChartLabels,
  filteredChartFullLabels,
  chartScale,
  getBarVisualScaleY: getScaleY,
  chartTickFraction,
  formatChartTickLabel,
  chartTickCount,
}: DashboardChartPanelProps) {
  const { roundMaxValue, isAttendanceChart } = chartScale;

  return (
    <div className='relative overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-8 shadow-sm dark:shadow-[0_4px_24px_rgba(0,0,0,0.35)]'>
      <div className='pointer-events-none absolute -right-40 -top-40 h-80 w-80 rounded-full bg-blue-600/5 blur-[120px]' />

      <div className='relative z-10 mb-12 flex items-center justify-between'>
        <div className='flex items-center gap-3'>
          <div className='h-8 w-1.5 rounded-full bg-blue-600 shadow-[0_0_15px_rgba(37,99,235,0.5)]' />
          <h3 className='text-lg font-bold uppercase italic tracking-wider text-[var(--color-text-primary)]'>
            {analyticsTitle}
          </h3>
          <TrendingUp size={20} className='animate-pulse text-emerald-500' />
        </div>
        <div className='flex items-center gap-3'>
          {activeInfo.link ? (
            <Link
              to={activeInfo.link}
              className={`${motionCard} cursor-pointer rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-5 py-2.5 text-[10px] font-bold uppercase tracking-widest text-[var(--color-text-muted)] hover:border-blue-300 dark:hover:border-blue-500/50 hover:bg-blue-50 dark:hover:bg-blue-500/15 hover:text-blue-700 dark:hover:text-blue-300 hover:shadow-lg`}
            >
              {activeInfo.label}
            </Link>
          ) : (
            <div className='rounded-full border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-5 py-2.5 text-[10px] font-bold uppercase tracking-widest text-[var(--color-text-muted)]'>
              {activeInfo.label}
            </div>
          )}
        </div>
      </div>

      <div className='relative z-10 ml-5 flex h-64 items-end justify-between gap-4 overflow-visible px-2'>
        {Array.from({ length: chartTickCount }).map((_, tickIndex) => {
          const fraction = chartTickFraction(tickIndex, roundMaxValue);
          const tickVal = (roundMaxValue / 4) * tickIndex;

          return (
            <div key={tickIndex} className='contents'>
              <div
                className='absolute -z-1 w-full border-t border-dashed border-[var(--color-border)]'
                style={{ bottom: `calc(40px + ${fraction} * (100% - 40px))` }}
              />
              <span
                className='absolute left-2 -translate-x-[calc(100%+8px)] rounded-md border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--color-text-muted)]'
                style={{ bottom: `calc(40px + ${fraction} * (100% - 40px) - 8px)` }}
              >
                {formatChartTickLabel(tickVal, isAttendanceChart)}
              </span>
            </div>
          );
        })}

        <div className='absolute bottom-[40px] -z-1 h-full w-px bg-gradient-to-b from-slate-300/45 via-slate-400/30 to-transparent' />

        {filteredChart.map((val, index) => {
          const isZero = val === 0;
          const formattedValue = formatMetricValue(activeInfo.id, val);
          const barHeightPct = (val / roundMaxValue) * 100;
          const barVisualScaleY = getScaleY(val, roundMaxValue, isAttendanceChart);
          const visualBarHeightPct = barHeightPct * barVisualScaleY;
          const useElevatedValueLabel = barVisualScaleY > 1 || (val >= 1 && val <= 5);
          const valueLabelClassName = `absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold tabular-nums text-[var(--color-text-muted)] pointer-events-none group-hover:opacity-0 ${motionFade} ${motionBarLabel} z-10`;

          return (
            <div
              key={`${activeInfo.id}-${index}-${val}`}
              className='group flex h-full flex-1 cursor-default flex-col items-center'
            >
              <div
                className={`relative flex h-[calc(100%-40px)] w-full flex-col items-center justify-end ${useElevatedValueLabel ? 'overflow-visible' : 'min-h-0'}`}
              >
                {useElevatedValueLabel ? (
                  <span
                    className={valueLabelClassName}
                    style={{
                      ...barLabelStyle(index),
                      bottom: `calc(${Math.min(Math.max(visualBarHeightPct, 8), 100)}% + 6px)`,
                    }}
                  >
                    {formattedValue}
                  </span>
                ) : null}
                <div
                  className='relative flex w-full max-w-[52px] flex-col justify-end'
                  style={{
                    height: `${barHeightPct}%`,
                    minHeight: val > 0 ? 4 : 0,
                  }}
                >
                  {!useElevatedValueLabel ? (
                    <span
                      className={`${valueLabelClassName} bottom-full mb-1`}
                      style={barLabelStyle(index)}
                    >
                      {formattedValue}
                    </span>
                  ) : null}

                  <div
                    className={`pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-2 py-1 text-[15px] leading-tight opacity-0 shadow-[0_8px_30px_rgba(0,0,0,0.45)] ${motionFade} group-hover:opacity-100`}
                  >
                    <span className='text-[var(--color-text-muted)]'>
                      {filteredChartFullLabels[index]}:
                    </span>
                    <span className='ml-1 font-medium tabular-nums text-[var(--color-text-primary)]'>
                      {formattedValue}
                    </span>
                  </div>

                  <div
                    className={`box-border h-full w-full rounded-t-2xl bg-gradient-to-t will-change-transform ${activeInfo.color} shadow-[0_0_30px_rgba(37,99,235,0.08)] ring-1 ring-white/10 ${motionBarGrow} group-hover:brightness-125 group-hover:shadow-[0_0_40px_rgba(37,99,235,0.25)] ${isZero ? 'min-h-1' : ''}`}
                    style={barGrowStyle(index, barVisualScaleY, isZero ? 0.2 : 1)}
                  />
                </div>
              </div>

              <div className='flex h-10 w-full shrink-0 items-center justify-center'>
                <span
                  className={`text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--color-text-muted)] ${motionToggle} group-hover:text-[var(--color-text-secondary)]`}
                >
                  {filteredChartLabels[index] || ''}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
