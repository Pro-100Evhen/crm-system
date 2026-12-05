import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle } from 'lucide-react';

import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import {
  btnSecondary,
  modalFooter,
  modalHeader,
  modalOverlay,
  modalPanel,
  muted,
  textPrimary,
} from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';

interface SettingsConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: ReactNode;
  message: ReactNode;
}

export default function SettingsConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
}: SettingsConfirmationModalProps) {
  useModalBodyScrollbarCompensation(isOpen);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <div className={modalOverlay} aria-label='Закрити' onClick={onClose} />
      <div role='dialog' aria-modal='true' className={`${modalPanel} max-w-md shadow-xl`}>
        <div
          className={`${modalHeader} flex-col items-stretch border-b-0 px-6 pt-6 pb-4 text-center`}
        >
          <div className='mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-400'>
            <AlertTriangle size={22} />
          </div>
          <div className={`text-lg font-semibold leading-snug ${textPrimary} [&_p]:m-0`}>
            {title}
          </div>
          <div
            className={`mt-2 text-sm leading-relaxed ${muted} [&_p]:m-0 [&_span.font-bold]:text-[var(--color-text-secondary)]`}
          >
            {message}
          </div>
        </div>
        <div className={`${modalFooter} gap-3 px-6 pb-6 pt-4`}>
          <button
            type='button'
            onClick={onClose}
            className={`flex-1 ${btnSecondary} py-2.5 text-sm`}
          >
            Скасувати
          </button>
          <button
            type='button'
            onClick={onConfirm}
            className='flex-1 rounded-lg bg-red-600 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500'
          >
            Підтвердити
          </button>
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
