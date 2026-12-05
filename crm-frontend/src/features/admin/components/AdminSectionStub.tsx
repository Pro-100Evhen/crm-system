import { Link } from 'react-router-dom';
import { Construction } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { card } from '@/styles/theme';

interface AdminSectionStubProps {
  name: string;
}

export default function AdminSectionStub({ name }: AdminSectionStubProps) {
  const { t } = useTranslation();

  return (
    <div className={`${card} py-16 sm:py-20 text-center border-dashed px-6`}>
      <div className='mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 border border-slate-200'>
        <Construction size={28} strokeWidth={1.5} />
      </div>
      <p className='text-lg font-semibold text-slate-800'>
        {t('Admin.sectionUnderDevelopment', { name })}
      </p>
      <p className='mt-2 text-sm text-slate-500'>{t('Admin.sectionComingSoon')}</p>
      <Link
        to='/admin/dashboard'
        className='mt-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:border-slate-300'
      >
        {t('Admin.backToDashboard')}
      </Link>
    </div>
  );
}
