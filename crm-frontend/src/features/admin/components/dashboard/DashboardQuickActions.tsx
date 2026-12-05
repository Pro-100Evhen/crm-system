import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, DollarSign, Layers, University } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ADMIN_ROUTES } from '@/features/admin/config/adminConstants';
import { useAuth } from '@/context/AuthContext';
import { userCanViewAccounting } from '@/lib/roleAccess';
import { motionCardChevron, motionCardIcon, motionCardTitle } from '@/styles/motion';
import { cardClickable } from '@/styles/theme';

export default function DashboardQuickActions() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const canViewAccounting = userCanViewAccounting(user);

  const actions = [
    {
      title: t('AdminMenu.schedule'),
      description: t('AdminMenu.scheduleDesc'),
      to: ADMIN_ROUTES.schedule,
      icon: Calendar,
      color:
        'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-400/35',
    },
    {
      title: t('AdminMenu.groups'),
      description: t('AdminMenu.groupsDescUnified'),
      to: ADMIN_ROUTES.groups,
      icon: Layers,
      color:
        'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/35',
    },
    {
      title: t('AdminMenu.courses'),
      description: t('AdminMenu.coursesDesc'),
      to: ADMIN_ROUTES.courses,
      icon: University,
      color:
        'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-500/20 dark:text-violet-300 dark:border-violet-400/35',
    },
    ...(canViewAccounting
      ? [
          {
            title: t('AdminMenu.profit'),
            description: t('AdminMenu.profitDesc'),
            to: ADMIN_ROUTES.profit,
            icon: DollarSign,
            color:
              'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-400/35',
          },
        ]
      : []),
  ];

  return (
    <section className='space-y-3'>
      <div>
        <h3 className='text-sm font-semibold text-[var(--color-text-primary)]'>
          {t('Admin.dashboard.quickActionsTitle')}
        </h3>
        <p className='text-xs text-[var(--color-text-muted)]'>
          {t('Admin.dashboard.quickActionsHint')}
        </p>
      </div>

      <div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <Link key={action.to} to={action.to} className={`${cardClickable} p-4`}>
              <div className='flex items-start justify-between gap-3'>
                <div
                  className={`${motionCardIcon} flex h-10 w-10 items-center justify-center rounded-lg border ${action.color}`}
                >
                  <Icon size={18} />
                </div>
                <ChevronRight size={16} className={`mt-1 ${motionCardChevron}`} />
              </div>
              <h4 className={`mt-3 font-semibold ${motionCardTitle}`}>{action.title}</h4>
              <p className='mt-1 text-xs text-[var(--color-text-muted)]'>{action.description}</p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
