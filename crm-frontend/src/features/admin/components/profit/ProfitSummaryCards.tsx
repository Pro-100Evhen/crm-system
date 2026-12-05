import { TrendingDown, TrendingUp } from 'lucide-react';

import ProfitStatCard from '@/features/admin/components/profit/ProfitStatCard';
import type { ProfitSummaryLabels } from '@/features/admin/lib/profitPageLabels';

interface ProfitSummaryCardsProps {
  revenueLabel: string;
  expensesLabel: string;
  profitLabel: string;
  profitChangeLabel: string;
  profitChangePositive: boolean;
  labels: ProfitSummaryLabels;
}

export default function ProfitSummaryCards({
  revenueLabel,
  expensesLabel,
  profitLabel,
  profitChangeLabel,
  profitChangePositive,
  labels,
}: ProfitSummaryCardsProps) {
  const changeValueClass = profitChangePositive ? 'text-emerald-600' : 'text-rose-600';
  const changeIcon = profitChangePositive ? <TrendingUp size={24} /> : <TrendingDown size={24} />;

  return (
    <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-4'>
      <ProfitStatCard label={labels.revenue} value={revenueLabel} />
      <ProfitStatCard label={labels.expenses} value={expensesLabel} valueClass='text-rose-600' />
      <ProfitStatCard label={labels.profit} value={profitLabel} valueClass='text-emerald-700' />
      <ProfitStatCard
        label={labels.profitChange}
        value={profitChangeLabel}
        valueClass={changeValueClass}
        icon={changeIcon}
      />
    </div>
  );
}
