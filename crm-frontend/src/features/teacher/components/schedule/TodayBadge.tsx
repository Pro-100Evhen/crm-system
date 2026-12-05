import { useTranslation } from 'react-i18next';

const todayBadgeClassName =
  'rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300';

interface TodayBadgeProps {
  normalCase?: boolean;
}

export default function TodayBadge({ normalCase = false }: TodayBadgeProps) {
  const { t } = useTranslation();
  const className = normalCase
    ? `${todayBadgeClassName} normal-case tracking-wide`
    : todayBadgeClassName;

  return <span className={className}>{t('TeacherSchedule.todayBadge')}</span>;
}
