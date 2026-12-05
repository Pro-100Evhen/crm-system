import { Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function TeachersMetricsLegend() {
  const { t } = useTranslation();

  return (
    <div className='flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600'>
      <Info size={16} className='mt-0.5 shrink-0 text-blue-600' aria-hidden />
      <p>{t('TeachersTab.legend')}</p>
    </div>
  );
}
