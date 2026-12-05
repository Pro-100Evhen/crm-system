import { DEFAULT_DASHBOARD_CHART_LABELS } from '@/features/admin/config/adminConstants';

function formatFullMonthLabel(item: Record<string, unknown>, fallback: string): string {
  const monthKey = item.month;
  if (typeof monthKey === 'string' && /^\d{4}-\d{2}$/.test(monthKey)) {
    const [year, month] = monthKey.split('-').map(Number);
    const formatted = new Intl.DateTimeFormat('uk-UA', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(year, month - 1, 1));
    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }
  return fallback;
}

export function buildDashboardChartLabels(
  stats: {
    chartData?: Array<Record<string, unknown>>;
  } | null,
): { chartLabels: string[]; chartFullLabels: string[] } {
  if (stats?.chartData && Array.isArray(stats.chartData) && stats.chartData.length > 0) {
    const short = stats.chartData.map((point) =>
      String(point.name ?? point.month ?? point.label ?? ''),
    );
    const full = stats.chartData.map((point, index) =>
      formatFullMonthLabel(point, short[index] || DEFAULT_DASHBOARD_CHART_LABELS[index] || ''),
    );
    return { chartLabels: short, chartFullLabels: full };
  }

  return {
    chartLabels: [...DEFAULT_DASHBOARD_CHART_LABELS],
    chartFullLabels: [...DEFAULT_DASHBOARD_CHART_LABELS],
  };
}

export function syncSelectedMonthsWithLabels(previous: string[], chartLabels: string[]): string[] {
  const stillValid = previous.filter((month) => chartLabels.includes(month));
  if (stillValid.length > 0) {
    return stillValid;
  }
  return chartLabels;
}

export function pickFilteredLabels(indices: number[], labels: string[]): string[] {
  return indices.map((index) => labels[index] ?? '');
}
