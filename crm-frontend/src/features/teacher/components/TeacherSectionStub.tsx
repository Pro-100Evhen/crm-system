import { Link } from 'react-router-dom';
import { Construction } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { TEACHER_ROUTES } from '@/features/teacher/config/teacherConstants';
import { card } from '@/styles/theme';

interface TeacherSectionStubProps {
  name: string;
}

export default function TeacherSectionStub({ name }: TeacherSectionStubProps) {
  const { t } = useTranslation();

  return (
    <div className={`${card} border-dashed px-6 py-16 text-center sm:py-20`}>
      <div className='mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800'>
        <Construction size={28} strokeWidth={1.5} />
      </div>
      <p className='text-lg font-semibold text-slate-800 dark:text-slate-100'>
        {t('Admin.sectionUnderDevelopment', { name })}
      </p>
      <p className='mt-2 text-sm text-slate-500 dark:text-slate-400'>
        {t('Admin.sectionComingSoon')}
      </p>
      <Link
        to={TEACHER_ROUTES.root}
        className='mt-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
      >
        {t('TeacherLayout.backToSchedule')}
      </Link>
    </div>
  );
}
