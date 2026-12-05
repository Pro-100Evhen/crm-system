import { Loader2, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

import type { AdminNote } from '@/types/adminNotes';
import {
  btnPrimary,
  btnSecondary,
  modalFooter,
  modalHeader,
  modalOverlay,
  modalPanel,
  textPrimary,
  textSecondary,
} from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';

interface AdminNoteDeleteModalProps {
  note: AdminNote | null;
  deleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export default function AdminNoteDeleteModal({
  note,
  deleting,
  onClose,
  onConfirm,
}: AdminNoteDeleteModalProps) {
  const { t } = useTranslation();

  if (!note) {
    return null;
  }

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        aria-label={t('common.cancel')}
        onClick={onClose}
      />
      <div
        className={`${modalPanel} w-full max-w-md`}
        onClick={(event) => event.stopPropagation()}
        role='dialog'
        aria-modal='true'
      >
        <div className={modalHeader}>
          <h2 className={`text-lg font-bold ${textPrimary}`}>{t('AdminNotes.deleteTitle')}</h2>
          <button type='button' onClick={onClose} className={`${btnSecondary} h-9 px-2`}>
            <X size={16} />
          </button>
        </div>

        <div className='px-5 py-4'>
          <p className={`text-sm ${textSecondary}`}>{t('AdminNotes.deleteConfirm')}</p>
        </div>

        <div className={modalFooter}>
          <button type='button' onClick={onClose} className={btnSecondary} disabled={deleting}>
            {t('common.cancel')}
          </button>
          <button
            type='button'
            onClick={() => void onConfirm()}
            className={`${btnPrimary} bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500`}
            disabled={deleting}
          >
            {deleting ? <Loader2 size={16} className='animate-spin' /> : null}
            {t('common.delete')}
          </button>
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
