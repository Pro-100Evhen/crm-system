import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useModalBodyScrollbarCompensation } from '@/hooks/ui/useModalBodyScrollbarCompensation';
import { getModalRoot } from '@/utils/modalRoot';
import {
  btnPrimary,
  btnSecondary,
  modalFooter,
  modalOverlay,
  modalPanel,
  muted,
  textPrimary,
} from '@/styles/theme';

export type ConfirmationRequest = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
};

export type ConfirmationModalProps = ConfirmationRequest & {
  open: boolean;
  onClose: () => void;
};

export default function ConfirmationModal({
  open,
  onClose,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive = false,
  onConfirm,
}: ConfirmationModalProps) {
  const { t } = useTranslation();
  const resolvedConfirmLabel = confirmLabel ?? t('common.confirm');
  const resolvedCancelLabel = cancelLabel ?? t('common.cancel');
  useModalBodyScrollbarCompensation(open);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        onClick={onClose}
        aria-label={resolvedCancelLabel}
      />
      <div
        role='dialog'
        aria-modal='true'
        aria-labelledby='confirmation-modal-title'
        className={`${modalPanel} max-w-md`}
      >
        <div className='p-6 pb-4'>
          <h2
            id='confirmation-modal-title'
            className={`text-lg font-bold tracking-tight ${textPrimary}`}
          >
            {title}
          </h2>
          <p className={`mt-3 text-sm leading-relaxed ${muted}`}>{message}</p>
        </div>
        <div
          className={`${modalFooter} flex-col-reverse px-6 pb-6 pt-4 sm:flex-row sm:justify-end`}
        >
          <button
            type='button'
            onClick={onClose}
            className={`${btnSecondary} w-full py-3 sm:w-auto sm:min-w-[120px]`}
          >
            {resolvedCancelLabel}
          </button>
          <button
            type='button'
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`w-full py-3 sm:w-auto sm:min-w-[120px] rounded-lg font-semibold text-sm transition-colors ${
              destructive ? 'bg-red-600 text-white hover:bg-red-500' : btnPrimary
            }`}
          >
            {resolvedConfirmLabel}
          </button>
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
