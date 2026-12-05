import { Link } from 'react-router-dom';
import { ChevronRight, UserCheck, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { DashboardRecentActivity } from '@/types/admin';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import { card } from '@/styles/theme';

interface DashboardActivitySnapshotProps {
  activity: DashboardRecentActivity;
}

export default function DashboardActivitySnapshot({ activity }: DashboardActivitySnapshotProps) {
  const { t } = useTranslation();

  const items = [
    {
      label: t('Admin.dashboard.newStudentsSnapshot'),
      value: activity.newStudents,
      icon: <UserPlus size={18} />,
      accent: 'text-blue-600 dark:text-blue-300',
      bg: 'bg-blue-500/10',
    },
    {
      label: t('Admin.dashboard.activeStudentsSnapshot'),
      value: activity.activeNow,
      icon: <UserCheck size={18} />,
      accent: 'text-emerald-600 dark:text-emerald-300',
      bg: 'bg-emerald-500/10',
    },
  ];

  return (
    <section className={`${card} p-5`}>
      <div className='mb-4 flex items-center justify-between gap-3'>
        <div>
          <h3 className='text-sm font-semibold text-[var(--color-text-primary)]'>
            {t('Admin.dashboard.activityTitle')}
          </h3>
          <p className='text-xs text-[var(--color-text-muted)]'>
            {t('Admin.dashboard.activityHint')}
          </p>
        </div>
        <Link
          to={ADMIN_ROUTES.groups}
          className='inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300'
        >
          {t('Admin.dashboard.viewStudents')}
          <ChevronRight size={14} />
        </Link>
      </div>

      <div className='grid gap-3 sm:grid-cols-2'>
        {items.map((item) => (
          <div
            key={item.label}
            className='rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] p-4'
          >
            <div className={`mb-3 inline-flex rounded-lg p-2 ${item.bg} ${item.accent}`}>
              {item.icon}
            </div>
            <p className='text-[10px] font-bold uppercase tracking-widest text-[var(--color-text-muted)]'>
              {item.label}
            </p>
            <p className='mt-1 text-2xl font-bold text-[var(--color-text-primary)]'>{item.value}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
