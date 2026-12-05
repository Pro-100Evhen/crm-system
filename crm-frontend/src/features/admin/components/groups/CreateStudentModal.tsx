import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { createStudent } from '@/api/students';
import Select from '@/components/ui/Select';
import { groupStudentStatusOptions } from '@/features/admin/lib/groupStudentStatusOptions';
import { handleApiError } from '@/errors';
import { btnPrimary, btnSecondary, input, label, modalOverlay, modalPanel } from '@/styles/theme';
import { getModalRoot } from '@/utils/modalRoot';
import { toast } from '@/utils/notify';

interface CreateStudentModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (studentId: number) => void;
}

export default function CreateStudentModal({ open, onClose, onCreated }: CreateStudentModalProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<'active' | 'trial' | 'inactive'>('active');
  const [loading, setLoading] = useState(false);

  if (!open) {
    return null;
  }

  const reset = () => {
    setName('');
    setEmail('');
    setPhone('');
    setStatus('active');
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const submit = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error(t('GroupsTab.management.createClientNameRequired'));
      return;
    }

    setLoading(true);
    try {
      const student = await createStudent({
        name: trimmedName,
        email: email.trim() || null,
        phone: phone.trim() || null,
        status,
      });
      toast.success(t('GroupsTab.management.createClientSuccess'));
      onCreated?.(student.id);
      handleClose();
    } catch (error) {
      handleApiError(error, t('GroupsTab.management.createClientError'));
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className='fixed inset-0 z-[200] flex items-center justify-center p-4'>
      <button
        type='button'
        className={modalOverlay}
        aria-label={t('GroupsTab.form.close')}
        onClick={handleClose}
      />
      <div
        className={`${modalPanel} w-full max-w-lg`}
        onClick={(event) => event.stopPropagation()}
        role='dialog'
        aria-modal='true'
      >
        <div className='flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-4'>
          <h3 className='text-lg font-bold'>{t('GroupsTab.management.createClientTitle')}</h3>
          <button type='button' onClick={handleClose} aria-label={t('GroupsTab.form.close')}>
            <X size={18} />
          </button>
        </div>

        <div className='space-y-4 px-5 py-5'>
          <p className='text-sm text-[var(--color-text-muted)]'>
            {t('GroupsTab.management.createClientHint')}
          </p>
          <div>
            <label className={label}>{t('GroupsTab.management.colName')}</label>
            <input
              className={input}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t('GroupsTab.management.createClientNamePlaceholder')}
              required
            />
          </div>
          <div>
            <label className={label}>{t('GroupsTab.management.fieldEmail')}</label>
            <input
              className={input}
              type='email'
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div>
            <label className={label}>{t('GroupsTab.management.fieldPhone')}</label>
            <input
              className={input}
              type='tel'
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </div>
          <Select
            label={t('GroupsTab.management.fieldStatus')}
            value={status}
            onChange={(value) => setStatus((value || 'active') as 'active' | 'trial' | 'inactive')}
            options={groupStudentStatusOptions(t)}
            clearable={false}
          />
        </div>

        <div className='flex justify-end gap-2 border-t border-[var(--color-border-subtle)] px-5 py-4'>
          <button type='button' className={btnSecondary} onClick={handleClose}>
            {t('GroupsTab.form.cancel')}
          </button>
          <button
            type='button'
            className={btnPrimary}
            disabled={loading}
            onClick={() => void submit()}
          >
            {loading ? <Loader2 size={16} className='animate-spin' /> : null}
            {t('GroupsTab.management.createClientSubmit')}
          </button>
        </div>
      </div>
    </div>,
    getModalRoot(),
  );
}
