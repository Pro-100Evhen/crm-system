import type { ReactNode } from 'react';
import {
  Users,
  DollarSign,
  Calendar,
  GraduationCap,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { useAdminStats } from '@/hooks/queries/useAdminStats';
import type { AdminMainStat } from '@/features/admin/lib/mapAdminDashboardData';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { motionCardIcon, motionCardValue } from '@/styles/motion';
import { cardInteractive } from '@/styles/theme';

const iconMap: Record<string, ReactNode> = {
  users: <Users className='w-5 h-5' />,
  'currency-dollar': <DollarSign className='w-5 h-5' />,
  calendar: <Calendar className='w-5 h-5' />,
  'academic-cap': <GraduationCap className='w-5 h-5' />,
};

function StatCard({ stat }: { stat: AdminMainStat }) {
  return (
    <div
      className={`group ${cardInteractive} flex-1 min-w-full basis-0 self-stretch p-4 sm:max-[1049px]:min-w-[calc(50%-0.5rem)] min-[1050px]:min-w-0`}
    >
      <div className='mb-4 flex items-start justify-between gap-2'>
        <div
          className={`${motionCardIcon} rounded-lg bg-blue-500/10 p-2.5 text-blue-600 dark:bg-blue-400/15 dark:text-blue-400`}
        >
          {iconMap[stat.icon] || <Users className='w-5 h-5' />}
        </div>
        <div
          className={`flex items-center rounded-full px-2 py-1 text-xs font-semibold ${
            stat.trendUp
              ? 'bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300'
              : 'bg-rose-500/10 text-rose-600 dark:bg-rose-400/15 dark:text-rose-300'
          }`}
        >
          {stat.trendUp ? (
            <ArrowUpRight size={12} className='mr-0.5' />
          ) : (
            <ArrowDownRight size={12} className='mr-0.5' />
          )}
          {stat.trend}
        </div>
      </div>
      <div>
        <p className='mb-1 text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]'>
          {stat.label}
        </p>
        <h4 className={`${motionCardValue} text-xl font-bold text-[var(--color-text-primary)]`}>
          {stat.value}
        </h4>
      </div>
    </div>
  );
}

export default function AdminStats() {
  const { data, isLoading, isError } = useAdminStats();
  const stats = data?.mainStats ?? [];

  if (isLoading) {
    return (
      <div className='mb-8 flex w-full flex-wrap gap-4 min-[1050px]:flex-nowrap'>
        {[1, 2, 3, 4].map((i) => (
          <SkeletonCard
            key={i}
            className='h-32 min-w-full flex-1 basis-0 sm:max-[1049px]:min-w-[calc(50%-0.5rem)] min-[1050px]:min-w-0'
          />
        ))}
      </div>
    );
  }

  if (isError || stats.length === 0) return null;

  return (
    <div className='mb-8 flex w-full flex-wrap items-stretch gap-4 min-[1050px]:flex-nowrap'>
      {stats.map((stat, idx) => (
        <StatCard key={`${stat.label}-${idx}`} stat={stat} />
      ))}
    </div>
  );
}
