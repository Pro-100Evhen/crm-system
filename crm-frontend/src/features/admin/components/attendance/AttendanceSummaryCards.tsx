import { TrendingDown, TrendingUp } from 'lucide-react';

import ProfitStatCard from '@/features/admin/components/profit/ProfitStatCard';
import type { AttendanceSummaryLabels } from '@/features/admin/lib/attendancePageLabels';

export interface AttendanceSummaryCardsModel {
  rateLabel: string;
  attendedLabel: string;
  incompleteLabel: string;
  changeLabel: string;
  changePositive: boolean;
  labels: AttendanceSummaryLabels;
}

interface AttendanceSummaryCardsProps {
  summary: AttendanceSummaryCardsModel;
}

export default function AttendanceSummaryCards({ summary }: AttendanceSummaryCardsProps) {
  const changeValueClass = summary.changePositive ? 'text-emerald-600' : 'text-rose-600';
  const changeIcon = summary.changePositive ? <TrendingUp size={24} /> : <TrendingDown size={24} />;

  return (
    <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
      <ProfitStatCard
        label={summary.labels.rate}
        value={summary.rateLabel}
        valueClass='text-blue-600'
      />
      <ProfitStatCard label={summary.labels.attended} value={summary.attendedLabel} />
      <ProfitStatCard
        label={summary.labels.incomplete}
        value={summary.incompleteLabel}
        valueClass='text-amber-600'
      />
      <ProfitStatCard
        label={summary.labels.change}
        value={summary.changeLabel}
        valueClass={changeValueClass}
        icon={changeIcon}
      />
    </div>
  );
}
