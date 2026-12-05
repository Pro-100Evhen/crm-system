import { Plus, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import Select from '@/components/ui/Select';
import {
  PARENT_RELATIONSHIP_KEYS,
  type ParentRelationshipKey,
} from '@/features/auth/config/parentRelationshipOptions';
import type { ParentContactInput } from '@/types/register';
import { btnSecondary, input, label } from '@/styles/theme';

const EMPTY_CONTACT: ParentContactInput = {
  full_name: '',
  phone: '',
  relationship: '',
  relationship_other: '',
};

interface ParentContactFieldsProps {
  contacts: ParentContactInput[];
  onChange: (contacts: ParentContactInput[]) => void;
  required?: boolean;
}

export default function ParentContactFields({
  contacts,
  onChange,
  required = false,
}: ParentContactFieldsProps) {
  const { t } = useTranslation();

  const relationshipOptions = useMemo(
    () =>
      PARENT_RELATIONSHIP_KEYS.map((key) => ({
        value: key,
        label: t(`Register.parentRelationships.${key}`),
      })),
    [t],
  );

  const updateContact = (index: number, patch: Partial<ParentContactInput>) => {
    onChange(
      contacts.map((contact, currentIndex) =>
        currentIndex === index ? { ...contact, ...patch } : contact,
      ),
    );
  };

  const addContact = () => {
    if (contacts.length >= 5) return;
    onChange([...contacts, { ...EMPTY_CONTACT }]);
  };

  const removeContact = (index: number) => {
    if (required && contacts.length <= 1) return;
    onChange(contacts.filter((_, currentIndex) => currentIndex !== index));
  };

  return (
    <div className='space-y-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)]/60 p-4'>
      <div>
        <h3 className='text-sm font-semibold text-[var(--color-text-primary)]'>
          {t('Register.parentContactsTitle')}
          {required ? <span className='text-red-500'> *</span> : null}
        </h3>
        <p className='mt-1 text-xs text-[var(--color-text-muted)]'>
          {t('Register.parentContactsHint')}
        </p>
      </div>

      {contacts.map((contact, index) => (
        <div
          key={`parent-contact-${index}`}
          className='space-y-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3'
        >
          <div className='flex items-center justify-between gap-2'>
            <p className='text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]'>
              {t('Register.parentContactNumber', { number: index + 1 })}
            </p>
            <button
              type='button'
              onClick={() => removeContact(index)}
              disabled={required && contacts.length <= 1}
              className={`${btnSecondary} px-2 py-1 text-xs text-red-600 disabled:cursor-not-allowed disabled:opacity-40`}
            >
              <Trash2 size={14} />
            </button>
          </div>

          <div>
            <label className={label} htmlFor={`parent-full-name-${index}`}>
              {t('Register.parentFullName')}
            </label>
            <input
              id={`parent-full-name-${index}`}
              className={input}
              value={contact.full_name}
              onChange={(event) => updateContact(index, { full_name: event.target.value })}
              placeholder={t('Register.parentFullNamePlaceholder')}
              required={required}
            />
          </div>

          <div>
            <label className={label} htmlFor={`parent-phone-${index}`}>
              {t('Register.parentPhone')}
            </label>
            <input
              id={`parent-phone-${index}`}
              className={input}
              type='tel'
              value={contact.phone}
              onChange={(event) => updateContact(index, { phone: event.target.value })}
              placeholder='+380XXXXXXXXX'
              required={required}
            />
          </div>

          <Select<ParentRelationshipKey>
            id={`parent-relationship-${index}`}
            label={t('Register.parentRelationship')}
            value={contact.relationship}
            onChange={(value) =>
              updateContact(index, {
                relationship: value,
                relationship_other: value === 'other' ? (contact.relationship_other ?? '') : '',
              })
            }
            options={relationshipOptions}
            placeholder={t('Register.parentRelationshipPlaceholder')}
            clearable={false}
            portaled
          />

          {contact.relationship === 'other' ? (
            <div>
              <label className={label} htmlFor={`parent-relationship-other-${index}`}>
                {t('Register.parentRelationshipOther')}
              </label>
              <input
                id={`parent-relationship-other-${index}`}
                className={input}
                value={contact.relationship_other ?? ''}
                onChange={(event) =>
                  updateContact(index, { relationship_other: event.target.value })
                }
                placeholder={t('Register.parentRelationshipOtherPlaceholder')}
                required={required}
              />
            </div>
          ) : null}
        </div>
      ))}

      <button
        type='button'
        onClick={addContact}
        disabled={contacts.length >= 5}
        className={`${btnSecondary} w-full text-xs`}
      >
        <Plus size={14} />
        {t('Register.addParentContact')}
      </button>
    </div>
  );
}
