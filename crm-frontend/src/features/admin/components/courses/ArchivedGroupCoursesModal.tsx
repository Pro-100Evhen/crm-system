import { uk } from 'date-fns/locale';
import { X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import EmptyState from '@/components/EmptyState';
import ArchivedGroupCourseCard from '@/features/admin/components/courses/ArchivedGroupCourseCard';
import {
  useAdminArchivedGroupCourses,
  useRestoreAdminGroupCourse,
} from '@/hooks/queries/useAdminArchivedGroupCourses';
import { getApiErrorMessage } from '@/errors';
import { notify } from '@/utils/notify';
import { getModalRoot } from '@/utils/modalRoot';
import { SkeletonWidgetList } from '@/components/ui/Skeleton';
import { modalHeader, modalOverlay, modalPanel, muted, textPrimary } from '@/styles/theme';

interface ArchivedGroupCoursesModalProps {
  open: boolean;
  onClose: () => void;
}

export default function ArchivedGroupCoursesModal({
  open,
  onClose,
}: ArchivedGroupCoursesModalProps) {
  const { t, i18n } = useTranslation();
  const { data: items = [], isLoading, isError, error } = useAdminArchivedGroupCourses(open);
  const restoreMutation = useRestoreAdminGroupCourse();

  if (!open) {
    return null;
  }

  const locale = i18n.language.startsWith('en') ? undefined : uk;

  const handleRestore = async (groupCourseId: number, label: string) => {
    try {
      await restoreMutation.mutateAsync(groupCourseId);
      notify(t('CoursesTab.archive.restoreSuccess', { name: label }), 'success');
    } catch (restoreError) {
      notify(getApiErrorMessage(restoreError, t('CoursesTab.archive.restoreError')), 'error');
    }
  };

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        aria-label={t('CoursesTab.form.close')}
        onClick={onClose}
      />
      <div
        className={`${modalPanel} max-h-[85vh] max-w-3xl shadow-xl`}
        role='dialog'
        aria-modal='true'
      >
        <div className={`${modalHeader} items-start`}>
          <div>
            <h3 className={`text-lg font-bold ${textPrimary}`}>{t('CoursesTab.archive.title')}</h3>
            <p className={`mt-1 text-sm ${muted}`}>{t('CoursesTab.archive.subtitle')}</p>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='rounded-lg p-2 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-hover-surface)] hover:text-[var(--color-text-secondary)]'
            aria-label={t('CoursesTab.form.close')}
          >
            <X size={18} />
          </button>
        </div>

        <div className='min-h-0 flex-1 overflow-y-auto px-5 py-4'>
          {isLoading ? (
            <SkeletonWidgetList rows={5} />
          ) : isError ? (
            <p className='rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300'>
              {getApiErrorMessage(error, t('CoursesTab.archive.loadError'))}
            </p>
          ) : items.length === 0 ? (
            <EmptyState
              title={t('CoursesTab.archive.emptyTitle')}
              description={t('CoursesTab.archive.emptyDescription')}
            />
          ) : (
            <div className='space-y-3'>
              {items.map((groupCourse) => (
                <ArchivedGroupCourseCard
                  key={groupCourse.id}
                  groupCourse={groupCourse}
                  locale={locale}
                  onRestore={(id, label) => void handleRestore(id, label)}
                  restoreDisabled={restoreMutation.isPending}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
