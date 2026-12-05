import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function GroupsArchiveHint() {
  const { t } = useTranslation();

  return (
    <div className='flex gap-3 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-sm text-blue-900 dark:border-blue-400/25 dark:bg-blue-500/10 dark:text-blue-100'>
      <Info size={18} className='mt-0.5 shrink-0 text-blue-600 dark:text-blue-400' />
      <p>{t('GroupsTab.archiveHint')}</p>
    </div>
  );
}
