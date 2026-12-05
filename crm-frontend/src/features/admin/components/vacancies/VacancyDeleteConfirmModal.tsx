import { useTranslation } from 'react-i18next';

import SettingsConfirmationModal from '@/features/admin/components/SettingsConfirmationModal';
import type { JobVacancy } from '@/types/careers';

export interface VacancyDeleteConfirmModalProps {
  vacancy: JobVacancy | null;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function VacancyDeleteConfirmModal({
  vacancy,
  loading = false,
  onClose,
  onConfirm,
}: VacancyDeleteConfirmModalProps) {
  const { t } = useTranslation();

  if (!vacancy) {
    return null;
  }

  return (
    <SettingsConfirmationModal
      isOpen
      onClose={onClose}
      onConfirm={() => {
        if (!loading) {
          onConfirm();
        }
      }}
      title={t('Vacancies.delete.title')}
      message={
        <>
          {t('Vacancies.delete.message', { title: vacancy.title })}
          <p className='mt-2 text-xs text-slate-400'>{t('Vacancies.delete.hint')}</p>
        </>
      }
    />
  );
}
