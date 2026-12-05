import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TranslateBtn } from '@/components/TranslateBtn';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useTranslation } from 'react-i18next';
import { Briefcase, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import PasswordInput from '@/components/ui/PasswordInput';
import ManagerSearchField from '@/features/auth/components/ManagerSearchField';
import ParentContactFields from '@/features/auth/components/ParentContactFields';
import {
  buildParentContactsPayload,
  isCompleteParentContact,
} from '@/features/auth/lib/parentContacts';
import { ERROR_MESSAGES } from '@/errors';
import { resolveAuthFormError } from '@/features/auth/lib/resolveAuthFormError';
import type { ParentContactInput, RegisterManagerOption } from '@/types/register';
import { btnPrimary, btnSecondary, card, input, label, page } from '@/styles/theme';

const INITIAL_PARENT_CONTACT: ParentContactInput = {
  full_name: '',
  phone: '',
  relationship: '',
  relationship_other: '',
};

const Register: React.FC = () => {
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [patronymic, setPatronymic] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [parentContacts, setParentContacts] = useState<ParentContactInput[]>([
    { ...INITIAL_PARENT_CONTACT },
  ]);
  const [selectedManager, setSelectedManager] = useState<RegisterManagerOption | null>(null);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedManager) {
      setError(t('Register.errors.managerRequired'));
      return;
    }

    const completedParentContacts = buildParentContactsPayload(parentContacts);
    if (completedParentContacts.length === 0 || !parentContacts.every(isCompleteParentContact)) {
      setError(t('Register.errors.parentContactsRequired'));
      return;
    }

    setIsSubmitting(true);

    try {
      await register({
        last_name: lastName.trim(),
        first_name: firstName.trim(),
        patronymic: patronymic.trim(),
        phone: phone.trim(),
        email: email.trim(),
        password,
        referral_manager_id: selectedManager.id,
        parent_contacts: completedParentContacts,
        is_password_reset_required: true,
      });
      navigate('/');
    } catch (err: unknown) {
      setError(resolveAuthFormError(err, ERROR_MESSAGES.auth.registerFailed));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`${page} w-full flex items-center justify-center px-4 py-8`}>
      <div className='w-full max-w-lg'>
        <div className={`${card} p-8 md:p-10 relative`}>
          <div className='absolute top-4 right-4 flex items-center gap-2'>
            <ThemeToggle />
            <TranslateBtn />
          </div>

          <div className='text-center mb-8'>
            <div className='w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center mx-auto mb-4 shadow-sm'>
              <ShieldCheck size={24} className='text-white' />
            </div>
            <h2 className='text-2xl font-bold text-slate-900 mb-1'>{t('Register.NewAccount')}</h2>
            <p className='text-slate-500 text-sm'>{t('Register.studentOnlyHint')}</p>
          </div>

          <form onSubmit={handleSubmit} className='space-y-4'>
            <div>
              <label className={label} htmlFor='register-last-name'>
                {t('Register.lastName')}
              </label>
              <input
                id='register-last-name'
                type='text'
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder={t('Register.lastNamePlaceholder')}
                className={input}
                autoComplete='family-name'
                required
              />
            </div>

            <div>
              <label className={label} htmlFor='register-first-name'>
                {t('Register.firstName')}
              </label>
              <input
                id='register-first-name'
                type='text'
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder={t('Register.firstNamePlaceholder')}
                className={input}
                autoComplete='given-name'
                required
              />
            </div>

            <div>
              <label className={label} htmlFor='register-patronymic'>
                {t('Register.patronymic')}
              </label>
              <input
                id='register-patronymic'
                type='text'
                value={patronymic}
                onChange={(e) => setPatronymic(e.target.value)}
                placeholder={t('Register.patronymicPlaceholder')}
                className={input}
                autoComplete='additional-name'
                required
              />
            </div>

            <div>
              <label className={label} htmlFor='register-phone'>
                {t('Register.phone')}
              </label>
              <input
                id='register-phone'
                type='tel'
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder='+380XXXXXXXXX'
                className={input}
                autoComplete='tel'
                required
              />
            </div>

            <div>
              <label className={label} htmlFor='register-email'>
                {t('Register.email')}
              </label>
              <input
                id='register-email'
                type='email'
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder='example@mail.com'
                className={input}
                autoComplete='email'
                required
              />
            </div>

            <PasswordInput
              id='register-password'
              label={t('Register.password')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder='••••••••'
              autoComplete='new-password'
              required
            />

            <div className='space-y-4 border-t border-[var(--color-border-subtle)] pt-4'>
              <div>
                <h3 className='text-sm font-semibold text-[var(--color-text-primary)]'>
                  {t('Register.additionalSectionTitle')}
                </h3>
                <p className='mt-1 text-xs text-[var(--color-text-muted)]'>
                  {t('Register.additionalSectionHint')}
                </p>
              </div>

              <ParentContactFields
                contacts={parentContacts}
                onChange={setParentContacts}
                required
              />
              <ManagerSearchField
                selectedManager={selectedManager}
                onChange={setSelectedManager}
                required
              />
            </div>

            {error ? (
              <div className='bg-red-50 border border-red-200 text-red-700 text-sm py-3 px-4 rounded-lg'>
                {error}
              </div>
            ) : null}

            <button type='submit' disabled={isSubmitting} className={`${btnPrimary} w-full py-3`}>
              {t('Register.AddNew')}
            </button>
          </form>

          <div className='mt-6 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] p-4'>
            <p className='text-sm text-[var(--color-text-secondary)]'>
              {t('Register.teacherHint')}
            </p>
            <Link
              to='/careers'
              className={`${btnSecondary} mt-3 inline-flex w-full justify-center text-sm`}
            >
              <Briefcase size={16} />
              {t('Register.viewVacancies')}
            </Link>
          </div>

          <p className='mt-8 text-center text-sm text-slate-500'>
            {t('Register.LogNew')}{' '}
            <button
              type='button'
              onClick={() => navigate('/login')}
              className='text-blue-600 font-semibold hover:text-blue-700'
            >
              {t('Register.Reg')}
            </button>
          </p>
        </div>

        <p className='mt-6 text-center text-xs text-slate-400 uppercase tracking-wider'>
          {t('Register.p2')}
        </p>
      </div>
    </div>
  );
};

export default Register;
