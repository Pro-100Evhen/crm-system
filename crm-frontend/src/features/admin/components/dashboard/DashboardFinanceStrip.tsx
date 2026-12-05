import { ArrowDownRight, ArrowUpRight, Receipt, TrendingUp, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DashboardFinanceSummary } from '@/types/admin';
import { card } from '@/styles/theme';

interface DashboardFinanceStripProps {
  finance: DashboardFinanceSummary;
  profitTrend?: number;
}

function formatMoney(value: number): string {
  return `${value.toLocaleString('uk-UA')} ₴`;
}

export default function DashboardFinanceStrip({
  finance,
  profitTrend = 0,
}: DashboardFinanceStripProps) {
  const { t } = useTranslation();
  const trendUp = profitTrend >= 0;

  const items = [
    {
      label: t('Admin.dashboard.financeRevenue'),
      value: formatMoney(finance.revenue),
      icon: <TrendingUp size={18} />,
      accent: 'text-emerald-600 dark:text-emerald-300',
      bg: 'bg-emerald-500/10',
    },
    {
      label: t('Admin.dashboard.financeExpenses'),
      value: formatMoney(finance.expenses),
      icon: <Receipt size={18} />,
      accent: 'text-rose-600 dark:text-rose-300',
      bg: 'bg-rose-500/10',
    },
    {
      label: t('Admin.dashboard.financeProfit'),
      value: formatMoney(finance.profit),
      icon: <Wallet size={18} />,
      accent: 'text-blue-600 dark:text-blue-300',
      bg: 'bg-blue-500/10',
    },
  ];

  return (
    <section className='space-y-3'>
      <div className='flex flex-wrap items-end justify-between gap-3'>
        <div>
          <h3 className='text-sm font-semibold text-[var(--color-text-primary)]'>
            {t('Admin.dashboard.financeTitle')}
          </h3>
          <p className='text-xs text-[var(--color-text-muted)]'>
            {finance.mode === 'simulated'
              ? t('Admin.dashboard.financeSimulatedHint')
              : t('Admin.dashboard.financePaymentsHint')}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
            trendUp
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/10 text-rose-600 dark:text-rose-300'
          }`}
        >
          {trendUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {profitTrend >= 0 ? '+' : ''}
          {profitTrend}% {t('Admin.dashboard.financeTrend')}
        </span>
      </div>

      <div className='grid gap-4 sm:grid-cols-3'>
        {items.map((item) => (
          <div key={item.label} className={`${card} p-4`}>
            <div className='mb-3 flex items-center justify-between gap-2'>
              <div className={`rounded-lg p-2 ${item.bg} ${item.accent}`}>{item.icon}</div>
            </div>
            <p className='text-[10px] font-bold uppercase tracking-widest text-[var(--color-text-muted)]'>
              {item.label}
            </p>
            <p className='mt-1 text-xl font-bold text-[var(--color-text-primary)]'>{item.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
